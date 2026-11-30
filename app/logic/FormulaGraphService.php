<?php
namespace app\logic;

class FormulaGraphService {
    private static ?array $graphData = null;
    private static ?array $aliases = null;
    private static string $graphFile = __DIR__ . '/../config/formula_derivation_graph.json';
    private static string $graphGzFile = __DIR__ . '/../config/formula_derivation_graph.json.gz';
    private static string $aliasesFile = __DIR__ . '/../config/content/formula_aliases.json';

    /**
     * Load canonical formula_aliases.json map once per request.
     */
    public static function resolveAlias(string $formulaId): string {
        if (self::$aliases === null) {
            self::$aliases = file_exists(self::$aliasesFile)
                ? (json_decode((string)file_get_contents(self::$aliasesFile), true) ?: [])
                : [];
        }
        $trimmed = trim($formulaId);
        return (string)(self::$aliases[$trimmed] ?? $trimmed);
    }

    /**
     * Load graph database into memory on first access (with gz compression fallback)
     */
    private static function loadGraph(): array {
        if (self::$graphData !== null) {
            return self::$graphData;
        }

        // Formula graph has 14k+ nodes and 44k+ links; raise memory_limit to 512M only if currently lower (never downgrade -1 or >=512M)
        $memRaw = trim((string)ini_get('memory_limit'));
        if ($memRaw !== '-1' && $memRaw !== '') {
            $unit = strtolower(substr($memRaw, -1));
            $val = (int)$memRaw;
            $bytes = match ($unit) {
                'g' => $val * 1024 * 1024 * 1024,
                'm' => $val * 1024 * 1024,
                'k' => $val * 1024,
                default => $val,
            };
            if ($bytes > 0 && $bytes < 512 * 1024 * 1024) {
                ini_set('memory_limit', '512M');
            }
        }

        if (file_exists(self::$graphGzFile) && function_exists('gzdecode')) {
            $raw = file_get_contents(self::$graphGzFile);
            $decoded = gzdecode($raw);
            if ($decoded !== false) {
                self::$graphData = json_decode($decoded, true) ?: [];
                return self::$graphData;
            }
        }

        if (file_exists(self::$graphFile)) {
            $raw = file_get_contents(self::$graphFile);
            self::$graphData = json_decode($raw, true) ?: [];
            return self::$graphData;
        }

        self::$graphData = ['nodes' => [], 'links' => [], 'upstream' => [], 'downstream' => []];
        return self::$graphData;
    }

    /**
     * Extract a local subgraph centered around a specific formula ID
     * Upstream (Foundations) -> Target Node -> Downstream (Applications/Limits)
     */
    public static function getFormulaSubgraph(string $formulaId, int $depth = 2, bool $verifiedOnly = false): array {
        $graph = self::loadGraph();
        $nodes = $graph['nodes'] ?? [];
        $upstream = $graph['upstream'] ?? [];
        $downstream = $graph['downstream'] ?? [];

        if (!isset($nodes[$formulaId])) {
            $resolvedAlias = self::resolveAlias($formulaId);
            if (isset($nodes[$resolvedAlias])) {
                $formulaId = $resolvedAlias;
            }
        }

        if (!isset($nodes[$formulaId])) {
            return [
                'root_id' => $formulaId,
                'nodes' => [],
                'links' => [],
                'stats' => [
                    'total_nodes' => 0,
                    'total_links' => 0,
                    'upstream_count' => 0,
                    'downstream_count' => 0
                ]
            ];
        }

        $isAllowedEdge = static function (array $edge) use ($verifiedOnly): bool {
            if (!$verifiedOnly) {
                return true;
            }
            $conf = (string) ($edge['confidence'] ?? '');
            return $conf === 'curated' || $conf === 'cas_verified';
        };

        $visitedNodes = [$formulaId => 0]; // id => distance/depth
        $subgraphLinks = [];
        $seenLinks = [];
        $directChildren = array_values(array_filter($downstream[$formulaId] ?? [], $isAllowedEdge));
        $isSparseLeaf = count($directChildren) < 3;
        $upstreamDepth = $depth;

        // 1. Traverse Upstream (Parents / Prerequisites / Axioms) up to $depth hops
        $currentLayer = [$formulaId];
        for ($d = 1; $d <= $upstreamDepth; $d++) {
            $nextLayer = [];
            foreach ($currentLayer as $currId) {
                $parents = $upstream[$currId] ?? [];
                foreach ($parents as $p) {
                    if (!$isAllowedEdge($p)) continue;
                    $pid = $p['id'];
                    $edgeKey = "$pid->$currId";
                    if (!isset($seenLinks[$edgeKey])) {
                        $seenLinks[$edgeKey] = true;
                        $edgeData = [
                            'source' => $pid,
                            'target' => $currId,
                            'type' => $p['type'] ?? 'derivation',
                            'label' => $p['label'] ?? 'Derives',
                            'direction' => 'upstream'
                        ];
                        if (!empty($p['confidence'])) {
                            $edgeData['confidence'] = $p['confidence'];
                        }
                        $subgraphLinks[] = $edgeData;
                    }
                    if (!isset($visitedNodes[$pid])) {
                        $visitedNodes[$pid] = -$d;
                        $nextLayer[] = $pid;
                    }
                }
            }
            $currentLayer = $nextLayer;
        }

        // 2. Traverse Downstream (Subcomponents / Limiting Cases / Consequences)
        $currentLayer = [$formulaId];
        $maxPerLayer = 12;
        for ($d = 1; $d <= $depth; $d++) {
            $nextLayer = [];
            $layerAddedCount = 0;
            $maxPerParent = ($d === 1) ? $maxPerLayer : max(3, (int)ceil($maxPerLayer / max(1, count($currentLayer))));
            foreach ($currentLayer as $currId) {
                if ($layerAddedCount >= $maxPerLayer) break;
                $children = $downstream[$currId] ?? [];
                $parentAdded = 0;
                foreach ($children as $c) {
                    if ($layerAddedCount >= $maxPerLayer || $parentAdded >= $maxPerParent) break;
                    if (!$isAllowedEdge($c)) continue;
                    $cid = $c['id'];
                    $edgeKey = "$currId->$cid";
                    if (!isset($seenLinks[$edgeKey])) {
                        $seenLinks[$edgeKey] = true;
                        $edgeData = [
                            'source' => $currId,
                            'target' => $cid,
                            'type' => $c['type'] ?? 'subcomponent',
                            'label' => $c['label'] ?? 'Subcomponent',
                            'direction' => 'downstream'
                        ];
                        if (!empty($c['confidence'])) {
                            $edgeData['confidence'] = $c['confidence'];
                        }
                        $subgraphLinks[] = $edgeData;
                    }
                    if (!isset($visitedNodes[$cid])) {
                        $visitedNodes[$cid] = $d;
                        $nextLayer[] = $cid;
                        $layerAddedCount++;
                        $parentAdded++;
                    }
                }
            }
            $currentLayer = $nextLayer;
        }

        // 2b. Hop-Faithful Lateral Neighborhood Expansion
        // - depth === 1: strict 1-hop direct parents & children only (0 lateral nodes)
        // - depth === 2: for sparse branches, add 2-hop co-derived siblings (root <- parent -> sibling)
        // - depth >= 3: add 2-hop siblings + 3-hop parallel branches (grandparent -> uncle) & nephews (sibling -> child)
        $verticalCountBeforeLateral = count($visitedNodes);
        $needsLateralAt3H = ($depth >= 3) && ($isSparseLeaf || $verticalCountBeforeLateral < 14);
        if (!$verifiedOnly && (($depth === 2 && $isSparseLeaf) || $needsLateralAt3H)) {
            $directParentIds = array_keys(array_filter($visitedNodes, fn($v) => $v === -1));
            $grandparentIds = array_keys(array_filter($visitedNodes, fn($v) => $v === -2));

            // 2-hop co-derived siblings from direct parent(s) at Layer 0
            $siblingsAdded = 0;
            $siblingIds = [];
            foreach ($directParentIds as $pid) {
                foreach (($downstream[$pid] ?? []) as $sibEdge) {
                    if ($siblingsAdded >= 6) break;
                    $sibId = $sibEdge['id'];
                    if ($sibId === $formulaId) continue;
                    $edgeKey = "$pid->$sibId";
                    if (!isset($seenLinks[$edgeKey])) {
                        $seenLinks[$edgeKey] = true;
                        $subgraphLinks[] = [
                            'source' => $pid,
                            'target' => $sibId,
                            'type' => 'sibling',
                            'label' => 'Co-Derived Sibling',
                            'direction' => 'sibling'
                        ];
                    }
                    if (!isset($visitedNodes[$sibId])) {
                        $visitedNodes[$sibId] = 0;
                        $siblingIds[] = $sibId;
                        $siblingsAdded++;
                    }
                }
            }

            // 3-hop expansions: only when $depth >= 3
            if ($depth >= 3) {
                // Parallel branches (aunts/uncles) from grandparent(s) at Layer -1 (3 hops from root)
                $unclesAdded = 0;
                $uncleIds = [];
                foreach ($grandparentIds as $gpId) {
                    foreach (($downstream[$gpId] ?? []) as $uncleEdge) {
                        if ($unclesAdded >= 5) break;
                        $uncleId = $uncleEdge['id'];
                        if (in_array($uncleId, $directParentIds, true)) continue;
                        $edgeKey = "$gpId->$uncleId";
                        if (!isset($seenLinks[$edgeKey])) {
                            $seenLinks[$edgeKey] = true;
                            $subgraphLinks[] = [
                                'source' => $gpId,
                                'target' => $uncleId,
                                'type' => 'sibling',
                                'label' => 'Parallel Branch',
                                'direction' => 'sibling'
                            ];
                        }
                        if (!isset($visitedNodes[$uncleId])) {
                            $visitedNodes[$uncleId] = -1;
                            $uncleIds[] = $uncleId;
                            $unclesAdded++;
                        }
                    }
                }

                if ($siblingsAdded < 3 && !empty($uncleIds)) {
                    foreach ($uncleIds as $uncleId) {
                        $cousinPerUncle = 0;
                        foreach (($downstream[$uncleId] ?? []) as $cousinEdge) {
                            if ($siblingsAdded >= 5 || $cousinPerUncle >= 2) break;
                            $cousinId = $cousinEdge['id'];
                            $edgeKey = "$uncleId->$cousinId";
                            if (!isset($seenLinks[$edgeKey])) {
                                $seenLinks[$edgeKey] = true;
                                $subgraphLinks[] = [
                                    'source' => $uncleId,
                                    'target' => $cousinId,
                                    'type' => 'sibling',
                                    'label' => 'Parallel Derivative',
                                    'direction' => 'sibling'
                                ];
                            }
                            if (!isset($visitedNodes[$cousinId])) {
                                $visitedNodes[$cousinId] = 0;
                                $siblingIds[] = $cousinId;
                                $siblingsAdded++;
                                $cousinPerUncle++;
                            }
                        }
                    }
                }

                // Downstream children of Layer 0 siblings at Layer +1 (3 hops from root)
                $nephewsAdded = 0;
                foreach ($siblingIds as $sibId) {
                    $perSib = 0;
                    foreach (($downstream[$sibId] ?? []) as $nephewEdge) {
                        if ($nephewsAdded >= 6 || $perSib >= 2) break;
                        $nephewId = $nephewEdge['id'];
                        $edgeKey = "$sibId->$nephewId";
                        if (!isset($seenLinks[$edgeKey])) {
                            $seenLinks[$edgeKey] = true;
                            $edgeData = [
                                'source' => $sibId,
                                'target' => $nephewId,
                                'type' => $nephewEdge['type'] ?? 'subcomponent',
                                'label' => $nephewEdge['label'] ?? 'Derived Equation',
                                'direction' => 'downstream'
                            ];
                            if (!empty($nephewEdge['confidence'])) {
                                $edgeData['confidence'] = $nephewEdge['confidence'];
                            }
                            $subgraphLinks[] = $edgeData;
                        }
                        if (!isset($visitedNodes[$nephewId])) {
                            $visitedNodes[$nephewId] = 1;
                            $nephewsAdded++;
                            $perSib++;
                        }
                    }
                }
            }
        }

        // 3. Assemble full node records
        $subgraphNodes = [];
        foreach ($visitedNodes as $nid => $layerDepth) {
            if (isset($nodes[$nid])) {
                $nodeData = $nodes[$nid];
                $nodeData['is_root'] = ($nid === $formulaId);
                $nodeData['is_sibling'] = ($nid !== $formulaId && $layerDepth <= 0 && !in_array($nid, array_column($upstream[$formulaId] ?? [], 'id'), true));
                $nodeData['layer'] = $layerDepth;
                $subgraphNodes[] = $nodeData;
            }
        }

        return [
            'root_id' => $formulaId,
            'root_node' => $nodes[$formulaId],
            'nodes' => $subgraphNodes,
            'links' => $subgraphLinks,
            'stats' => [
                'total_nodes' => count($subgraphNodes),
                'total_links' => count($subgraphLinks),
                'upstream_count' => count(array_filter($visitedNodes, fn($v) => $v < 0)),
                'downstream_count' => count(array_filter($visitedNodes, fn($v) => $v > 0)),
                'sibling_count' => max(0, count(array_filter($visitedNodes, fn($v) => $v === 0)) - 1)
            ]
        ];
    }

    /**
     * Fold common Latin diacritics (e.g. Schrödinger -> schrodinger, Ampère -> ampere) for resilient matching.
     */
    private static function foldSearchText(string $text): string {
        $lower = mb_strtolower(trim($text), 'UTF-8');
        return strtr($lower, [
            'ä' => 'a', 'à' => 'a', 'á' => 'a', 'â' => 'a', 'ã' => 'a', 'å' => 'a',
            'ë' => 'e', 'è' => 'e', 'é' => 'e', 'ê' => 'e',
            'ï' => 'i', 'ì' => 'i', 'í' => 'i', 'î' => 'i',
            'ö' => 'o', 'ò' => 'o', 'ó' => 'o', 'ô' => 'o', 'õ' => 'o', 'ø' => 'o',
            'ü' => 'u', 'ù' => 'u', 'ú' => 'u', 'û' => 'u',
            'ç' => 'c', 'ñ' => 'n', 'ß' => 'ss',
        ]);
    }

    /**
     * Rank candidate node IDs matching a user query, prioritizing exact IDs/aliases,
     * true equations over isolated symbols, and high-degree hub nodes over leaf variants.
     */
    private static function resolveNodeCandidates(
        string $query,
        array $nodes,
        array $upstream,
        array $downstream,
        int $limit = 8
    ): array {
        $q = trim($query);
        if ($q === '') return [];

        $resolvedDirect = self::resolveAlias($q);
        if (isset($nodes[$resolvedDirect])) {
            return [$resolvedDirect];
        }

        $slugified = preg_replace('/[^a-z0-9]+/', '-', self::foldSearchText($q));
        $slugified = trim((string)$slugified, '-');
        if ($slugified !== '') {
            $resolvedSlug = self::resolveAlias($slugified);
            if (isset($nodes[$resolvedSlug])) {
                // Keep exact/alias slug first, still gather high-degree hubs in case slug is a small island
                $scored = [$resolvedSlug => 100000];
            } else {
                $scored = [];
            }
        } else {
            $scored = [];
        }

        $qFold = self::foldSearchText($q);
        if ($qFold === '') {
            return array_slice(array_keys($scored), 0, $limit);
        }

        $wordRegex = '/(?<![a-z0-9])' . preg_quote($qFold, '/') . '(?![a-z0-9])/';

        foreach ($nodes as $id => $n) {
            if (isset($scored[$id])) continue;
            $titleFold = self::foldSearchText((string)($n['title'] ?? ''));
            $idFold = self::foldSearchText((string)$id);

            if ($idFold === $qFold || ($titleFold !== '' && $titleFold === $qFold)) {
                $base = 50000;
            } elseif ($titleFold !== '' && preg_match($wordRegex, $titleFold)) {
                $base = 600;
            } elseif (($titleFold !== '' && str_contains($titleFold, $qFold)) || str_contains($idFold, $qFold)) {
                $base = 150;
            } else {
                continue;
            }

            $upDeg = count($upstream[$id] ?? []);
            $downDeg = count($downstream[$id] ?? []);
            $eqBonus = (($n['record_type'] ?? 'equation') === 'equation') ? 100 : 0;
            $scored[$id] = $base + $eqBonus + (($upDeg + $downDeg) * 8) + ($downDeg * 4);
        }

        if (empty($scored)) {
            return [];
        }

        arsort($scored);
        return array_slice(array_keys($scored), 0, $limit);
    }

    /**
     * Resolve a user query (exact ID, alias, or title/keyword) to a canonical node ID in the graph.
     */
    private static function resolveNodeId(string $query, array $nodes, array $upstream = [], array $downstream = []): ?string {
        $candidates = self::resolveNodeCandidates($query, $nodes, $upstream, $downstream, 1);
        return $candidates[0] ?? null;
    }

    /**
     * Compute the shortest mathematical derivation path between two formulas using BFS.
     * Checks directed downstream first, then directed upstream, then bidirectional bridge.
     */
    public static function findDerivationPath(string $startId, string $endId): array {
        $graph = self::loadGraph();
        $nodes = $graph['nodes'] ?? [];
        $downstream = $graph['downstream'] ?? [];
        $upstream = $graph['upstream'] ?? [];

        $startCandidates = self::resolveNodeCandidates($startId, $nodes, $upstream, $downstream, 8);
        $endCandidates = self::resolveNodeCandidates($endId, $nodes, $upstream, $downstream, 8);

        if (empty($startCandidates) || empty($endCandidates)) {
            return ['found' => false, 'message' => 'Start or target formula not found in graph.'];
        }

        $sameExplicitQuery = self::foldSearchText($startId) === self::foldSearchText($endId)
            || self::resolveAlias($startId) === self::resolveAlias($endId);

        if ($sameExplicitQuery && $startCandidates[0] === $endCandidates[0]) {
            $only = $startCandidates[0];
            return [
                'found' => true,
                'mode' => 'downstream',
                'hops' => 0,
                'path_ids' => [$only],
                'path_nodes' => [$nodes[$only] ?? ['id' => $only]],
            ];
        }

        // Helper for multi-candidate BFS traversal
        $runBfs = function(string $mode, array $starts, array $ends) use ($nodes, $downstream, $upstream): ?array {
            $endSet = array_fill_keys($ends, true);
            $queue = [];
            $visited = [];
            foreach ($starts as $s) {
                $queue[] = [$s];
                $visited[$s] = true;
            }
            $maxDepth = 16;

            while (!empty($queue)) {
                $path = array_shift($queue);
                if (count($path) > $maxDepth) continue;
                $curr = end($path);

                if (count($path) > 1 && isset($endSet[$curr])) {
                    $pathNodes = array_map(fn($id) => $nodes[$id] ?? ['id' => $id], $path);
                    return [
                        'found' => true,
                        'mode' => $mode,
                        'hops' => count($path) - 1,
                        'path_ids' => $path,
                        'path_nodes' => $pathNodes
                    ];
                }

                $neighbors = [];
                if ($mode === 'downstream' || $mode === 'bridge') {
                    foreach ($downstream[$curr] ?? [] as $n) $neighbors[] = $n['id'];
                }
                if ($mode === 'upstream' || $mode === 'bridge') {
                    foreach ($upstream[$curr] ?? [] as $n) $neighbors[] = $n['id'];
                }

                foreach ($neighbors as $nid) {
                    if (!isset($visited[$nid])) {
                        $visited[$nid] = true;
                        $newPath = $path;
                        $newPath[] = $nid;
                        $queue[] = $newPath;
                    }
                }
            }
            return null;
        };

        $topStart = [$startCandidates[0]];
        $topEnd = [$endCandidates[0]];

        // Prefer primary hub-to-hub path first, then widen across candidate family members
        $res = $runBfs('downstream', $topStart, $topEnd)
            ?? $runBfs('upstream', $topStart, $topEnd)
            ?? $runBfs('bridge', $topStart, $topEnd)
            ?? $runBfs('downstream', $startCandidates, $endCandidates)
            ?? $runBfs('upstream', $startCandidates, $endCandidates)
            ?? $runBfs('bridge', $startCandidates, $endCandidates);

        if ($res !== null) {
            return $res;
        }

        return ['found' => false, 'message' => 'No derivation path found between these equations.'];
    }
}
