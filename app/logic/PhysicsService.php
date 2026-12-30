<?php

namespace app\logic;

use flight\Engine;

require_once __DIR__ . '/AuthService.php';
require_once __DIR__ . '/LatexSanitizer.php';
require_once __DIR__ . '/ShardSyncService.php';

class PhysicsService
{
    protected Engine $app;
    private LatexSanitizer $sanitizer;
    private ShardSyncService $syncService;
    private ?array $physicsContent = null;
    private bool $baseContentLoaded = false;
    private ?array $notationCache = null;
    private ?bool $isPreviewMode = null;
    private ?array $formulaAliases = null;
    private ?array $latexIndexCache = null;
    private ?array $canonicalLatexCache = null;
    public ?string $lastDbError = null;
    public bool $lastDbSaved = false;

    public function __construct(Engine $app)
    {
        $this->app = $app;
        $this->sanitizer = new LatexSanitizer();
        $this->syncService = new ShardSyncService($app, $this);
    }

    /**
     * Clears the memory cache of physics content, forcing a reload from disk.
     */
    public function clearCache(): void
    {
        $this->physicsContent = null;
        $this->baseContentLoaded = false;
        $this->notationCache = null;
        $this->latexIndexCache = null;
        $this->canonicalLatexCache = null;
    }

    /**
     * Fast, hash-based transactional upsert of modified JSON formula shards to MariaDB.
     */
    public function syncFormulasToDatabase(bool $force = false): array
    {
        return $this->syncService->syncFormulasToDatabase($force);
    }

    /**
     * Toggles or queries the active preview state.
     * Restricted to local developer studio or explicit CLI setPreviewMode(true)
     * so anonymous visitors cannot bypass MariaDB and HTML disk caches via ?preview=1.
     */
    public function isPreviewActive(): bool
    {
        if ($this->isPreviewMode !== null) {
            return $this->isPreviewMode;
        }

        $auth = new AuthService();
        if (!$auth->isLocalDevStudio()) {
            return false;
        }

        $previewQuery = $this->app->request()->query->preview ?? ($_GET['preview'] ?? null);
        $buildMode = $this->app->request()->query->build_mode ?? ($_GET['build_mode'] ?? null);

        if ($previewQuery !== null || $buildMode !== null) {
            return ($previewQuery === '1' || $buildMode === '1');
        }

        return ($_COOKIE['physics_preview'] ?? '0') === '1';
    }

    /**
     * Set explicit preview mode (useful for static builders or CLI sync tools).
     */
    public function setPreviewMode(bool $active): void
    {
        $this->isPreviewMode = $active;
    }

    /**
     * Memoized loader for standard physics content files.
     * Integrates dynamic shard lazy loading.
     */
    public function getPhysicsContent(?string $targetSlug = null): array
    {
        if (!$this->baseContentLoaded) {
            $existingFormulas = $this->physicsContent['formula_registry'] ?? [];
            $existingSubtopics = $this->physicsContent['subtopics'] ?? [];
            $baseDir = PROJECT_ROOT . '/app/config/content/';
            $this->physicsContent = [
                'topics' => [],
                'subtopics' => $existingSubtopics,
                'formula_registry' => $existingFormulas,
                'search_index' => [],
                'simulations' => [],
                'constants' => [],
                'notation' => $this->notationCache ?? []
            ];
            $this->baseContentLoaded = true;

            if (is_dir($baseDir)) {
                if (file_exists($baseDir . 'categories.json')) {
                    $this->physicsContent['topics'] = json_decode(file_get_contents($baseDir . 'categories.json'), true) ?: [];
                }
                // Formulas are now lazily loaded on-demand via loadFormula()
                // to optimize memory consumption and speed up page bootstrap times.
                if (file_exists($baseDir . 'search_index.json')) {
                    $this->physicsContent['search_index'] = json_decode(file_get_contents($baseDir . 'search_index.json'), true) ?: [];
                }
                if (file_exists($baseDir . 'constants.json')) {
                    $this->physicsContent['constants'] = json_decode(file_get_contents($baseDir . 'constants.json'), true) ?: [];
                }
                // notation.json is lazily loaded on-demand via getNotation()
                $simPath = PROJECT_ROOT . '/app/config/simulations.json';
                if (file_exists($simPath)) {
                    $this->physicsContent['simulations'] = json_decode(file_get_contents($simPath), true) ?: [];
                }
            }
        }

        if ($targetSlug) {
            $this->loadShardForSlug($targetSlug);
        }

        return $this->physicsContent;
    }

    /**
     * Lazily loads and memoizes the notation and fundamental constants registry.
     */
    public function getNotation(): array
    {
        if ($this->notationCache === null) {
            $notationPath = PROJECT_ROOT . '/app/config/content/notation.json';
            $this->notationCache = file_exists($notationPath)
                ? (json_decode(file_get_contents($notationPath), true) ?: [])
                : [];
            if ($this->physicsContent !== null) {
                $this->physicsContent['notation'] = $this->notationCache;
            }
        }

        return $this->notationCache;
    }

    /**
     * Lazily loads an individual physical JSON shard based on a requested slug.
     */
    public function loadShardForSlug(string $slug): void
    {
        $baseDir = PROJECT_ROOT . '/app/config/content/';
        
        // 1. Topic Hub check
        if (isset($this->physicsContent['topics'][$slug]['shard']) && !isset($this->physicsContent['topics'][$slug]['pillars'])) {
            $shardPath = $baseDir . $this->physicsContent['topics'][$slug]['shard'];
            if (file_exists($shardPath)) {
                $topicData = json_decode(file_get_contents($shardPath), true) ?: [];
                $topicData = $this->applyHubManifestOverlay($slug, $topicData);
                $this->physicsContent['topics'][$slug] = array_merge($this->physicsContent['topics'][$slug], $topicData);
            }
        }

        // 2. Subtopic Shard check
        if (isset($this->physicsContent['subtopics'][$slug])) {
            return;
        }

        $shardFile = $this->physicsContent['search_index'][$slug]['s'] ?? null;
        if ($shardFile && file_exists($baseDir . $shardFile)) {
            $shard = json_decode(file_get_contents($baseDir . $shardFile), true) ?: [];
            if (is_array($shard)) {
                $this->physicsContent['subtopics'] = array_merge($this->physicsContent['subtopics'], $shard);
            }
        }
    }

    /**
     * Loads all subtopic and topic shards from the file system.
     */
    public function loadAllShards(): void
    {
        $this->getPhysicsContent();
        $baseDir = PROJECT_ROOT . '/app/config/content/';

        // Load Main Topic Shards (with authoritative hub_manifests/*.json overlay)
        foreach ($this->physicsContent['topics'] ?? [] as $slug => $meta) {
            if (isset($meta['shard'])) {
                $shardPath = $baseDir . $meta['shard'];
                if (file_exists($shardPath)) {
                    $topicData = json_decode(file_get_contents($shardPath), true) ?: [];
                    $topicData = $this->applyHubManifestOverlay((string)$slug, $topicData);
                    $this->physicsContent['topics'][$slug] = array_merge($this->physicsContent['topics'][$slug], $topicData);
                }
            }
        }

        // Load Canonical Subtopic Shards (Explicit Allowlist)
        $subtopicShards = [
            'astrophysics.json',
            'classical-mechanics.json',
            'condensed-matter.json',
            'electromagnetism.json',
            'fluids-nonlinear.json',
            'legacy-orphans.json',
            'mathematical-methods.json',
            'philosophy-of-physics.json',
            'quantum-physics.json',
            'relativity.json',
            'standard-model.json',
            'theoretical-physics.json',
            'thermodynamics-statistical-mechanics.json'
        ];
        foreach ($subtopicShards as $file) {
            if (file_exists($baseDir . $file)) {
                $shard = json_decode(file_get_contents($baseDir . $file), true) ?: [];
                if (is_array($shard)) {
                    $this->physicsContent['subtopics'] = array_merge($this->physicsContent['subtopics'], $shard);
                }
            }
        }
    }

    /**
     * Overlays authoritative hub_manifests/{$slug}.json pillars & metadata onto a topic hub shard
     * so production cli_sync.php and offline/preview renders never drift from hub_manifests/.
     */
    private function applyHubManifestOverlay(string $slug, array $topicData): array
    {
        $manifestPath = PROJECT_ROOT . '/hub_manifests/' . $slug . '.json';
        if (!file_exists($manifestPath)) {
            return $topicData;
        }
        $manifest = json_decode((string)file_get_contents($manifestPath), true);
        if (!is_array($manifest)) {
            return $topicData;
        }

        if (!empty($manifest['title'])) {
            $topicData['title'] = $manifest['title'];
        }
        if (!empty($manifest['pillars']) && is_array($manifest['pillars'])) {
            $topicData['pillars'] = $manifest['pillars'];
        }
        $meta = is_array($manifest['metadata'] ?? null) ? $manifest['metadata'] : [];
        if (!empty($meta['intro'])) {
            $topicData['intro'] = $meta['intro'];
        }
        if (!empty($meta['field'])) {
            $topicData['field'] = $meta['field'];
        }
        if (!empty($meta['density'])) {
            $topicData['density'] = $meta['density'];
        }
        if (!empty($meta['bridges']) && is_array($meta['bridges'])) {
            $topicData['bridges'] = $meta['bridges'];
        }

        return $topicData;
    }

    /**
     * Resolves related subtopics deterministically using 100% Git-tracked manifold topology:
     *   1. Explicit outgoing prose cross-links (<a href="/physics/subtopic/...">)
     *   2. Direct parent/child or sibling parent lineage
     *   3. Shared formula_ids and search_index concept tokens
     *   4. Guaranteed cross-pillar bridge diversity ("Describing How It All Connects")
     *
     * Used identically by both subtopic.php (static HTML cache) and /physics/api/related-subtopics/@slug.
     */
    public function getRelatedTopics(string $currentSlug, int $limit = 3): array
    {
        if ($limit < 1 || $currentSlug === '') {
            return [];
        }

        $content = $this->getPhysicsContent($currentSlug);
        $index = $content['search_index'] ?? [];
        $topics = $content['topics'] ?? [];

        $currentNode = $content['subtopics'][$currentSlug] ?? null;
        if ($currentNode === null && !isset($index[$currentSlug])) {
            $fetched = $this->fetchAndPrepare('subtopics', $currentSlug);
            if (!empty($fetched) && is_array($fetched)) {
                $currentNode = $fetched;
            }
        }

        if ($currentNode === null && !isset($index[$currentSlug])) {
            return [];
        }

        // 1. Outgoing topological prose links from current article HTML
        $outgoingMap = [];
        $htmlContent = (string)($currentNode['content'] ?? '');
        if ($htmlContent !== '' && preg_match_all('~/physics/subtopic/([a-z0-9-]+)~', $htmlContent, $matches)) {
            foreach ($matches[1] as $linkedSlug) {
                if ($linkedSlug !== $currentSlug) {
                    $outgoingMap[$linkedSlug] = true;
                }
            }
        }

        // 2. Parent lineage lookup map
        $rawParents = $currentNode['parents'] ?? ($index[$currentSlug]['p'] ?? []);
        if (is_string($rawParents)) {
            $rawParents = json_decode($rawParents, true) ?: [$rawParents];
        }
        $currentParentMap = [];
        foreach ((array)$rawParents as $p) {
            if (is_string($p) && $p !== '') {
                $currentParentMap[$p] = true;
            }
        }

        // 3. Keyword & normalized formula_id lookup map (works even before search_index rebuild)
        $currentKeywordMap = [];
        foreach ((array)($index[$currentSlug]['k'] ?? []) as $kw) {
            if (is_string($kw) && $kw !== '') {
                $currentKeywordMap[$kw] = true;
            }
        }
        foreach ((array)($currentNode['formula_ids'] ?? []) as $fid) {
            if (is_string($fid) && $fid !== '') {
                $currentKeywordMap[str_replace('-', ' ', strtolower($fid))] = true;
            }
        }

        $currentShard = $this->resolveLogicalShard($currentSlug, $index, $topics);

        // Candidate pool: all search_index nodes + any brand-new outgoing linked slugs
        $candidateSlugs = array_keys($index);
        foreach (array_keys($outgoingMap) as $outSlug) {
            if (!isset($index[$outSlug])) {
                $candidateSlugs[] = $outSlug;
            }
        }

        $scored = [];
        foreach ($candidateSlugs as $slug) {
            if ($slug === $currentSlug) {
                continue;
            }

            $data = $index[$slug] ?? [];
            $score = 0.0;

            if (isset($outgoingMap[$slug])) {
                $score += 10.0;
            }

            $otherParents = (array)($data['p'] ?? []);
            if (isset($currentParentMap[$slug]) || in_array($currentSlug, $otherParents, true)) {
                $score += 8.0;
            } else {
                foreach ($otherParents as $op) {
                    if (is_string($op) && isset($currentParentMap[$op])) {
                        $score += 6.0;
                        break;
                    }
                }
            }

            if (!empty($currentKeywordMap) && !empty($data['k'])) {
                $overlap = 0;
                foreach ($data['k'] as $okw) {
                    if (is_string($okw) && isset($currentKeywordMap[$okw])) {
                        $overlap++;
                    }
                }
                if ($overlap > 0) {
                    $score += $overlap * 1.5;
                }
            }

            if ($score <= 0.0) {
                continue;
            }

            if (str_ends_with($slug, '-overview')) {
                $score -= 6.0;
            }

            if ($score > 0.0) {
                $scored[] = [
                    'slug' => $slug,
                    'score' => $score,
                    'shard' => $this->resolveLogicalShard($slug, $index, $topics),
                ];
            }
        }

        if (empty($scored)) {
            return [];
        }

        usort($scored, static function (array $a, array $b): int {
            $cmp = $b['score'] <=> $a['score'];
            return $cmp !== 0 ? $cmp : strcmp($a['slug'], $b['slug']);
        });

        $selected = array_slice($scored, 0, $limit);

        // 4. Cross-pillar bridge guarantee: ensure at least 1 cross-domain bridge when limit >= 2
        if ($limit >= 2 && count($selected) === $limit && $currentShard !== '') {
            $hasBridge = false;
            foreach ($selected as $item) {
                if ($item['shard'] !== '' && $item['shard'] !== $currentShard) {
                    $hasBridge = true;
                    break;
                }
            }
            if (!$hasBridge) {
                $totalCandidates = count($scored);
                for ($i = $limit; $i < $totalCandidates; $i++) {
                    $cand = $scored[$i];
                    if ($cand['shard'] !== '' && $cand['shard'] !== $currentShard && $cand['score'] >= 6.0) {
                        $selected[$limit - 1] = $cand;
                        break;
                    }
                }
            }
        }

        // 5. Lazily enrich only the winning slugs with domain titles and clean physical snippets
        $results = [];
        foreach ($selected as $item) {
            $rSlug = $item['slug'];
            $rShard = $item['shard'];
            $this->loadShardForSlug($rSlug);
            $winnerNode = $this->physicsContent['subtopics'][$rSlug] ?? null;
            if ($winnerNode === null) {
                $fetchedWinner = $this->fetchAndPrepare('subtopics', $rSlug);
                if (!empty($fetchedWinner) && is_array($fetchedWinner)) {
                    $winnerNode = $fetchedWinner;
                }
            }

            $title = (string)($winnerNode['title'] ?? ($index[$rSlug]['t'] ?? $rSlug));
            $domain = $this->resolveShardDomainTitle($rShard, $topics);
            $snippet = $this->extractCleanSubtopicSnippet(is_array($winnerNode) ? $winnerNode : []);
            $isBridge = ($rShard !== '' && $currentShard !== '' && $rShard !== $currentShard);

            $results[] = [
                'slug' => $rSlug,
                'title' => $title,
                'domain' => $domain,
                'url' => '/physics/subtopic/' . $rSlug,
                'snippet' => $snippet,
                'is_bridge' => $isBridge,
            ];
        }

        return $results;
    }

    /**
     * Resolves a subtopic's logical primary pillar shard (walking parent links for legacy-orphans.json).
     */
    private function resolveLogicalShard(string $slug, array $index, array $topics, array $seen = []): string
    {
        if (isset($seen[$slug])) {
            return '';
        }
        $seen[$slug] = true;

        if (isset($topics[$slug])) {
            return $slug . '.json';
        }

        $entry = $index[$slug] ?? [];
        $shard = (string)($entry['s'] ?? '');
        if ($shard !== '' && $shard !== 'legacy-orphans.json') {
            return $shard;
        }

        foreach ((array)($entry['p'] ?? []) as $parentSlug) {
            if (is_string($parentSlug) && $parentSlug !== '') {
                $resolved = $this->resolveLogicalShard($parentSlug, $index, $topics, $seen);
                if ($resolved !== '' && $resolved !== 'legacy-orphans.json') {
                    return $resolved;
                }
            }
        }

        return $shard;
    }

    /**
     * Maps a primary content shard filename (e.g. 'astrophysics.json') to its canonical Pillar title.
     */
    private function resolveShardDomainTitle(string $shardFile, array $topics): string
    {
        if ($shardFile === '') {
            return 'Physics';
        }
        $stem = basename($shardFile, '.json');
        if (isset($topics[$stem]['title']) && is_string($topics[$stem]['title'])) {
            return $topics[$stem]['title'];
        }
        if ($stem === 'legacy-orphans') {
            return 'Foundational Physics';
        }
        return ucwords(str_replace('-', ' ', $stem));
    }

    /**
     * Extracts a clean, plain-text summary snippet for related-subtopic cards.
     */
    private function extractCleanSubtopicSnippet(array $node, int $maxChars = 165): string
    {
        $snippet = trim((string)($node['snippet'] ?? ''));
        if ($snippet === '' && !empty($node['content'])) {
            $raw = (string)$node['content'];
            if (preg_match('~<p[^>]*>(.*?)</p>~is', $raw, $m)) {
                $raw = $m[1];
            }
            $raw = preg_replace('~<svg\b[^>]*>.*?</svg>~is', '', $raw) ?? $raw;
            $snippet = trim(preg_replace('/\s+/', ' ', strip_tags($raw)) ?? '');
        }

        if ($snippet === '') {
            return 'Explore governing principles, mathematical derivations, and topological connections.';
        }

        if (mb_strlen($snippet, 'UTF-8') > $maxChars) {
            $cut = mb_substr($snippet, 0, $maxChars, 'UTF-8');
            $lastSpace = mb_strrpos($cut, ' ', 0, 'UTF-8');
            if ($lastSpace !== false && $lastSpace > (int)($maxChars * 0.6)) {
                $cut = mb_substr($cut, 0, $lastSpace, 'UTF-8');
            }
            $snippet = rtrim($cut, " \t\n\r\0\x0B,.;:-") . '…';
        }

        return $snippet;
    }

    /**
     * Resolves breadcrumbs and traces lineage recursively.
     */
    public function resolveBreadcrumbs(array $parentSlugs, array $visited = []): array
    {
        $content = $this->getPhysicsContent();
        $hubs = [];
        $intermediates = [];

        foreach ($parentSlugs as $slug) {
            if (in_array($slug, $visited)) continue;
            $visited[] = $slug;

            // 1. Topic Hub check
            if (isset($content['topics'][$slug])) {
                $hubs[$slug] = [
                    'title' => $content['topics'][$slug]['title'],
                    'url' => '/physics/topic/' . $slug
                ];
            } else {
                // 2. Subtopic check
                $subData = $this->fetchAndPrepare('subtopics', $slug);
                if (!empty($subData) && isset($subData['title'])) {
                    $intermediates[$slug] = [
                        'title' => $subData['title'],
                        'url' => '/physics/subtopic/' . $slug,
                        'parents' => !empty($subData['parents']) ? (array)$subData['parents'] : []
                    ];
                }
            }
        }

        $crumbs = [];
        if (!empty($hubs)) {
            $crumbs[] = [
                'is_multi' => true,
                'links' => array_values($hubs)
            ];
        }

        if (empty($hubs) && !empty($intermediates)) {
            $first = reset($intermediates);
            $ancestors = $this->resolveBreadcrumbs($first['parents'], $visited);
            $crumbs = array_merge($ancestors, [[
                'title' => $first['title'],
                'url' => $first['url']
            ]]);
        } elseif (!empty($intermediates)) {
            $first = reset($intermediates);
            $crumbs[] = [
                'title' => $first['title'],
                'url' => $first['url']
            ];
        }

        return $crumbs;
    }

    /**
     * Queries files directly during preview state, or triggers secondary MariaDB fallback.
     */
    public function fetchAllData(string $table): array
    {
        if ($this->isPreviewActive()) {
            $this->loadAllShards();
            $content = $this->getPhysicsContent();
            $list = [];
            foreach ($content[$table] ?? [] as $slug => $data) {
                $data['slug'] = $slug;
                $list[] = $data;
            }
            return $list;
        }
        if (!in_array($table, ['topics', 'subtopics', 'formulas', 'simulations'], true)) {
            throw new \InvalidArgumentException("Invalid physics table requested: {$table}");
        }
        try {
            return $this->app->db()->fetchAll("SELECT * FROM {$table} ORDER BY id ASC");
        } catch (\Throwable $e) {
            $this->loadAllShards();
            $content = $this->getPhysicsContent();
            $list = [];
            foreach ($content[$table] ?? [] as $slug => $data) {
                $data['slug'] = $slug;
                $list[] = $data;
            }
            return $list;
        }
    }

    /**
     * Resolves a formula alias slug to its canonical shard/database ID.
     */
    public function resolveFormulaId(string $fId): string
    {
        if ($this->formulaAliases === null) {
            $aliasPath = PROJECT_ROOT . '/app/config/content/formula_aliases.json';
            if (file_exists($aliasPath)) {
                $this->formulaAliases = json_decode((string)file_get_contents($aliasPath), true) ?: [];
            } else {
                $this->formulaAliases = [];
            }
        }
        $trimmed = trim($fId);
        return (string)($this->formulaAliases[$trimmed] ?? $trimmed);
    }

    /**
     * Lazily resolves and loads an individual formula from the 256 hash-based shards.
     */
    public function loadFormula(string $fId): ?array
    {
        $fId = $this->resolveFormulaId($fId);
        if ($fId === '') {
            return null;
        }

        if (isset($this->physicsContent['formula_registry'][$fId])) {
            return $this->physicsContent['formula_registry'][$fId];
        }

        // Live Production Mode: Query MariaDB table with error fallback
        if (!$this->isPreviewActive()) {
            try {
                $row = $this->app->db()->fetchRow("SELECT * FROM formulas WHERE id = ?", [$fId]);
                if ($row) {
                    $formula = is_object($row) && method_exists($row, 'getData') ? $row->getData() : (array) $row;
                    foreach (array_keys($formula) as $rawKey) {
                        if (is_int($rawKey) || ctype_digit((string) $rawKey)) {
                            unset($formula[$rawKey]);
                        }
                    }
                    if (!empty($formula)) {
                        if (isset($formula['semantic_variables'])) {
                            $formula['semantic_variables'] = is_string($formula['semantic_variables'])
                                ? (json_decode($formula['semantic_variables'], true) ?: [])
                                : $formula['semantic_variables'];
                        }
                        if (isset($formula['constraints'])) {
                            $formula['constraints'] = is_string($formula['constraints'])
                                ? (json_decode($formula['constraints'], true) ?: [])
                                : $formula['constraints'];
                        }
                        if (isset($formula['related_formula_ids'])) {
                            $formula['related_formula_ids'] = is_string($formula['related_formula_ids'])
                                ? (json_decode($formula['related_formula_ids'], true) ?: [])
                                : $formula['related_formula_ids'];
                        }
                        if (isset($formula['subcomponents'])) {
                            $formula['subcomponents'] = is_string($formula['subcomponents'])
                                ? (json_decode($formula['subcomponents'], true) ?: [])
                                : $formula['subcomponents'];
                        }
                        $hasStepsCol = array_key_exists('derivation_steps', $formula);
                        $hasCasCol = array_key_exists('cas_validation', $formula);
                        $hasEnrichedCols = array_key_exists('description', $formula)
                            && array_key_exists('category', $formula)
                            && array_key_exists('lineage_confidence', $formula)
                            && array_key_exists('record_type', $formula)
                            && array_key_exists('equation_family', $formula);

                        if (isset($formula['derivation_steps'])) {
                            $formula['derivation_steps'] = is_string($formula['derivation_steps'])
                                ? (json_decode($formula['derivation_steps'], true) ?: [])
                                : $formula['derivation_steps'];
                        }
                        if (isset($formula['cas_validation'])) {
                            $formula['cas_validation'] = is_string($formula['cas_validation'])
                                ? (json_decode($formula['cas_validation'], true) ?: null)
                                : $formula['cas_validation'];
                        }
                        // Dual-Layer Schema Resilience: Only read the Git shard from disk if the MariaDB table
                        // schema has not yet been migrated to include the full enriched column set.
                        if (!$hasStepsCol || !$hasCasCol || !$hasEnrichedCols) {
                            $hexPrefix = substr(md5($fId), 0, 2);
                            $shardFile = PROJECT_ROOT . '/app/config/content/formulas/' . $hexPrefix . '/shard_' . $hexPrefix . '.json';
                            if (file_exists($shardFile)) {
                                $rawShard = json_decode(file_get_contents($shardFile), true);
                                if (!$hasStepsCol && !empty($rawShard[$fId]['derivation_steps'])) {
                                    $formula['derivation_steps'] = $rawShard[$fId]['derivation_steps'];
                                }
                                if (empty($formula['derivation_type']) && !empty($rawShard[$fId]['derivation_type'])) {
                                    $formula['derivation_type'] = $rawShard[$fId]['derivation_type'];
                                }
                                if (!$hasCasCol && !empty($rawShard[$fId]['cas_validation'])) {
                                    $formula['cas_validation'] = $rawShard[$fId]['cas_validation'];
                                }
                                foreach (['description', 'category', 'lineage_confidence', 'record_type', 'equation_family'] as $enrichedField) {
                                    if (!array_key_exists($enrichedField, $formula) && isset($rawShard[$fId][$enrichedField])) {
                                        $formula[$enrichedField] = $rawShard[$fId][$enrichedField];
                                    }
                                }
                            }
                        }
                        if (!empty($formula['equation'])) {
                            $formula['latex_source'] = $formula['equation'];
                        }
                        if (!empty($formula['equation_svg'])) {
                            $formula['equation'] = $formula['equation_svg'];
                        }
                        $formula['id'] = $fId;
                        $formula = $this->sanitizeFormulaText($formula);
                        $this->physicsContent['formula_registry'][$fId] = $formula;
                        return $formula;
                    }
                }
            } catch (\Throwable $e) {
                error_log("Database loadFormula failed, falling back to shards: " . $e->getMessage());
            }
        }

        // Development/Fallback Mode: Load from local JSON shards
        $baseDir = PROJECT_ROOT . '/app/config/content/';
        $hexPrefix = substr(md5($fId), 0, 2);
        $shardPaths = [
            $baseDir . 'formulas/' . $hexPrefix . '/shard_' . $hexPrefix . '.json',
            $baseDir . 'formulas/shard_' . $hexPrefix . '.json'
        ];

        foreach ($shardPaths as $shardPath) {
            if (file_exists($shardPath)) {
                $shardContent = json_decode(file_get_contents($shardPath), true) ?: [];
                if (isset($shardContent[$fId])) {
                    $formula = $shardContent[$fId];
                    $formula['id'] = $fId;
                    if (!empty($formula['equation'])) {
                        $formula['latex_source'] = $formula['equation'];
                    }
                    if (!empty($formula['equation_svg'])) {
                        $formula['equation'] = $formula['equation_svg'];
                    }
                    $formula = $this->sanitizeFormulaText($formula);
                    $this->physicsContent['formula_registry'][$fId] = $formula;
                    return $formula;
                }
            }
        }

        // Fallback to check the loaded registry or look in monolithic formulas.json if it exists
        if (file_exists($baseDir . 'formulas.json')) {
            $monolithic = json_decode(file_get_contents($baseDir . 'formulas.json'), true) ?: [];
            if (isset($monolithic[$fId])) {
                $formula = $this->sanitizeFormulaText($monolithic[$fId]);
                $formula['id'] = $fId;
                $this->physicsContent['formula_registry'][$fId] = $formula;
                return $formula;
            }
        }

        return null;
    }

    /**
     * Atomically saves or updates a formula across:
     *  1. The target JSON hash shard (app/config/content/formulas/[xx]/shard_[xx].json)
     *  2. The MariaDB formulas table (with dynamic MathJax reset)
     *  3. The formulas_latex_index.json lookup mapping
     *
     * @param string $fId Formula ID
     * @param array $data Complete formula record data
     * @return bool True on success, false on failure
     */
    public function saveFormula(string $fId, array $data): bool
    {
        if (empty($fId) || empty($data)) {
            return false;
        }

        // Strip any numeric keys (e.g. from PDO::FETCH_BOTH) so they never leak into shards
        foreach (array_keys($data) as $rawKey) {
            if (is_int($rawKey) || ctype_digit((string) $rawKey)) {
                unset($data[$rawKey]);
            }
        }

        // 1. Sanitize equation against HTML tags and formatting leaks
        if (!empty($data['equation']) && is_string($data['equation'])) {
            $data['equation'] = $this->sanitizer->sanitizeEquation($data['equation']);
        }

        // 2. Sanitize all prose fields against control collisions and normalize math delimiters
        $data = $this->sanitizer->sanitizeProseFields($data);

        // 2. Determine target JSON shard path
        $hex = substr(md5($fId), 0, 2);
        $shardDir = PROJECT_ROOT . '/app/config/content/formulas/' . $hex;
        $shardPath = $shardDir . '/shard_' . $hex . '.json';

        if (!is_dir($shardDir)) {
            mkdir($shardDir, 0755, true);
        }

        $previousEquation = '';
        $jsonFlags = JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;
        $jsonEncoded = $this->updateJsonFileLocked($shardPath, function (array $shardData) use ($fId, &$data, &$previousEquation) {
            $previousEquation = $shardData[$fId]['equation'] ?? '';
            // Preserve existing cas_validation if not explicitly supplied and equation is unchanged
            if (!isset($data['cas_validation']) && isset($shardData[$fId]['cas_validation'])) {
                $oldEq = $shardData[$fId]['equation'] ?? '';
                $newEq = $data['equation'] ?? '';
                if ($oldEq === $newEq) {
                    $data['cas_validation'] = $shardData[$fId]['cas_validation'];
                }
            }

            // Preserve enriched metadata fields from existing shard entry on partial updates
            foreach (['category', 'record_type', 'lineage_confidence', 'equation_family', 'description', 'notation_variants'] as $metaField) {
                if (empty($data[$metaField]) && !empty($shardData[$fId][$metaField])) {
                    $data[$metaField] = $shardData[$fId][$metaField];
                }
            }
            if (empty($data['record_type'])) {
                $data['record_type'] = str_contains($data['equation'] ?? '', '=') ? 'equation' : 'symbol_or_term';
            }
            if (empty($data['lineage_confidence'])) {
                $data['lineage_confidence'] = empty($data['parent_formula_id']) ? 'root_axiom' : 'curated';
            }

            // Ensure semantic_variables is an object in JSON (never empty array [])
            if (!isset($data['semantic_variables']) || !is_array($data['semantic_variables']) || empty($data['semantic_variables'])) {
                $data['semantic_variables'] = (object)[];
            }

            // Update shard array
            $shardData[$fId] = $data;

            // Sanitize all entries in shard to guarantee no neighboring formula has [] for semantic_variables
            foreach ($shardData as $key => &$entry) {
                if (is_array($entry)) {
                    if (!isset($entry['semantic_variables']) || !is_array($entry['semantic_variables']) || empty($entry['semantic_variables'])) {
                        $entry['semantic_variables'] = (object)[];
                    }
                }
            }
            unset($entry);
            return $shardData;
        }, $jsonFlags);

        if ($jsonEncoded === null) {
            error_log("Failed to write formula to shard: {$shardPath}");
            return false;
        }

        // Automatically synchronize the SHA-256 hash registry for this shard under LOCK_EX
        $registryPath = PROJECT_ROOT . '/app/config/formulas_hash_registry.json';
        if (file_exists($registryPath)) {
            $relativePath = str_replace(PROJECT_ROOT . '/', '', $shardPath);
            $shardHash = hash('sha256', $jsonEncoded);
            $this->updateJsonFileLocked($registryPath, function (array $reg) use ($relativePath, $shardHash) {
                $reg[$relativePath] = $shardHash;
                return $reg;
            }, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        }

        // 3. Update MariaDB record if database connection is available
        $this->lastDbSaved = false;
        $this->lastDbError = null;
        try {
            if ($this->app && \Flight::has('db')) {
                $db = $this->app->db();
                $existing = $db->fetchRow("SELECT id FROM formulas WHERE id = ?", [$fId]);

                $semanticVars = !empty($data['semantic_variables']) ? (is_string($data['semantic_variables']) ? $data['semantic_variables'] : json_encode($data['semantic_variables'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                $constraints = !empty($data['constraints']) ? (is_string($data['constraints']) ? $data['constraints'] : json_encode($data['constraints'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                $subcomponents = !empty($data['subcomponents']) ? (is_string($data['subcomponents']) ? $data['subcomponents'] : json_encode($data['subcomponents'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                $derivationSteps = !empty($data['derivation_steps']) ? (is_string($data['derivation_steps']) ? $data['derivation_steps'] : json_encode($data['derivation_steps'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                $casValidation = !empty($data['cas_validation']) ? (is_string($data['cas_validation']) ? $data['cas_validation'] : json_encode($data['cas_validation'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                $relatedIds = !empty($data['related_formula_ids']) ? (is_string($data['related_formula_ids']) ? $data['related_formula_ids'] : json_encode($data['related_formula_ids'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;

                if ($existing) {
                    try {
                        $db->runQuery(
                            "UPDATE formulas SET 
                                title = ?, 
                                category = ?, 
                                record_type = ?, 
                                equation_family = ?, 
                                equation = ?, 
                                description = ?, 
                                conceptual_definition = ?, 
                                intuitive_summary = ?, 
                                interpretation = ?, 
                                symmetry_origin = ?, 
                                limits_and_boundary = ?, 
                                semantic_variables = ?, 
                                parent_formula_id = ?, 
                                derivation_type = ?, 
                                lineage_confidence = ?, 
                                subcomponents = ?, 
                                derivation_steps = ?, 
                                cas_validation = ?, 
                                constraints = ?, 
                                related_formula_ids = ?, 
                                status = ?, 
                                unit_system = ?, 
                                equation_svg = NULL 
                            WHERE id = ?",
                            [
                                $data['title'] ?? null,
                                $data['category'] ?? null,
                                $data['record_type'] ?? null,
                                $data['equation_family'] ?? null,
                                $data['equation'] ?? null,
                                $data['description'] ?? null,
                                $data['conceptual_definition'] ?? null,
                                $data['intuitive_summary'] ?? null,
                                $data['interpretation'] ?? null,
                                $data['symmetry_origin'] ?? null,
                                $data['limits_and_boundary'] ?? null,
                                $semanticVars,
                                $data['parent_formula_id'] ?? null,
                                $data['derivation_type'] ?? null,
                                $data['lineage_confidence'] ?? null,
                                $subcomponents,
                                $derivationSteps,
                                $casValidation,
                                $constraints,
                                $relatedIds,
                                $data['status'] ?? 'platinum',
                                $data['unit_system'] ?? null,
                                $fId
                            ]
                        );
                    } catch (\Throwable $colErr) {
                        // Fallback in case schema migration has not run yet
                        $db->runQuery(
                            "UPDATE formulas SET 
                                title = ?, 
                                equation = ?, 
                                conceptual_definition = ?, 
                                intuitive_summary = ?, 
                                interpretation = ?, 
                                symmetry_origin = ?, 
                                limits_and_boundary = ?, 
                                semantic_variables = ?, 
                                parent_formula_id = ?, 
                                derivation_type = ?, 
                                subcomponents = ?, 
                                constraints = ?, 
                                related_formula_ids = ?, 
                                status = ?, 
                                unit_system = ?, 
                                equation_svg = NULL 
                            WHERE id = ?",
                            [
                                $data['title'] ?? null,
                                $data['equation'] ?? null,
                                $data['conceptual_definition'] ?? null,
                                $data['intuitive_summary'] ?? null,
                                $data['interpretation'] ?? null,
                                $data['symmetry_origin'] ?? null,
                                $data['limits_and_boundary'] ?? null,
                                $semanticVars,
                                $data['parent_formula_id'] ?? null,
                                $data['derivation_type'] ?? null,
                                $subcomponents,
                                $constraints,
                                $relatedIds,
                                $data['status'] ?? 'platinum',
                                $data['unit_system'] ?? null,
                                $fId
                            ]
                        );
                    }
                } else {
                    try {
                        $db->runQuery(
                            "INSERT INTO formulas (id, title, category, record_type, equation_family, equation, description, conceptual_definition, intuitive_summary, interpretation, symmetry_origin, limits_and_boundary, semantic_variables, parent_formula_id, derivation_type, lineage_confidence, subcomponents, derivation_steps, cas_validation, constraints, related_formula_ids, status, unit_system, equation_svg) 
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
                            [
                                $fId,
                                $data['title'] ?? null,
                                $data['category'] ?? null,
                                $data['record_type'] ?? null,
                                $data['equation_family'] ?? null,
                                $data['equation'] ?? null,
                                $data['description'] ?? null,
                                $data['conceptual_definition'] ?? null,
                                $data['intuitive_summary'] ?? null,
                                $data['interpretation'] ?? null,
                                $data['symmetry_origin'] ?? null,
                                $data['limits_and_boundary'] ?? null,
                                $semanticVars,
                                $data['parent_formula_id'] ?? null,
                                $data['derivation_type'] ?? null,
                                $data['lineage_confidence'] ?? null,
                                $subcomponents,
                                $derivationSteps,
                                $casValidation,
                                $constraints,
                                $relatedIds,
                                $data['status'] ?? 'platinum',
                                $data['unit_system'] ?? null
                            ]
                        );
                    } catch (\Throwable $colErr) {
                        $db->runQuery(
                            "INSERT INTO formulas (id, title, equation, conceptual_definition, intuitive_summary, interpretation, symmetry_origin, limits_and_boundary, semantic_variables, parent_formula_id, derivation_type, subcomponents, constraints, related_formula_ids, status, unit_system, equation_svg) 
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)",
                            [
                                $fId,
                                $data['title'] ?? null,
                                $data['equation'] ?? null,
                                $data['conceptual_definition'] ?? null,
                                $data['intuitive_summary'] ?? null,
                                $data['interpretation'] ?? null,
                                $data['symmetry_origin'] ?? null,
                                $data['limits_and_boundary'] ?? null,
                                $semanticVars,
                                $data['parent_formula_id'] ?? null,
                                $data['derivation_type'] ?? null,
                                $subcomponents,
                                $constraints,
                                $relatedIds,
                                $data['status'] ?? 'platinum',
                                $data['unit_system'] ?? null
                            ]
                        );
                    }
                }
                $this->lastDbSaved = true;
            } else {
                $this->lastDbError = "Database service not registered in Flight container.";
            }
        } catch (\Throwable $e) {
            $this->lastDbError = $e->getMessage();
            error_log("Database saveFormula failed for {$fId}: " . $e->getMessage());
        }

        // 4. Update formulas_latex_index.json lookup mapping under LOCK_EX
        if (!empty($data['equation'])) {
            $normalizedKey = $this->normalizeLatex($data['equation']);
            $oldNormalizedKey = ($previousEquation !== '' && $previousEquation !== $data['equation'])
                ? $this->normalizeLatex($previousEquation)
                : '';
            if (!empty($normalizedKey)) {
                $indexFile = PROJECT_ROOT . '/app/config/formulas_latex_index.json';
                $this->updateJsonFileLocked($indexFile, function (array $index) use ($normalizedKey, $oldNormalizedKey, $fId) {
                    if ($oldNormalizedKey !== '' && $oldNormalizedKey !== $normalizedKey && ($index[$oldNormalizedKey] ?? null) === $fId) {
                        unset($index[$oldNormalizedKey]);
                    }
                    $index[$normalizedKey] = $fId;
                    return $index;
                }, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
                $this->latexIndexCache = null;
                $this->canonicalLatexCache = null;
            }
        }

        // 5. Update runtime in-memory cache
        $this->physicsContent['formula_registry'][$fId] = $data;

        return true;
    }

    /**
     * Atomically reads, mutates, and writes a JSON map file under an exclusive advisory lock (LOCK_EX).
     * Returns the encoded JSON string on success or null on failure.
     */
    private function updateJsonFileLocked(string $filePath, callable $mutator, int $jsonFlags = JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE): ?string
    {
        $fp = @fopen($filePath, 'c+');
        if ($fp === false) {
            return null;
        }
        if (!flock($fp, LOCK_EX)) {
            fclose($fp);
            return null;
        }

        rewind($fp);
        $raw = stream_get_contents($fp);
        $decoded = ($raw !== false && $raw !== '') ? (json_decode($raw, true) ?: []) : [];
        if (!is_array($decoded)) {
            $decoded = [];
        }

        $updated = $mutator($decoded);
        $encoded = json_encode($updated, $jsonFlags);
        if ($encoded === false) {
            flock($fp, LOCK_UN);
            fclose($fp);
            return null;
        }

        ftruncate($fp, 0);
        rewind($fp);
        $written = fwrite($fp, $encoded);
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);

        return ($written === false) ? null : $encoded;
    }

    /**
     * Sanitizes malformed TeX escape sequences in formula prose fields.
     */
    private function sanitizeFormulaText(array $formula): array
    {
        return $this->sanitizer->sanitizeFormulaText($formula);
    }

    /**
     * Resolves a formula with its full parent/child hierarchy objects attached.
     */
    public function getFormulaWithHierarchy(string $fId): ?array
    {
        $canonicalId = $this->resolveFormulaId($fId);
        $formula = $this->loadFormula($canonicalId);
        if (!$formula) {
            return null;
        }

        $canonicalId = (string)($formula['id'] ?? $canonicalId);
        $formula['id'] = $canonicalId;

        // Hydrate consolidated notation_variants from the canonical hex shard when loaded via MariaDB
        if (!array_key_exists('notation_variants', $formula)) {
            $hexPrefix = substr(md5($canonicalId), 0, 2);
            $shardFile = PROJECT_ROOT . '/app/config/content/formulas/' . $hexPrefix . '/shard_' . $hexPrefix . '.json';
            if (file_exists($shardFile)) {
                $rawShard = json_decode((string)file_get_contents($shardFile), true);
                if (!empty($rawShard[$canonicalId]['notation_variants']) && is_array($rawShard[$canonicalId]['notation_variants'])) {
                    $formula['notation_variants'] = $rawShard[$canonicalId]['notation_variants'];
                }
            }
        }

        // 1. Resolve Parent Formula if present
        if (!empty($formula['parent_formula_id'])) {
            $parentId = $this->resolveFormulaId((string)$formula['parent_formula_id']);
            $parentObj = $this->loadFormula($parentId);

            if ($parentObj) {
                $parentId = (string)($parentObj['id'] ?? $parentId);
                $formula['parent_formula'] = [
                    'id' => $parentId,
                    'title' => $parentObj['title'] ?? 'Parent Formula',
                    'equation' => $parentObj['equation'] ?? '',
                    'lineage_confidence' => $parentObj['lineage_confidence'] ?? null,
                    'record_type' => $parentObj['record_type'] ?? null,
                    'url' => '/physics/equation-explainer?id=' . urlencode($parentId)
                ];

                // 1b. Resolve Co-Derived Siblings & Parallel Family Equations
                $siblings = [];
                $seenSibIds = [$canonicalId => true, $parentId => true];
                $parentSubs = $parentObj['subcomponents'] ?? [];
                if (is_array($parentSubs)) {
                    foreach ($parentSubs as $sibItem) {
                        $sibId = is_string($sibItem) ? $sibItem : ($sibItem['id'] ?? '');
                        if (!$sibId || isset($seenSibIds[$sibId])) continue;
                        $sibObj = $this->loadFormula($sibId);
                        if ($sibObj) {
                            $seenSibIds[$sibId] = true;
                            $siblings[] = [
                                'id' => $sibId,
                                'title' => $sibObj['title'] ?? 'Co-Derived Equation',
                                'equation' => $sibObj['equation'] ?? '',
                                'derivation_type' => 'CO_DERIVED_SIBLING',
                                'lineage_confidence' => $sibObj['lineage_confidence'] ?? null,
                                'record_type' => $sibObj['record_type'] ?? null,
                                'url' => '/physics/equation-explainer?id=' . urlencode($sibId)
                            ];
                        }
                        if (count($siblings) >= 8) break;
                    }
                }

                // If direct parent has few other children, include parallel branches from grandparent
                if (count($siblings) < 6 && !empty($parentObj['parent_formula_id'])) {
                    $gpId = $parentObj['parent_formula_id'];
                    $gpObj = $this->loadFormula($gpId);
                    if ($gpObj && !empty($gpObj['subcomponents']) && is_array($gpObj['subcomponents'])) {
                        $seenSibIds[$gpId] = true;
                        foreach ($gpObj['subcomponents'] as $uncleItem) {
                            $uncleId = is_string($uncleItem) ? $uncleItem : ($uncleItem['id'] ?? '');
                            if (!$uncleId || isset($seenSibIds[$uncleId])) continue;
                            $uncleObj = $this->loadFormula($uncleId);
                            if ($uncleObj) {
                                $seenSibIds[$uncleId] = true;
                                $siblings[] = [
                                    'id' => $uncleId,
                                    'title' => $uncleObj['title'] ?? 'Parallel Branch Equation',
                                    'equation' => $uncleObj['equation'] ?? '',
                                    'derivation_type' => 'PARALLEL_BRANCH',
                                    'lineage_confidence' => $uncleObj['lineage_confidence'] ?? null,
                                    'record_type' => $uncleObj['record_type'] ?? null,
                                    'url' => '/physics/equation-explainer?id=' . urlencode($uncleId)
                                ];
                            }
                            if (count($siblings) >= 8) break;
                        }
                    }
                }
                $formula['sibling_formulas'] = $siblings;
            }
        }

        // 2. Resolve Subcomponents if present
        if (!empty($formula['subcomponents']) && is_array($formula['subcomponents'])) {
            $resolvedChildren = [];
            foreach ($formula['subcomponents'] as $childId) {
                if (is_string($childId)) {
                    $childObj = $this->loadFormula($childId);
                    if ($childObj) {
                        $resolvedChildren[] = [
                            'id' => $childId,
                            'title' => $childObj['title'] ?? 'Derived Equation',
                            'equation' => $childObj['equation'] ?? '',
                            'derivation_type' => $childObj['derivation_type'] ?? 'DERIVED_FROM',
                            'lineage_confidence' => $childObj['lineage_confidence'] ?? null,
                            'record_type' => $childObj['record_type'] ?? null,
                            'url' => '/physics/equation-explainer?id=' . urlencode($childId)
                        ];
                    }
                } elseif (is_array($childId) && !empty($childId['id'])) {
                    $childIdStr = $childId['id'];
                    $childObj = $this->loadFormula($childIdStr);
                    if ($childObj) {
                        $resolvedChildren[] = [
                            'id' => $childIdStr,
                            'title' => $childObj['title'] ?? ($childId['title'] ?? 'Derived Equation'),
                            'equation' => $childObj['equation'] ?? ($childId['equation'] ?? ''),
                            'derivation_type' => $childObj['derivation_type'] ?? ($childId['derivation_type'] ?? 'DERIVED_FROM'),
                            'lineage_confidence' => $childObj['lineage_confidence'] ?? ($childId['lineage_confidence'] ?? null),
                            'record_type' => $childObj['record_type'] ?? ($childId['record_type'] ?? null),
                            'url' => '/physics/equation-explainer?id=' . urlencode($childIdStr)
                        ];
                    }
                }
            }
            $formula['subcomponents'] = $resolvedChildren;
        } else {
            $formula['subcomponents'] = [];
        }

        return $formula;
    }

    /**
     * Traverses the Science Knowledge Graph for a given formula ID.
     * Returns the target node, parent formula node (if derived), child derivative nodes,
     * and related formula nodes.
     */
    public function getFormulaGraph(string $formulaId): array
    {
        $formula = $this->loadFormula($formulaId);
        if (!$formula) {
            return ['node' => null, 'parent' => null, 'children' => [], 'related' => []];
        }

        $formula['id'] = $formulaId;
        $db = null;
        try {
            $db = $this->app->db();
        } catch (\Throwable $e) {
            $db = null;
        }

        $parent = null;
        if (!empty($formula['parent_formula_id'])) {
            $parent = $this->loadFormula($formula['parent_formula_id']);
            if ($parent) {
                $parent['id'] = $formula['parent_formula_id'];
            }
        }

        $children = [];
        try {
            $childRows = $db->fetchAll(
                "SELECT id, title, equation, derivation_type, constraints 
                 FROM formulas 
                 WHERE parent_formula_id = ?",
                [$formulaId]
            );
            foreach ($childRows as $row) {
                $children[] = [
                    'id' => $row['id'],
                    'title' => $row['title'],
                    'equation' => $row['equation'],
                    'derivation_type' => $row['derivation_type'],
                    'constraints' => !empty($row['constraints']) ? json_decode($row['constraints'], true) : null
                ];
            }
        } catch (\Exception $e) {
            // DB fallback
        }

        $related = [];
        $relatedIds = $formula['related_formula_ids'] ?? [];
        if (!empty($relatedIds)) {
            foreach ($relatedIds as $relId) {
                $relNode = $this->loadFormula($relId);
                if ($relNode) {
                    $related[] = [
                        'id' => $relId,
                        'title' => $relNode['title'],
                        'equation' => $relNode['equation'] ?? ''
                    ];
                }
            }
        }

        return [
            'node' => $formula,
            'parent' => $parent,
            'children' => $children,
            'related' => $related
        ];
    }

    /**
     * Fetches, validates cache invalidations, and maps formula identities.
     */
    public function fetchAndPrepare(string $table, string $slug): array
    {
        $content = $this->getPhysicsContent($slug);
        
        // Dynamic stale-cache fallback (local development only; production syncs atomically via cli_sync.php)
        if (
            !$this->isPreviewActive()
            && AuthService::resolveAppEnv() !== 'production'
            && $table === 'subtopics'
            && isset($content['subtopics'][$slug])
        ) {
            try {
                $this->syncIndividualSubtopic($slug, $content['subtopics'][$slug]);
            } catch (\Throwable $e) {
                // Non-fatal when running in offline/db-unavailable fallback mode
            }
        }

        if ($this->isPreviewActive()) {
            $data = $content[$table][$slug] ?? null;
            if (!$data) return [];
            $data['slug'] = $slug;
            
            $data['formulas'] = [];
            if (!empty($data['formula_ids'])) {
                foreach ($data['formula_ids'] as $f_id) {
                    $formula = $this->loadFormula($f_id);
                    if ($formula) {
                        $formula['id'] = $f_id;
                        $data['formulas'][] = $formula;
                    }
                }
            }
            return $data;
        }

        if (!in_array($table, ['topics', 'subtopics', 'formulas', 'simulations'], true)) {
            throw new \InvalidArgumentException("Invalid physics table requested: {$table}");
        }
        $row = null;
        try {
            $row = $this->app->db()->fetchRow("SELECT * FROM {$table} WHERE slug = ?", [$slug]);
        } catch (\Throwable $e) {
            $row = null;
        }

        if (!$row || (is_object($row) && method_exists($row, 'count') && count($row) === 0)) {
            $data = $content[$table][$slug] ?? null;
            if (!$data) return [];
            $data['slug'] = $slug;
            $data['formulas'] = [];
            if (!empty($data['formula_ids'])) {
                foreach ($data['formula_ids'] as $f_id) {
                    $formula = $this->loadFormula($f_id);
                    if ($formula) {
                        $formula['id'] = $f_id;
                        $data['formulas'][] = $formula;
                    }
                }
            }
            return $data;
        }

        $data = is_object($row) && method_exists($row, 'getData') ? $row->getData() : (array) $row;
        if (empty($data)) return [];
        $f_ids = !empty($data['formula_data']) ? (is_string($data['formula_data']) ? json_decode($data['formula_data'], true) : $data['formula_data']) : [];
        $data['formula_ids'] = $f_ids;

        if (isset($data['parents']) && is_string($data['parents'])) {
            $data['parents'] = json_decode($data['parents'], true) ?: [];
        }

        if (isset($data['equations']) && is_string($data['equations'])) {
            $data['equations'] = json_decode($data['equations'], true) ?: [];
        }

        if (isset($data['breakdowns']) && is_string($data['breakdowns'])) {
            $data['breakdowns'] = json_decode($data['breakdowns'], true) ?: [];
        }
        
        if (isset($data['verification']) && is_string($data['verification'])) {
            $data['verification'] = json_decode($data['verification'], true);
        }

        if (isset($data['pillars']) && is_string($data['pillars'])) {
            $data['pillars'] = json_decode($data['pillars'], true) ?: [];
        }

        if (isset($data['bridges']) && is_string($data['bridges'])) {
            $data['bridges'] = json_decode($data['bridges'], true) ?: [];
        }

        $data['formulas'] = [];
        if (!empty($f_ids)) {
            foreach ($f_ids as $f_id) {
                 $formula = $this->loadFormula($f_id);
                 if ($formula) {
                     $formula['id'] = $f_id;
                     $data['formulas'][] = $formula;
                 }
            }
        }

        return $data;
    }

    /**
     * Synchronizes a single subtopic to MariaDB.
     */
    public function syncIndividualSubtopic(string $slug, array $data): void
    {
        $this->syncService->syncIndividualSubtopic($slug, $data);
    }

    /**
     * Synchronizes a single topic hub manifest to MariaDB.
     */
    public function syncIndividualTopic(string $slug, array $data): void
    {
        $this->syncService->syncIndividualTopic($slug, $data);
    }

    /**
     * Synchronizes all subtopic shards and topic hubs into the database.
     * Supports differential delta syncing based on file modification timestamps.
     */
    public function performSync(bool $force = false): void
    {
        $this->syncService->performSync($force);
    }

    /**
     * Runs pending numbered database migrations in scripts/migrations/ using schema_migrations ledger.
     */
    public function runMigrations(?string $migrationsDir = null): array
    {
        return $this->syncService->runMigrations($migrationsDir);
    }

    /**
     * Identifies and optionally prunes database subtopics that no longer exist on disk.
     * Supports dry-run auditing.
     */
    public function pruneOrphans(bool $dryRun = true): array
    {
        return $this->syncService->pruneOrphans($dryRun);
    }

    /**
     * Finds all subtopics that reference a specific formula ID.
     */
    public function getSubtopicsByFormula(string $formulaId): array
    {
        $allSubtopics = $this->fetchAllData('subtopics');
        $matched = [];
        foreach ($allSubtopics as $subtopic) {
            $fIds = [];
            if (isset($subtopic['formula_data'])) {
                // From DB: JSON string or array
                $fIds = is_string($subtopic['formula_data']) 
                    ? (json_decode($subtopic['formula_data'], true) ?: []) 
                    : (array) $subtopic['formula_data'];
            } else if (isset($subtopic['formula_ids'])) {
                // From Shard: Array
                $fIds = $subtopic['formula_ids'];
            }
            
            if (in_array($formulaId, $fIds)) {
                $matched[] = [
                    'slug' => $subtopic['slug'] ?? '',
                    'title' => $subtopic['title'] ?? 'Untitled Subtopic'
                ];
            }
        }
        return $matched;
    }

    /**
     * Alias for searchFormulaByLatex
     */
    public function findFormulaByLatex(string $latex): ?array
    {
        return $this->searchFormulaByLatex($latex);
    }

    /**
     * Loads and memoizes formulas_latex_index.json in memory for O(1) lookups.
     */
    private function getLatexIndex(): array
    {
        if ($this->latexIndexCache !== null) {
            return $this->latexIndexCache;
        }
        $indexFile = PROJECT_ROOT . '/app/config/formulas_latex_index.json';
        if (file_exists($indexFile)) {
            $decoded = json_decode((string)file_get_contents($indexFile), true);
            $this->latexIndexCache = is_array($decoded) ? $decoded : [];
        } else {
            $this->latexIndexCache = [];
        }
        return $this->latexIndexCache;
    }

    /**
     * Builds and memoizes the AST canonicalizeLatex() -> formulaId map once from the
     * compressed derivation graph (avoiding 256-shard disk reads on unregistered queries).
     */
    private function getCanonicalLatexIndex(): array
    {
        if ($this->canonicalLatexCache !== null) {
            return $this->canonicalLatexCache;
        }

        $map = [];
        $gzPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json.gz';
        $jsonPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json';
        $nodes = null;

        if (file_exists($gzPath) && function_exists('gzdecode')) {
            $rawGz = @file_get_contents($gzPath);
            $decodedGz = ($rawGz !== false) ? @gzdecode($rawGz) : false;
            if ($decodedGz !== false) {
                $graph = json_decode($decodedGz, true);
                if (is_array($graph['nodes'] ?? null)) {
                    $nodes = $graph['nodes'];
                }
            }
        }
        if ($nodes === null && file_exists($jsonPath)) {
            $graph = json_decode((string)file_get_contents($jsonPath), true);
            if (is_array($graph['nodes'] ?? null)) {
                $nodes = $graph['nodes'];
            }
        }

        if (is_array($nodes)) {
            foreach ($nodes as $fId => $node) {
                $candidateEqs = [(string)($node['equation'] ?? '')];
                if (!empty($node['notation_variants']) && is_array($node['notation_variants'])) {
                    foreach ($node['notation_variants'] as $nv) {
                        $nvTex = is_array($nv) ? (string)($nv['latex'] ?? '') : (string)$nv;
                        if ($nvTex !== '') {
                            $candidateEqs[] = $nvTex;
                        }
                    }
                }
                foreach ($candidateEqs as $eq) {
                    if ($eq === '') {
                        continue;
                    }
                    if (str_starts_with($eq, '<svg') && preg_match('/data-tex="([^"]+)"/i', $eq, $matches)) {
                        $eq = html_entity_decode($matches[1], ENT_QUOTES, 'UTF-8');
                    }
                    // Strip trailing parenthetical annotations like \quad (\text{...}) when indexing
                    $eqClean = preg_replace('/(?:\\\\quad|\\\\qquad|\s+)*\(\s*\\\\(?:text|mathrm)\{[^{}]*\}\s*\)\s*$/', '', trim($eq)) ?? trim($eq);
                    $canon = $this->canonicalizeLatex($eqClean);
                    if ($canon !== '' && !isset($map[$canon])) {
                        $map[$canon] = (string)$fId;
                    }
                    if (str_contains($eqClean, '\\sum')) {
                        $sumBareEq = preg_replace('/\\\\sum(?:_(?:\{[^{}]*\}|[a-zA-Z0-9]+))?(?:\^(?:\{[^{}]*\}|[a-zA-Z0-9\\\\]+))?/', '\\sum ', $eqClean) ?? $eqClean;
                        $canonSum = $this->canonicalizeLatex($sumBareEq);
                        if ($canonSum !== '' && !isset($map[$canonSum])) {
                            $map[$canonSum] = (string)$fId;
                        }
                    }
                    if (str_contains($eqClean, '\\int_')) {
                        $intBareEq = preg_replace('/\\\\int_(?:\{[A-Za-z\\\\]+\}|[A-Za-z])(?![\^_])/', '\\int ', $eqClean) ?? $eqClean;
                        $canonInt = $this->canonicalizeLatex($intBareEq);
                        if ($canonInt !== '' && !isset($map[$canonInt])) {
                            $map[$canonInt] = (string)$fId;
                        }
                    }
                    if ($eqClean !== trim($eq)) {
                        $normClean = $this->normalizeLatex($eqClean);
                        if ($normClean !== '' && !isset($map['norm:' . $normClean])) {
                            $map['norm:' . $normClean] = (string)$fId;
                        }
                    }
                }
            }
        } else {
            $baseDir = PROJECT_ROOT . '/app/config/content/formulas/';
            $files = array_merge(glob($baseDir . 'shard_*.json') ?: [], glob($baseDir . '*/shard_*.json') ?: []);
            foreach ($files as $file) {
                $content = json_decode((string)file_get_contents($file), true) ?: [];
                foreach ($content as $fId => $formula) {
                    $candidateEqs = [(string)($formula['equation'] ?? '')];
                    if (!empty($formula['notation_variants']) && is_array($formula['notation_variants'])) {
                        foreach ($formula['notation_variants'] as $nv) {
                            $nvTex = is_array($nv) ? (string)($nv['latex'] ?? '') : (string)$nv;
                            if ($nvTex !== '') {
                                $candidateEqs[] = $nvTex;
                            }
                        }
                    }
                    foreach ($candidateEqs as $eq) {
                        if ($eq === '') {
                            continue;
                        }
                        if (str_starts_with($eq, '<svg') && preg_match('/data-tex="([^"]+)"/i', $eq, $matches)) {
                            $eq = html_entity_decode($matches[1], ENT_QUOTES, 'UTF-8');
                        }
                        $canon = $this->canonicalizeLatex($eq);
                        if ($canon !== '' && !isset($map[$canon])) {
                            $map[$canon] = (string)$fId;
                        }
                    }
                }
            }
        }

        $this->canonicalLatexCache = $map;
        return $this->canonicalLatexCache;
    }

    /**
     * Searches for a formula entry by matching its LaTeX equation.
     */
    public function searchFormulaByLatex(string $latex): ?array
    {
        if ($this->sanitizer->isStandaloneSingleSymbol($latex)) {
            return null;
        }
        $targetLatex = $this->normalizeLatex($latex);
        if (empty($targetLatex)) {
            return null;
        }

        $loadHydrated = function (string $fId, bool $requireEquationType = false): ?array {
            $formula = $this->loadFormula($fId);
            if (!$formula) {
                return null;
            }
            if ($requireEquationType && ($formula['record_type'] ?? 'equation') !== 'equation') {
                return null;
            }
            $formula['id'] = $fId;
            return $formula;
        };

        // Pass 1: Fast pre-compiled primary index lookup (exact & underscore-flattened)
        $index = $this->getLatexIndex();
        if (!empty($index)) {
            if (isset($index[$targetLatex])) {
                $hit = $loadHydrated((string)$index[$targetLatex]);
                if ($hit !== null) {
                    return $hit;
                }
            }
            $strippedUnderscore = str_replace('_', '', $targetLatex);
            if ($strippedUnderscore !== $targetLatex && isset($index[$strippedUnderscore])) {
                $hit = $loadHydrated((string)$index[$strippedUnderscore]);
                if ($hit !== null) {
                    return $hit;
                }
            }
        }

        // Pass 2: Exact AST Canonical Signature fallback (memoized from derivation graph)
        $canonicalMap = null;
        $targetCanonical = $this->canonicalizeLatex($latex);
        if ($targetCanonical !== '' && $targetCanonical !== '=') {
            $canonicalMap = $this->getCanonicalLatexIndex();
            if (isset($canonicalMap[$targetCanonical])) {
                $hit = $loadHydrated((string)$canonicalMap[$targetCanonical]);
                if ($hit !== null) {
                    return $hit;
                }
            }
        }

        // Pass 3: Collision-guarded secondary AST normalization passes (Layer 2)
        // Handles trailing prose punctuation/annotations, symmetric RHS=LHS flips,
        // \equiv / := / compound \approx mappings, field coordinate argument stripping,
        // wavefunction bilinear norms (\psi^\dagger\psi <-> |\psi|^2), and chained equalities.
        $candidates = $this->sanitizer->buildSecondaryLatexCandidates($latex);
        foreach ($candidates as $cand) {
            $candLatex = $cand['latex'];
            $allowFlip = $cand['allow_flip'];
            $reqEq = $cand['require_equation_type'];

            $candNorm = $this->normalizeLatex($candLatex);
            $eqPos = strpos($candNorm, '=');
            $isTwoSidedEq = ($eqPos !== false && $eqPos > 0 && $eqPos < strlen($candNorm) - 1 && substr_count($candNorm, '=') === 1);

            if ($isTwoSidedEq && !empty($index)) {
                if (isset($index[$candNorm])) {
                    $hit = $loadHydrated((string)$index[$candNorm], $reqEq);
                    if ($hit !== null) {
                        return $hit;
                    }
                }
                if ($allowFlip) {
                    [$nL, $nR] = explode('=', $candNorm, 2);
                    $flipped = $nR . '=' . $nL;
                    if (isset($index[$flipped])) {
                        $hit = $loadHydrated((string)$index[$flipped], $reqEq);
                        if ($hit !== null && $this->sanitizer->isSafeFlippedMatch($candLatex, (string)($hit['equation'] ?? ''))) {
                            return $hit;
                        }
                    }
                }
            }

            $candCanon = $this->canonicalizeLatex($candLatex);
            if ($candCanon !== '' && $candCanon !== '=' && strlen($candCanon) >= 4) {
                if ($canonicalMap === null) {
                    $canonicalMap = $this->getCanonicalLatexIndex();
                }
                if (isset($canonicalMap[$candCanon])) {
                    $hit = $loadHydrated((string)$canonicalMap[$candCanon], $reqEq);
                    if ($hit !== null) {
                        return $hit;
                    }
                }
                if ($candNorm !== '' && isset($canonicalMap['norm:' . $candNorm])) {
                    $hit = $loadHydrated((string)$canonicalMap['norm:' . $candNorm], $reqEq);
                    if ($hit !== null) {
                        return $hit;
                    }
                }
            }
        }

        return null;
    }

    public function isStandaloneSingleSymbol(string $latex): bool
    {
        return $this->sanitizer->isStandaloneSingleSymbol($latex);
    }

    /**
     * Canonicalizes LaTeX mathematical strings to AST-level algebraic signatures.
     */
    public function canonicalizeLatex(string $latex): string
    {
        return $this->sanitizer->canonicalizeLatex($latex);
    }

    /**
     * Synthesizes a structured formula explanation dynamically from LaTeX AST parsing
     * when a formula is missing from pre-compiled JSON shards.
     */
    public function synthesizeFormulaExplanation(string $latex): array
    {
        return $this->sanitizer->synthesizeFormulaExplanation($latex);
    }

    /**
     * Normalizes LaTeX mathematical strings to ignore white spaces, styles, and braces.
     */
    public function normalizeLatex(string $latex): string
    {
        return $this->sanitizer->normalizeLatex($latex);
    }

    /**
     * High-Performance Search Endpoint utilizing MariaDB FULLTEXT Indexing
     * with balanced subtopic/formula quotas, 1-char symbol/constant resolution,
     * and dedicated type='formula' autocomplete mode.
     */
    public function searchContent(string $query, int $limit = 10, string $type = 'all', bool $allowRescue = true): array
    {
        $cleanQuery = trim($query);
        if ($cleanQuery === '') {
            return ['query' => '', 'total' => 0, 'results' => []];
        }

        $limit = max(1, min(50, $limit));
        $normalizedType = strtolower(trim($type));
        if (!in_array($normalizedType, ['all', 'formula', 'subtopic', 'treatise', 'lab', 'simulation', 'reference', 'constant', 'symbol'], true)) {
            $normalizedType = 'all';
        }

        $finalizeResults = function (array $items) use ($cleanQuery, $limit, $normalizedType, $allowRescue): array {
            if (
                empty($items)
                && $allowRescue
                && mb_strlen($cleanQuery, 'UTF-8') >= 3
                && strpbrk($cleanQuery, '=\\^_{}') === false
            ) {
                $rescued = $this->rescueZeroMatchSearch($cleanQuery, $limit, $normalizedType);
                if ($rescued !== null && !empty($rescued['results'])) {
                    return $rescued;
                }
            }
            return [
                'query' => $cleanQuery,
                'total' => count($items),
                'results' => array_slice($items, 0, $limit),
            ];
        };

        $unicodeSymbolMap = [
            'ħ' => '\\hbar',
            'π' => '\\pi',
            'α' => '\\alpha',
            'β' => '\\beta',
            'γ' => '\\gamma',
            'δ' => '\\delta',
            'ε' => '\\epsilon',
            'θ' => '\\theta',
            'λ' => '\\lambda',
            'μ' => '\\mu',
            'ν' => '\\nu',
            'ρ' => '\\rho',
            'σ' => '\\sigma',
            'τ' => '\\tau',
            'φ' => '\\phi',
            'ψ' => '\\psi',
            'ω' => '\\omega',
            'Ω' => '\\Omega',
            'Λ' => '\\Lambda',
        ];
        $mappedSymQuery = $unicodeSymbolMap[$cleanQuery] ?? $cleanQuery;
        $isSingleChar = mb_strlen($cleanQuery, 'UTF-8') === 1;

        $db = null;
        try {
            $db = $this->app->db();
        } catch (\Throwable $e) {
            $db = null;
        }
        $results = [];
        $seenSlugs = [];
        $seenFormulaIds = [];

        // Helper: search constants.json & notation.json
        $appendConstantAndSymbolMatches = function (int $maxItems, bool $exactOnly) use (
            &$results,
            $cleanQuery,
            $mappedSymQuery,
            $normalizedType
        ): void {
            if ($maxItems <= 0) return;
            $added = 0;
            $qLower = mb_strtolower($cleanQuery, 'UTF-8');
            $symClean = ltrim($mappedSymQuery, '\\');

            $constCandidates = [];
            if (in_array($normalizedType, ['all', 'constant', 'reference'], true)) {
                $content = $this->getPhysicsContent();
                $constants = $content['constants'] ?? [];
                // Exact symbol / key pass first (case-sensitive for c vs C, g vs G, h vs H)
                foreach ([true, false] as $caseSensitivePass) {
                    if ($caseSensitivePass === false && $exactOnly && !empty($constCandidates)) break;
                    foreach ($constants as $cKey => $cVal) {
                        if (!is_array($cVal)) continue;
                        $sym = (string)($cVal['symbol'] ?? '');
                        $symBare = ltrim($sym, '\\');
                        $name = (string)($cVal['name'] ?? $cKey);

                        if ($exactOnly) {
                            $matched = $caseSensitivePass
                                ? ($cKey === $cleanQuery || $sym === $mappedSymQuery || $symBare === $symClean)
                                : (mb_strtolower((string)$cKey, 'UTF-8') === $qLower || mb_strtolower($symBare, 'UTF-8') === mb_strtolower($symClean, 'UTF-8'));
                        } else {
                            if (!$caseSensitivePass) continue;
                            $matched = mb_stripos($name, $cleanQuery, 0, 'UTF-8') !== false
                                || mb_stripos((string)$cKey, $cleanQuery, 0, 'UTF-8') !== false
                                || mb_stripos($sym, $mappedSymQuery, 0, 'UTF-8') !== false;
                        }

                        if ($matched && !isset($constCandidates[(string)$cKey])) {
                            $url = '/physics/constants#' . rawurlencode((string)$cKey);
                            $valStr = trim(($cVal['value'] ?? '') . ' ' . ($cVal['unit'] ?? ''));
                            $desc = trim((string)($cVal['description'] ?? ''));
                            $isExactConst = ($cKey === $cleanQuery || $sym === $mappedSymQuery || $symBare === $symClean
                                || mb_strtolower((string)$cKey, 'UTF-8') === $qLower
                                || mb_strtolower($symBare, 'UTF-8') === mb_strtolower($symClean, 'UTF-8'));
                            $constCandidates[(string)$cKey] = [
                                'type' => 'constant',
                                'slug' => (string)$cKey,
                                'title' => $name,
                                'symbol' => $sym,
                                'value' => $valStr,
                                'match_tier' => $this->computeSearchMatchTier($cleanQuery, $name, (string)$cKey, [
                                    'exact_symbol' => $isExactConst,
                                ]),
                                'snippet' => $this->buildSafeSearchSnippet($desc, $cleanQuery),
                                'url' => $url,
                            ];
                        }
                    }
                }
                $constList = array_values($constCandidates);
                usort($constList, static fn(array $a, array $b): int => ($a['match_tier'] <=> $b['match_tier']));
                foreach ($constList as $cHit) {
                    if ($added >= $maxItems) break;
                    foreach ($results as $existing) {
                        if (($existing['type'] ?? '') === 'constant' && ($existing['slug'] ?? '') === $cHit['slug']) {
                            continue 2;
                        }
                    }
                    $results[] = $cHit;
                    $added++;
                }
            }

            if ($added < $maxItems && in_array($normalizedType, ['all', 'symbol', 'reference'], true)) {
                $notation = $this->getNotation();
                foreach ([true, false] as $caseSensitivePass) {
                    if ($caseSensitivePass === false && $exactOnly && $added > 0) break;
                    foreach ($notation as $nKey => $nVal) {
                        if ($added >= $maxItems) break 2;
                        if (!is_array($nVal)) continue;
                        $desc = trim((string)($nVal['description'] ?? ''));
                        if (str_starts_with($desc, 'Aggregated reference variable')) continue;
                        $sym = (string)($nVal['symbol'] ?? '');
                        $symBare = ltrim($sym, '\\');
                        $name = (string)($nVal['name'] ?? $nKey);

                        if ($exactOnly) {
                            $matched = $caseSensitivePass
                                ? ($nKey === $cleanQuery || $sym === $mappedSymQuery || $symBare === $symClean)
                                : (mb_strtolower((string)$nKey, 'UTF-8') === $qLower || mb_strtolower($symBare, 'UTF-8') === mb_strtolower($symClean, 'UTF-8'));
                        } else {
                            if (!$caseSensitivePass) continue;
                            $matched = mb_stripos($name, $cleanQuery, 0, 'UTF-8') !== false
                                || mb_stripos((string)$nKey, $cleanQuery, 0, 'UTF-8') !== false
                                || mb_stripos($sym, $mappedSymQuery, 0, 'UTF-8') !== false;
                        }

                        if ($matched) {
                            foreach ($results as $existing) {
                                if (($existing['type'] ?? '') === 'symbol' && ($existing['slug'] ?? '') === (string)$nKey) {
                                    continue 2;
                                }
                            }
                            $unit = trim((string)($nVal['unit'] ?? ''));
                            $isExactSym = ($nKey === $cleanQuery || $sym === $mappedSymQuery || $symBare === $symClean
                                || mb_strtolower((string)$nKey, 'UTF-8') === $qLower
                                || mb_strtolower($symBare, 'UTF-8') === mb_strtolower($symClean, 'UTF-8'));
                            $results[] = [
                                'type' => 'symbol',
                                'slug' => (string)$nKey,
                                'title' => $name,
                                'symbol' => $sym,
                                'value' => $unit,
                                'match_tier' => $this->computeSearchMatchTier($cleanQuery, $name, (string)$nKey, [
                                    'exact_symbol' => $isExactSym,
                                ]),
                                'snippet' => $this->buildSafeSearchSnippet($desc, $cleanQuery),
                                'url' => '/physics/symbols#' . rawurlencode((string)$nKey),
                            ];
                            $added++;
                        }
                    }
                }
            }
        };

        // Helper: fold common physics diacritics so ASCII queries ("Schrodinger", "Karman", "Poincare") match Simulations & Workbenches
        $foldAscii = static function (string $text): string {
            return strtr(mb_strtolower($text, 'UTF-8'), [
                'á' => 'a', 'à' => 'a', 'ä' => 'a', 'â' => 'a',
                'é' => 'e', 'è' => 'e', 'ë' => 'e', 'ê' => 'e',
                'í' => 'i', 'ì' => 'i', 'ï' => 'i', 'î' => 'i',
                'ó' => 'o', 'ò' => 'o', 'ö' => 'o', 'ô' => 'o',
                'ú' => 'u', 'ù' => 'u', 'ü' => 'u', 'û' => 'u',
                '’' => "'", '‘' => "'", '–' => '-', '—' => '-',
            ]);
        };

        // Helper: search interactive Simulations (17) & Analytical Lab Workbenches (8)
        $appendLabAndSimMatches = function (int $maxItems) use (&$results, $cleanQuery, $foldAscii): void {
            if ($maxItems <= 0) return;
            $qFold = trim($foldAscii($cleanQuery));
            if ($qFold === '') return;
            $qTokens = array_values(array_filter(preg_split('/[\s\-]+/', $qFold) ?: [], static fn(string $w): bool => $w !== ''));
            $matchesAllTokens = static function (string $hay) use ($qFold, $qTokens): bool {
                if (str_contains($hay, $qFold)) return true;
                if (count($qTokens) <= 1) return false;
                foreach ($qTokens as $tok) {
                    if (!str_contains($hay, $tok)) return false;
                }
                return true;
            };

            $candidates = [];

            // 1. Flagship Analytical Workbenches
            $workbenches = [
                [
                    'type' => 'workbench',
                    'slug' => 'legendre-transformer',
                    'title' => 'The Analytical Mechanics Workbench',
                    'badge' => 'SymPy CAS · Legendre Duality',
                    'equation' => 'H(q, p) = \\sum_i p_i \\dot{q}_i - L(q, \\dot{q})',
                    'keywords' => 'legendre transformer lagrangian hamiltonian hessian canonical momentum sympy analytical mechanics workbench',
                    'description' => 'Symbolic velocity inversion, Hessian non-singularity prover, and Lagrangian-to-Hamiltonian Legendre transformations across 10 presets.',
                    'url' => '/physics/legendre-transformer',
                ],
                [
                    'type' => 'workbench',
                    'slug' => 'noethers-vault',
                    'title' => "The Symmetry Playground (Noether's Vault)",
                    'badge' => 'Lie Groups · Noether Currents',
                    'equation' => '\\partial_\\mu J^\\mu = 0',
                    'keywords' => 'noether theorem symmetry playground vault lie group conservation current gauge translation rotation lorentz invariance',
                    'description' => 'Map continuous Lie group symmetries directly to conserved Noether currents across classical, relativistic, and gauge field theories.',
                    'url' => '/physics/noethers-vault',
                ],
                [
                    'type' => 'workbench',
                    'slug' => 'correspondence-workspace',
                    'title' => 'The Quantum-to-Classical Bridge',
                    'badge' => 'Ehrenfest · Wigner Phase Flow',
                    'equation' => '\\frac{d\\langle p \\rangle}{dt} = -\\langle \\nabla V \\rangle',
                    'keywords' => 'quantum classical correspondence workspace ehrenfest theorem wigner quasi-probability semiclassical wave packet hbar',
                    'description' => 'Cross the semiclassical boundary via Ehrenfest dynamics, contrasting classical trajectories with dispersive wave packets and Wigner distributions.',
                    'url' => '/physics/correspondence-workspace',
                ],
                [
                    'type' => 'workbench',
                    'slug' => 'notation-toggle',
                    'title' => 'The Rosetta Stone of Physics',
                    'badge' => 'Vectors · Tensors · Differential Forms',
                    'equation' => 'dF = 0, \\quad d\\star F = \\mu_0 J',
                    'keywords' => 'rosetta stone notation toggle gibbs vector covariant tensor cartan exterior differential forms maxwell einstein dirac schrodinger',
                    'description' => 'Translate Maxwell, Einstein, Schrödinger, and Dirac equations across 3D vector calculus, 4D spacetime tensors, and Cartan exterior forms.',
                    'url' => '/physics/notation-toggle',
                ],
                [
                    'type' => 'workbench',
                    'slug' => 'anthropic-tuner',
                    'title' => 'The Multiverse Creator (Anthropic Tuner)',
                    'badge' => 'Fundamental Constants · Stability',
                    'equation' => '\\alpha = \\frac{e^2}{4\\pi\\varepsilon_0 \\hbar c}',
                    'keywords' => 'multiverse creator anthropic constant tuner fine structure gravitational planck bohr radius stellar nucleosynthesis',
                    'description' => 'Perturb fundamental physical constants (G, c, ħ, α) to test atomic stability, triple-alpha resonance windows, and stellar lifetimes.',
                    'url' => '/physics/anthropic-tuner',
                ],
                [
                    'type' => 'workbench',
                    'slug' => 'equation-explainer',
                    'title' => 'The Equation Explainer',
                    'badge' => 'LaTeX AST · Dimensional Prover',
                    'equation' => '',
                    'keywords' => 'equation explainer formula dissect latex ast dimensional homogeneity cas proof derivation steps',
                    'description' => 'Deconstruct any canonical formula or raw LaTeX equation into variable semantics, SI dimensional balance, limits, and multi-step proofs.',
                    'url' => '/physics/equation-explainer',
                ],
                [
                    'type' => 'workbench',
                    'slug' => 'universe-graph',
                    'title' => 'Physics Universe Graph',
                    'badge' => 'Derivation DAG · Shortest Path',
                    'equation' => '',
                    'keywords' => 'universe graph lineage dag derivation tree dijkstra shortest path formula network manifold',
                    'description' => 'Explore the complete loop-free mathematical derivation Directed Acyclic Graph across all canonical identities.',
                    'url' => '/physics/universe-graph',
                ],
                [
                    'type' => 'workbench',
                    'slug' => 'lab-tools',
                    'title' => 'The Unified Physics Laboratory',
                    'badge' => '6 Systems · 5 Formalism Prisms',
                    'equation' => '',
                    'keywords' => 'unified physics laboratory cockpit cosmic arena crucible sympy cas prisms',
                    'description' => 'Interactive multi-prism physics cockpit coupling real-time symplectic & quantum solvers with live SymPy Computer Algebra proofs.',
                    'url' => '/physics/lab-tools',
                ],
            ];

            foreach ($workbenches as $wb) {
                $titleFold = $foldAscii($wb['title']);
                $hayFold = $titleFold . ' ' . $foldAscii($wb['keywords'] . ' ' . $wb['description'] . ' ' . $wb['badge']);
                if ($matchesAllTokens($hayFold)) {
                    $tier = $this->computeSearchMatchTier($cleanQuery, $wb['title'], $wb['slug']);
                    $score = (4 - $tier) * 100 + (str_starts_with($titleFold, $qFold) ? 20 : (str_contains($titleFold, $qFold) ? 10 : 0));
                    $candidates[] = [
                        '_score' => $score,
                        'type' => 'workbench',
                        'slug' => $wb['slug'],
                        'title' => $wb['title'],
                        'badge' => $wb['badge'],
                        'equation' => $wb['equation'],
                        'match_tier' => $tier,
                        'snippet' => $this->buildSafeSearchSnippet($wb['description'], $cleanQuery),
                        'url' => $wb['url'],
                    ];
                }
            }

            // 2. Interactive Numerical Simulations (17)
            $simsPath = PROJECT_ROOT . '/app/config/simulations.json';
            $simsConfig = file_exists($simsPath) ? (json_decode((string)file_get_contents($simsPath), true) ?: []) : [];
            foreach ($simsConfig as $sSlug => $sim) {
                if (!is_array($sim)) continue;
                $sTitle = (string)($sim['title'] ?? $sSlug);
                $sDesc = (string)($sim['description'] ?? '');
                $sEngine = (string)($sim['engine'] ?? 'Numerical Simulation');
                $sCat = (string)($sim['category_name'] ?? '');
                $sTags = implode(' ', is_array($sim['tags'] ?? null) ? $sim['tags'] : []);
                $sEqs = is_array($sim['equations'] ?? null) ? $sim['equations'] : [];
                $primaryEq = !empty($sEqs) ? (string)$sEqs[0] : '';

                $titleFold = $foldAscii($sTitle);
                $slugFold = $foldAscii((string)$sSlug);
                $hayFold = $titleFold . ' ' . $slugFold . ' ' . $foldAscii($sTags . ' ' . $sEngine . ' ' . $sCat . ' ' . $sDesc);
                if ($matchesAllTokens($hayFold)) {
                    $tier = $this->computeSearchMatchTier($cleanQuery, $sTitle, (string)$sSlug);
                    $score = (4 - $tier) * 100 + (($slugFold === $qFold || $titleFold === $qFold) ? 30 : (str_starts_with($titleFold, $qFold) ? 20 : 0));
                    $candidates[] = [
                        '_score' => $score,
                        'type' => 'simulation',
                        'slug' => (string)$sSlug,
                        'title' => $sTitle,
                        'badge' => $sEngine,
                        'domain' => $sCat,
                        'equation' => $primaryEq,
                        'match_tier' => $tier,
                        'snippet' => $this->buildSafeSearchSnippet($sDesc, $cleanQuery),
                        'url' => '/physics/simulations/' . rawurlencode((string)$sSlug),
                    ];
                }
            }

            if (empty($candidates)) return;

            usort($candidates, static fn(array $a, array $b): int => ($b['_score'] <=> $a['_score']) ?: strcmp($a['title'], $b['title']));
            foreach (array_slice($candidates, 0, $maxItems) as $hit) {
                unset($hit['_score']);
                $results[] = $hit;
            }
        };

        // Single-character queries resolve exact fundamental constants and physical symbols cleanly
        if ($isSingleChar) {
            if (!in_array($normalizedType, ['formula', 'subtopic', 'treatise', 'lab', 'simulation'], true)) {
                $appendConstantAndSymbolMatches($limit, true);
            }
            return [
                'query' => $cleanQuery,
                'total' => count($results),
                'results' => array_slice($results, 0, $limit),
            ];
        }

        // Helper: search Formulas (MariaDB primary + reverse LaTeX + alias/shard fallback)
        $appendFormulaMatches = function (int $formulaLimit) use (
            &$results,
            &$seenFormulaIds,
            $db,
            $cleanQuery
        ): void {
            if ($formulaLimit <= 0) return;

            $candidatePool = [];

            // 1. Direct LaTeX structural lookup when query contains equation/TeX syntax
            if (strpbrk($cleanQuery, '=\\^_{}') !== false) {
                try {
                    $latexMatch = $this->searchFormulaByLatex($cleanQuery);
                    if (!empty($latexMatch['id']) && !isset($seenFormulaIds[$latexMatch['id']])) {
                        $eqRaw = (string)($latexMatch['latex_source'] ?? $latexMatch['equation'] ?? '');
                        $candidatePool[] = [
                            'id' => (string)$latexMatch['id'],
                            'title' => $latexMatch['title'] ?? $latexMatch['id'],
                            'equation' => $this->extractCleanSearchLatex($eqRaw),
                            'conceptual_definition' => (string)($latexMatch['conceptual_definition'] ?? $latexMatch['description'] ?? ''),
                            'lineage_confidence' => $latexMatch['lineage_confidence'] ?? null,
                            'derivation_steps' => $latexMatch['derivation_steps'] ?? null,
                            'cas_validation' => $latexMatch['cas_validation'] ?? null,
                            'subcomponents' => $latexMatch['subcomponents'] ?? null,
                            'record_type' => $latexMatch['record_type'] ?? 'equation',
                            '_direct_latex_match' => true,
                        ];
                    }
                } catch (\Throwable $e) {
                    // Non-fatal
                }
            }

            $remainingFormulas = $formulaLimit - count($seenFormulaIds);
            if ($remainingFormulas <= 0) return;

            // Over-fetch candidates so duplicate-title/duplicate-LaTeX clones never starve distinct canonical results
            $candidateFetchLimit = min(80, max($remainingFormulas * 6, 36));
            $likeParam = '%' . $cleanQuery . '%';
            $prefixParam = $cleanQuery . '%';
            $apostropheStripped = str_replace(["'", "’", "‘", "`"], '', $cleanQuery);
            $useApostropheClause = (strpbrk($cleanQuery, "'’‘` ") !== false && $apostropheStripped !== '');
            $apostropheLikeParam = '%' . $apostropheStripped . '%';

            $whereSql = $useApostropheClause
                ? "title LIKE ? OR REPLACE(REPLACE(title, '''', ''), '’', '') LIKE ? OR id LIKE ? OR equation LIKE ? OR conceptual_definition LIKE ?"
                : "title LIKE ? OR id LIKE ? OR equation LIKE ? OR conceptual_definition LIKE ?";

            $whereParams = $useApostropheClause
                ? [$likeParam, $apostropheLikeParam, $likeParam, $likeParam, $likeParam]
                : [$likeParam, $likeParam, $likeParam, $likeParam];

            $orderParams = [
                $cleanQuery,
                $cleanQuery,
                $prefixParam,
                $likeParam,
                $prefixParam,
                $likeParam,
            ];
            $allSqlParams = array_merge($whereParams, $orderParams);

            $fetchedRows = [];
            $dbSucceeded = false;
            try {
                $fetchedRows = $db->runQuery(
                    "SELECT id, title, equation, conceptual_definition,
                            lineage_confidence, derivation_steps, cas_validation, subcomponents, record_type
                     FROM formulas
                     WHERE {$whereSql}
                     ORDER BY
                        CASE
                            WHEN id = ? THEN 0
                            WHEN title = ? THEN 1
                            WHEN title LIKE ? THEN 2
                            WHEN title LIKE ? THEN 3
                            WHEN id LIKE ? THEN 4
                            WHEN equation LIKE ? THEN 5
                            ELSE 6
                        END ASC,
                        CASE WHEN derivation_steps IS NOT NULL AND derivation_steps NOT IN ('', '[]', 'null') THEN 0 ELSE 1 END ASC,
                        CASE WHEN id NOT LIKE '%-________' AND id NOT LIKE '%-identity-%' THEN 0 ELSE 1 END ASC,
                        CASE WHEN lineage_confidence = 'cas_verified' THEN 0 ELSE 1 END ASC,
                        CHAR_LENGTH(title) ASC
                     LIMIT {$candidateFetchLimit}",
                    $allSqlParams
                )->fetchAll();
                $dbSucceeded = true;
            } catch (\Throwable $enrichedErr) {
                // Graceful fallback for older/unmigrated schemas missing enriched JSON columns
                try {
                    $fetchedRows = $db->runQuery(
                        "SELECT id, title, equation, conceptual_definition
                         FROM formulas
                         WHERE {$whereSql}
                         ORDER BY
                            CASE
                                WHEN id = ? THEN 0
                                WHEN title = ? THEN 1
                                WHEN title LIKE ? THEN 2
                                WHEN title LIKE ? THEN 3
                                WHEN id LIKE ? THEN 4
                                WHEN equation LIKE ? THEN 5
                                ELSE 6
                            END ASC,
                            CASE WHEN id NOT LIKE '%-________' THEN 0 ELSE 1 END ASC,
                            CHAR_LENGTH(title) ASC
                         LIMIT {$candidateFetchLimit}",
                        $allSqlParams
                    )->fetchAll();
                    $dbSucceeded = true;
                } catch (\Throwable $legacyErr) {
                    $dbSucceeded = false;
                }
            }

            if (!$dbSucceeded) {
                // Offline shard fallback via derivation graph metadata when MariaDB is unavailable
                $graphNodes = null;
                $gzGraphPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json.gz';
                $graphPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json';
                if (file_exists($gzGraphPath) && function_exists('gzdecode')) {
                    $rawGz = @file_get_contents($gzGraphPath);
                    $decGz = ($rawGz !== false) ? @gzdecode($rawGz) : false;
                    if ($decGz !== false) {
                        $graph = json_decode($decGz, true) ?: [];
                        $graphNodes = $graph['nodes'] ?? null;
                    }
                }
                if (!is_array($graphNodes) && file_exists($graphPath)) {
                    $graph = json_decode((string)file_get_contents($graphPath), true) ?: [];
                    $graphNodes = $graph['nodes'] ?? [];
                }

                $qNormKey = $this->normalizeFormulaTitleKey($cleanQuery);
                $matchedNodes = [];
                foreach (($graphNodes ?: []) as $gid => $gnode) {
                    $gTitle = (string)($gnode['title'] ?? '');
                    $gEq = (string)($gnode['equation'] ?? '');
                    $gSum = (string)($gnode['summary'] ?? '');
                    if (
                        stripos($gTitle, $cleanQuery) !== false
                        || stripos((string)$gid, $cleanQuery) !== false
                        || stripos($gEq, $cleanQuery) !== false
                        || stripos($gSum, $cleanQuery) !== false
                        || ($qNormKey !== '' && str_contains($this->normalizeFormulaTitleKey($gTitle), $qNormKey))
                    ) {
                        $matchedNodes[] = [
                            'id' => (string)$gid,
                            'title' => $gTitle !== '' ? $gTitle : (string)$gid,
                            'equation' => $gEq,
                            'conceptual_definition' => $gSum,
                            'lineage_confidence' => $gnode['lineage_confidence'] ?? null,
                            'cas_verified' => !empty($gnode['cas_verified']),
                            'record_type' => $gnode['record_type'] ?? 'equation',
                        ];
                    }
                }

                // Pre-rank matched graph nodes and enrich top candidates with derivation_steps from local hex shards
                if (!empty($matchedNodes)) {
                    usort($matchedNodes, fn(array $a, array $b): int => $this->compareFormulaSearchCandidates($b, $a, $cleanQuery));
                    $topOffline = array_slice($matchedNodes, 0, $candidateFetchLimit);
                    $offlineShardCache = [];
                    foreach ($topOffline as &$candNode) {
                        $cid = $candNode['id'];
                        $hex = substr(md5($cid), 0, 2);
                        if (!array_key_exists($hex, $offlineShardCache)) {
                            $sPath = PROJECT_ROOT . "/app/config/content/formulas/{$hex}/shard_{$hex}.json";
                            $offlineShardCache[$hex] = file_exists($sPath)
                                ? (json_decode((string)file_get_contents($sPath), true) ?: [])
                                : [];
                        }
                        if (isset($offlineShardCache[$hex][$cid])) {
                            $sRec = $offlineShardCache[$hex][$cid];
                            $candNode['derivation_steps'] = $sRec['derivation_steps'] ?? null;
                            $candNode['subcomponents'] = $sRec['subcomponents'] ?? null;
                            if ($candNode['conceptual_definition'] === '' && !empty($sRec['conceptual_definition'])) {
                                $candNode['conceptual_definition'] = (string)$sRec['conceptual_definition'];
                            }
                        }
                    }
                    unset($candNode);
                    $fetchedRows = $topOffline;
                }
            }

            foreach ($fetchedRows as $f) {
                $rowArr = is_object($f) ? (method_exists($f, 'getData') ? $f->getData() : (array)$f) : (array)$f;
                $candidatePool[] = $rowArr;
            }

            $rankedCanonical = $this->rankAndDeduplicateFormulaCandidates(
                $candidatePool,
                $cleanQuery,
                $formulaLimit,
                $seenFormulaIds
            );

            foreach ($rankedCanonical as $f) {
                $fid = (string)$f['id'];
                $fTitle = (string)($f['title'] ?? $fid);
                $seenFormulaIds[$fid] = true;
                $results[] = [
                    'type' => 'formula',
                    'id' => $fid,
                    'slug' => $fid,
                    'title' => $fTitle,
                    'equation' => $f['equation'] ?? '',
                    'match_tier' => $this->computeSearchMatchTier($cleanQuery, $fTitle, $fid, [
                        'direct_latex' => !empty($f['_direct_latex_match']),
                    ]),
                    'snippet' => $this->buildSafeSearchSnippet((string)($f['conceptual_definition'] ?? ''), $cleanQuery),
                    'url' => '/physics/equation-explainer?id=' . rawurlencode($fid),
                ];
            }

            // Alias slug fallback when explicit slug/alias query returned 0 DB hits
            if (empty($seenFormulaIds)) {
                $slugCandidate = strtolower((string)preg_replace('/[^a-zA-Z0-9-]+/', '-', $cleanQuery));
                $resolvedAlias = $this->resolveFormulaId($slugCandidate);
                if ($resolvedAlias !== '' && $resolvedAlias !== $slugCandidate) {
                    $aliasFormula = $this->loadFormula($resolvedAlias);
                    if ($aliasFormula && !empty($aliasFormula['id'])) {
                        $fid = (string)$aliasFormula['id'];
                        $aliasTitle = (string)($aliasFormula['title'] ?? $fid);
                        $seenFormulaIds[$fid] = true;
                        $eqRaw = (string)($aliasFormula['latex_source'] ?? $aliasFormula['equation'] ?? '');
                        $results[] = [
                            'type' => 'formula',
                            'id' => $fid,
                            'slug' => $fid,
                            'title' => $aliasTitle,
                            'equation' => $this->extractCleanSearchLatex($eqRaw),
                            'match_tier' => 0,
                            'snippet' => $this->buildSafeSearchSnippet((string)($aliasFormula['conceptual_definition'] ?? $aliasFormula['description'] ?? ''), $cleanQuery),
                            'url' => '/physics/equation-explainer?id=' . rawurlencode($fid),
                        ];
                    }
                }
            }
        };

        // Dedicated formula autocomplete mode (Universe Graph, Lineage Graph, Equation Explainer)
        if ($normalizedType === 'formula') {
            $appendFormulaMatches($limit);
            return $finalizeResults($results);
        }

        if (in_array($normalizedType, ['constant', 'symbol', 'reference'], true)) {
            $appendConstantAndSymbolMatches($limit, false);
            return $finalizeResults($results);
        }

        if ($normalizedType === 'lab' || $normalizedType === 'simulation') {
            $appendLabAndSimMatches($limit);
            if ($normalizedType === 'simulation') {
                $results = array_values(array_filter($results, static fn(array $r): bool => ($r['type'] ?? '') === 'simulation'));
            }
            return $finalizeResults($results);
        }

        // For global 'all' palette searches, allocate non-starving quotas across all 4 entity classes
        if ($normalizedType === 'all') {
            $labQuota = $limit >= 10 ? min(3, (int)floor($limit * 0.2)) : 1;
            $refQuota = $limit >= 10 ? 2 : 0;
            $appendLabAndSimMatches($labQuota);
            if ($refQuota > 0) {
                $appendConstantAndSymbolMatches($refQuota, false);
            }
        }

        // Balanced quota for global 'all' / 'treatise' search so subtopics never starve formulas
        $subtopicQuota = ($normalizedType === 'subtopic')
            ? $limit
            : ($normalizedType === 'treatise'
                ? max(1, $limit - 2)
                : max(1, (int)floor($limit * 0.35)));

        // 1. Search Subtopics (Primary Encyclopedia Articles) via Title-First MariaDB FULLTEXT / LIKE
        $subQueryNorm = $this->normalizeFormulaTitleKey($cleanQuery);
        $subQueryCore = preg_replace('/^(?:the|an?)\s+/i', '', $subQueryNorm) ?? $subQueryNorm;
        $subSlugQuery = str_replace(' ', '-', $subQueryCore);
        $subCandidateCap = min(36, max($subtopicQuota * 4, 16));
        try {
            $likeParam = '%' . $cleanQuery . '%';
            $prefixParam = $cleanQuery . '%';
            $rows = $db->runQuery(
                "SELECT slug, title, content,
                        MATCH(title, content) AGAINST(? IN NATURAL LANGUAGE MODE) AS score
                 FROM subtopics
                 WHERE slug = ? OR title LIKE ? OR MATCH(title, content) AGAINST(? IN NATURAL LANGUAGE MODE)
                 ORDER BY
                    CASE
                        WHEN slug = ? OR LOWER(title) = LOWER(?) OR LOWER(title) = LOWER(CONCAT('the ', ?)) THEN 0
                        WHEN LOWER(title) LIKE LOWER(?) OR LOWER(title) LIKE LOWER(CONCAT('the ', ?)) THEN 1
                        WHEN LOWER(title) LIKE LOWER(?) THEN 2
                        ELSE 3
                    END ASC,
                    score DESC
                 LIMIT {$subCandidateCap}",
                [
                    $cleanQuery,
                    $subSlugQuery, $likeParam, $cleanQuery,
                    $subSlugQuery, $cleanQuery, $cleanQuery,
                    $prefixParam, $prefixParam,
                    $likeParam,
                ]
            )->fetchAll();

            if (empty($rows)) {
                $rows = $db->runQuery(
                    "SELECT slug, title, content, 1.0 AS score
                     FROM subtopics
                     WHERE title LIKE ? OR content LIKE ?
                     LIMIT {$subCandidateCap}",
                    [$likeParam, $likeParam]
                )->fetchAll();
            }

            $scoredSubtopics = [];
            foreach ($rows as $row) {
                $rowArr = is_object($row) ? (method_exists($row, 'getData') ? $row->getData() : (array)$row) : (array)$row;
                $slug = (string)($rowArr['slug'] ?? '');
                if ($slug === '' || isset($seenSlugs[$slug])) continue;
                $seenSlugs[$slug] = true;
                $stTitle = (string)($rowArr['title'] ?? $slug);
                $scoredSubtopics[] = [
                    '_tier' => $this->computeSearchMatchTier($cleanQuery, $stTitle, $slug),
                    '_score' => (float)($rowArr['score'] ?? 0.0),
                    'slug' => $slug,
                    'title' => $stTitle,
                    'content' => (string)($rowArr['content'] ?? ''),
                ];
            }

            usort($scoredSubtopics, static fn(array $a, array $b): int => ($a['_tier'] <=> $b['_tier']) ?: ($b['_score'] <=> $a['_score']));

            foreach (array_slice($scoredSubtopics, 0, $subtopicQuota) as $stHit) {
                $results[] = [
                    'type' => 'subtopic',
                    'slug' => $stHit['slug'],
                    'title' => $stHit['title'],
                    'match_tier' => $stHit['_tier'],
                    'snippet' => $this->buildSafeSearchSnippet($stHit['content'], $cleanQuery),
                    'url' => '/physics/subtopic/' . $stHit['slug']
                ];
            }
        } catch (\Throwable $e) {
            // Fallback for in-memory file-system mode
            $this->loadAllShards();
            $content = $this->getPhysicsContent();
            $allSubtopics = $content['subtopics'] ?? [];
            $fallbackCandidates = [];
            foreach ($allSubtopics as $slug => $st) {
                if (isset($seenSlugs[$slug])) continue;
                $stTitle = (string)($st['title'] ?? $slug);
                $stContent = (string)($st['content'] ?? '');
                if (
                    stripos($stTitle, $cleanQuery) !== false
                    || stripos((string)$slug, $subSlugQuery !== '' ? $subSlugQuery : $cleanQuery) !== false
                    || stripos($stContent, $cleanQuery) !== false
                ) {
                    $seenSlugs[$slug] = true;
                    $fallbackCandidates[] = [
                        '_tier' => $this->computeSearchMatchTier($cleanQuery, $stTitle, (string)$slug),
                        'slug' => (string)$slug,
                        'title' => $stTitle,
                        'content' => $stContent,
                    ];
                }
            }
            usort($fallbackCandidates, static fn(array $a, array $b): int => ($a['_tier'] <=> $b['_tier']) ?: strcmp($a['title'], $b['title']));
            foreach (array_slice($fallbackCandidates, 0, $subtopicQuota) as $stHit) {
                $results[] = [
                    'type' => 'subtopic',
                    'slug' => $stHit['slug'],
                    'title' => $stHit['title'],
                    'match_tier' => $stHit['_tier'],
                    'snippet' => $this->buildSafeSearchSnippet($stHit['content'], $cleanQuery),
                    'url' => '/physics/subtopic/' . $stHit['slug']
                ];
            }
        }

        if ($normalizedType === 'subtopic') {
            return $finalizeResults($results);
        }

        // 2. Search Topics / Subject Hubs (capped so formulas still receive room)
        $topicCap = ($normalizedType === 'treatise')
            ? min(4, max(1, $limit - count($results)))
            : min(2, max(0, $limit - count($results) - 2));
        if ($topicCap > 0) {
            $matchedTopics = false;
            try {
                if ($db !== null) {
                    $topicRows = $db->runQuery(
                        "SELECT slug, title, description 
                         FROM topics 
                         WHERE title LIKE ? OR description LIKE ?
                         LIMIT {$topicCap}",
                        ['%' . $cleanQuery . '%', '%' . $cleanQuery . '%']
                    )->fetchAll();

                    foreach ($topicRows as $tr) {
                        $tSlug = (string)($tr['slug'] ?? '');
                        $tTitle = (string)($tr['title'] ?? $tSlug);
                        $results[] = [
                            'type' => 'topic',
                            'slug' => $tSlug,
                            'title' => $tTitle,
                            'match_tier' => $this->computeSearchMatchTier($cleanQuery, $tTitle, $tSlug),
                            'snippet' => $this->buildSafeSearchSnippet((string)($tr['description'] ?? ''), $cleanQuery),
                            'url' => '/physics/topic/' . $tSlug
                        ];
                        $matchedTopics = true;
                    }
                }
            } catch (\Throwable $e) {
                // fall back to categories.json below
            }

            if (!$matchedTopics) {
                $catsPath = PROJECT_ROOT . '/app/config/content/categories.json';
                $cats = file_exists($catsPath) ? (json_decode((string)file_get_contents($catsPath), true) ?: []) : [];
                $topicCandidates = [];
                foreach ($cats as $tSlug => $tMeta) {
                    if (!is_array($tMeta)) continue;
                    $tTitle = (string)($tMeta['title'] ?? $tSlug);
                    $tDesc = (string)($tMeta['description'] ?? '');
                    if (stripos($tTitle, $cleanQuery) !== false || stripos($tDesc, $cleanQuery) !== false || stripos((string)$tSlug, $cleanQuery) !== false) {
                        $topicCandidates[] = [
                            'type' => 'topic',
                            'slug' => (string)$tSlug,
                            'title' => $tTitle,
                            'match_tier' => $this->computeSearchMatchTier($cleanQuery, $tTitle, (string)$tSlug),
                            'snippet' => $this->buildSafeSearchSnippet($tDesc, $cleanQuery),
                            'url' => '/physics/topic/' . rawurlencode((string)$tSlug),
                        ];
                    }
                }
                usort($topicCandidates, static fn(array $a, array $b): int => ($a['match_tier'] <=> $b['match_tier']) ?: strcmp($a['title'], $b['title']));
                foreach (array_slice($topicCandidates, 0, $topicCap) as $tc) {
                    $results[] = $tc;
                }
            }
        }

        if ($normalizedType === 'treatise') {
            return $finalizeResults($results);
        }

        // 3. Search Formulas with guaranteed remaining slots
        if (count($results) < $limit) {
            $formulaSlots = max(1, $limit - count($results));
            $appendFormulaMatches($formulaSlots);
        }

        // 4. Append Fundamental Constants & Notation Symbols if room remains
        if (count($results) < $limit) {
            $appendConstantAndSymbolMatches($limit - count($results), false);
        }

        return $finalizeResults($results);
    }

    /**
     * Deterministic $0.00 local zero-match rescue engine (works identically offline, in local dev,
     * and on production https://physicslab.ca without external embedding API calls):
     *   Stage 1 — Edit-distance spelling/typo correction against the cached canonical dictionary.
     *   Stage 2 — Stopword-stripped, singular-stemmed multi-token conceptual overlap across treatises,
     *             simulations/workbenches, and clean canonical formulas.
     */
    private function rescueZeroMatchSearch(string $cleanQuery, int $limit, string $normalizedType): ?array
    {
        $qNorm = $this->normalizeFormulaTitleKey($cleanQuery);
        if (strlen($qNorm) < 3) {
            return null;
        }

        $scopeMap = [
            'treatise' => 't',
            'subtopic' => 't',
            'formula' => 'f',
            'lab' => 'l',
            'simulation' => 'l',
            'reference' => 'r',
            'constant' => 'r',
            'symbol' => 'r',
        ];
        $wantedScope = $scopeMap[$normalizedType] ?? null;

        $dict = $this->getSearchPrefixDictionary();
        $firstCharCompatible = static function (string $a, string $b): bool {
            if ($a === '' || $b === '') return false;
            if ($a[0] === $b[0]) return true;
            return strlen($a) >= 2 && strlen($b) >= 2 && $a[0] === $b[1] && $a[1] === $b[0];
        };

        // Stage 1A: Whole-phrase edit-distance match against canonical dictionary phrases
        $qLen = strlen($qNorm);
        $maxPhraseDist = $qLen <= 6 ? 1 : ($qLen <= 13 ? 2 : 3);
        $bestPhrase = null;
        $bestPhraseDist = $maxPhraseDist + 1;

        // Simultaneously collect canonical single-word vocabulary (preserving display casing & diacritics)
        $vocab = []; // normWord => ['display' => string, 'rank' => int]
        foreach ($dict as $idx => $entry) {
            $phrase = (string)($entry[0] ?? '');
            $scope = (string)($entry[1] ?? 't');
            if ($phrase === '') continue;

            // Populate word vocabulary across all scopes (prioritizing matching scope)
            $rawWords = preg_split('/[\s\-\/]+/u', $phrase) ?: [];
            foreach ($rawWords as $rw) {
                $cleanDisplayWord = trim($rw, ".,;:!?()[]\"'’‘");
                $wNorm = $this->normalizeFormulaTitleKey($cleanDisplayWord);
                if (strlen($wNorm) < 4 || str_contains($wNorm, ' ')) continue;
                $effectiveRank = ($wantedScope !== null && $scope !== $wantedScope) ? ($idx + 10000) : $idx;
                if (!isset($vocab[$wNorm]) || $effectiveRank < $vocab[$wNorm]['rank']) {
                    $vocab[$wNorm] = [
                        'display' => $cleanDisplayWord,
                        'rank' => $effectiveRank,
                    ];
                }
            }

            if ($wantedScope !== null && $scope !== $wantedScope) continue;
            $pNorm = $this->normalizeFormulaTitleKey($phrase);
            if ($pNorm === '' || $pNorm === $qNorm) continue;
            if (!$firstCharCompatible($qNorm, $pNorm)) continue;
            if (abs(strlen($pNorm) - $qLen) > $maxPhraseDist) continue;

            $dist = levenshtein($qNorm, $pNorm);
            if ($dist > 0 && $dist <= $maxPhraseDist && $dist < $bestPhraseDist) {
                $bestPhraseDist = $dist;
                $bestPhrase = $phrase;
                if ($dist === 1) {
                    break;
                }
            }
        }

        if ($bestPhrase !== null) {
            $rescued = $this->searchContent($bestPhrase, $limit, $normalizedType, false);
            if (!empty($rescued['results'])) {
                return [
                    'query' => $cleanQuery,
                    'rescued_query' => $bestPhrase,
                    'rescue_mode' => 'typo',
                    'total' => $rescued['total'],
                    'results' => $rescued['results'],
                ];
            }
        }

        // Stage 1B: Per-token spelling correction (e.g. "schwarzchild" -> "Schwarzschild", "plank constant" -> "Planck constant")
        $rawTokens = preg_split('/\s+/u', trim($cleanQuery)) ?: [];
        $correctedTokens = [];
        $anyTokenCorrected = false;
        foreach ($rawTokens as $rawTok) {
            $tokNorm = $this->normalizeFormulaTitleKey($rawTok);
            $tokLen = strlen($tokNorm);
            if ($tokLen < 4 || isset($vocab[$tokNorm])) {
                $correctedTokens[] = $rawTok;
                continue;
            }
            $tokMaxDist = $tokLen <= 6 ? 1 : 2;
            $tokMaxDist = min($tokMaxDist, max(1, (int)floor($tokLen * 0.3)));

            $bestWordDisplay = null;
            $bestWordDist = $tokMaxDist + 1;
            $bestWordRank = PHP_INT_MAX;

            foreach ($vocab as $vNorm => $vMeta) {
                if (!$firstCharCompatible($tokNorm, $vNorm)) continue;
                if (abs(strlen($vNorm) - $tokLen) > $tokMaxDist) continue;
                $d = levenshtein($tokNorm, $vNorm);
                if ($d > 0 && $d <= $tokMaxDist) {
                    if ($d < $bestWordDist || ($d === $bestWordDist && $vMeta['rank'] < $bestWordRank)) {
                        $bestWordDist = $d;
                        $bestWordRank = $vMeta['rank'];
                        $bestWordDisplay = $vMeta['display'];
                    }
                }
            }

            if ($bestWordDisplay !== null) {
                $correctedTokens[] = $bestWordDisplay;
                $anyTokenCorrected = true;
            } else {
                $correctedTokens[] = $rawTok;
            }
        }

        if ($anyTokenCorrected) {
            $correctedQuery = implode(' ', $correctedTokens);
            $rescued = $this->searchContent($correctedQuery, $limit, $normalizedType, false);
            if (!empty($rescued['results'])) {
                return [
                    'query' => $cleanQuery,
                    'rescued_query' => $correctedQuery,
                    'rescue_mode' => 'typo',
                    'total' => $rescued['total'],
                    'results' => $rescued['results'],
                ];
            }
        }

        // Stage 2: Stopword-stripped & singular-stemmed multi-token conceptual overlap
        $stopwords = [
            'a' => true, 'about' => true, 'an' => true, 'and' => true, 'are' => true,
            'around' => true, 'as' => true, 'at' => true, 'be' => true, 'between' => true,
            'by' => true, 'can' => true, 'do' => true, 'does' => true, 'for' => true,
            'from' => true, 'how' => true, 'in' => true, 'into' => true, 'is' => true,
            'it' => true, 'near' => true, 'of' => true, 'on' => true, 'or' => true,
            'that' => true, 'the' => true, 'to' => true, 'under' => true, 'what' => true,
            'when' => true, 'where' => true, 'why' => true, 'with' => true,
        ];

        $qTokens = array_values(array_filter(
            explode(' ', $qNorm),
            static fn(string $w): bool => strlen($w) >= 3 && !isset($stopwords[$w])
        ));
        $qTokens = array_values(array_unique(array_slice($qTokens, 0, 6)));

        if (empty($qTokens)) {
            return null;
        }

        // If conversational stopwords were stripped (e.g. "what is kerr metric" -> "kerr metric"), try direct search first
        $strippedPhrase = implode(' ', $qTokens);
        if ($strippedPhrase !== $qNorm) {
            $directStripped = $this->searchContent($strippedPhrase, $limit, $normalizedType, false);
            if (!empty($directStripped['results'])) {
                return [
                    'query' => $cleanQuery,
                    'rescued_query' => $strippedPhrase,
                    'rescue_mode' => 'conceptual',
                    'total' => $directStripped['total'],
                    'results' => $directStripped['results'],
                ];
            }
        }

        // Build per-concept variant groups [exactToken, singularStem] for non-adjacent & pluralized multi-token queries
        $tokenGroups = [];
        foreach ($qTokens as $tok) {
            $variants = [$tok];
            if (strlen($tok) >= 5 && str_ends_with($tok, 'ies')) {
                $variants[] = substr($tok, 0, -3) . 'y';
            } elseif (
                strlen($tok) >= 4
                && str_ends_with($tok, 's')
                && !str_ends_with($tok, 'ss')
                && !str_ends_with($tok, 'us')
                && !str_ends_with($tok, 'is')
                && !str_ends_with($tok, 'ics')
            ) {
                $variants[] = substr($tok, 0, -1);
            }
            $tokenGroups[] = array_values(array_unique($variants));
        }

        // Single-token plural stem rescue (e.g. "pendulums" -> "pendulum")
        if (count($tokenGroups) === 1) {
            if (count($tokenGroups[0]) > 1) {
                $stemmedSingle = $tokenGroups[0][1];
                $stemRes = $this->searchContent($stemmedSingle, $limit, $normalizedType, false);
                if (!empty($stemRes['results'])) {
                    return [
                        'query' => $cleanQuery,
                        'rescued_query' => $stemmedSingle,
                        'rescue_mode' => 'typo',
                        'total' => $stemRes['total'],
                        'results' => $stemRes['results'],
                    ];
                }
            }
            return null;
        }

        $minMatched = max(2, (int)ceil(count($tokenGroups) * 0.5));
        $scoreDocument = static function (string $titleNorm, string $bodyNorm) use ($tokenGroups, $minMatched): int {
            $matched = 0;
            $points = 0;
            foreach ($tokenGroups as $variants) {
                $inTitle = false;
                $inBody = false;
                foreach ($variants as $v) {
                    if ($titleNorm !== '' && str_contains($titleNorm, $v)) {
                        $inTitle = true;
                        break;
                    }
                    if ($bodyNorm !== '' && str_contains($bodyNorm, $v)) {
                        $inBody = true;
                    }
                }
                if ($inTitle) {
                    $matched++;
                    $points += 35;
                } elseif ($inBody) {
                    $matched++;
                    $points += 12;
                }
            }
            if ($matched < $minMatched) {
                return 0;
            }
            return ($matched * 60) + $points;
        };

        $conceptualHits = [];

        // 1. Score Simulations & Workbenches
        if (in_array($normalizedType, ['all', 'lab', 'simulation'], true)) {
            $simsPath = PROJECT_ROOT . '/app/config/simulations.json';
            $sims = file_exists($simsPath) ? (json_decode((string)file_get_contents($simsPath), true) ?: []) : [];
            foreach ($sims as $sSlug => $sim) {
                if (!is_array($sim)) continue;
                $sTitle = (string)($sim['title'] ?? $sSlug);
                $sDesc = (string)($sim['description'] ?? '');
                $sEngine = (string)($sim['engine'] ?? 'Numerical Simulation');
                $sTags = implode(' ', is_array($sim['tags'] ?? null) ? $sim['tags'] : []);
                $sc = $scoreDocument(
                    $this->normalizeFormulaTitleKey($sTitle . ' ' . $sSlug),
                    $this->normalizeFormulaTitleKey($sTags . ' ' . $sEngine . ' ' . $sDesc)
                );
                if ($sc > 0) {
                    $conceptualHits[] = [
                        '_score' => $sc,
                        'type' => 'simulation',
                        'slug' => (string)$sSlug,
                        'title' => $sTitle,
                        'badge' => $sEngine,
                        'match_tier' => 2,
                        'snippet' => $this->buildSafeSearchSnippet($sDesc, $qTokens[0]),
                        'url' => '/physics/simulations/' . rawurlencode((string)$sSlug),
                    ];
                }
            }

            if ($normalizedType !== 'simulation') {
                $wbDefs = [
                    ['legendre-transformer', 'The Analytical Mechanics Workbench', 'SymPy CAS · Legendre Duality', 'legendre transformer lagrangian hamiltonian hessian canonical momentum sympy', 'Symbolic velocity inversion, Hessian non-singularity prover, and Lagrangian-to-Hamiltonian Legendre transformations.', '/physics/legendre-transformer'],
                    ['noethers-vault', "The Symmetry Playground (Noether's Vault)", 'Lie Groups · Noether Currents', 'noether theorem symmetry playground vault lie group conservation current gauge invariance', 'Map continuous Lie group symmetries directly to conserved Noether currents across classical, relativistic, and gauge field theories.', '/physics/noethers-vault'],
                    ['correspondence-workspace', 'The Quantum-to-Classical Bridge', 'Ehrenfest · Wigner Phase Flow', 'quantum classical correspondence ehrenfest theorem wigner semiclassical wave packet hbar', 'Cross the semiclassical boundary via Ehrenfest dynamics, contrasting classical trajectories with dispersive wave packets.', '/physics/correspondence-workspace'],
                    ['notation-toggle', 'The Rosetta Stone of Physics', 'Vectors · Tensors · Differential Forms', 'rosetta stone notation toggle vector tensor differential forms maxwell einstein dirac schrodinger', 'Translate Maxwell, Einstein, Schrödinger, and Dirac equations across 3D vector calculus, 4D spacetime tensors, and Cartan exterior forms.', '/physics/notation-toggle'],
                    ['anthropic-tuner', 'The Multiverse Creator (Anthropic Tuner)', 'Fundamental Constants · Stability', 'multiverse creator anthropic constant tuner fine structure planck bohr stellar nucleosynthesis', 'Perturb fundamental physical constants (G, c, ħ, α) to test atomic stability, triple-alpha resonance windows, and stellar lifetimes.', '/physics/anthropic-tuner'],
                ];
                foreach ($wbDefs as [$wSlug, $wTitle, $wBadge, $wKw, $wDesc, $wUrl]) {
                    $sc = $scoreDocument(
                        $this->normalizeFormulaTitleKey($wTitle . ' ' . $wSlug),
                        $this->normalizeFormulaTitleKey($wKw . ' ' . $wDesc)
                    );
                    if ($sc > 0) {
                        $conceptualHits[] = [
                            '_score' => $sc,
                            'type' => 'workbench',
                            'slug' => $wSlug,
                            'title' => $wTitle,
                            'badge' => $wBadge,
                            'match_tier' => 2,
                            'snippet' => $this->buildSafeSearchSnippet($wDesc, $qTokens[0]),
                            'url' => $wUrl,
                        ];
                    }
                }
            }
        }

        // 2. Score Subtopics via search_index.json
        if (in_array($normalizedType, ['all', 'treatise', 'subtopic'], true)) {
            $idxPath = PROJECT_ROOT . '/app/config/content/search_index.json';
            $sIdx = file_exists($idxPath) ? (json_decode((string)file_get_contents($idxPath), true) ?: []) : [];
            $subHits = [];
            foreach ($sIdx as $slug => $entry) {
                if (!is_array($entry)) continue;
                $title = (string)($entry['t'] ?? $slug);
                $kw = implode(' ', is_array($entry['k'] ?? null) ? $entry['k'] : []);
                $sc = $scoreDocument(
                    $this->normalizeFormulaTitleKey($title . ' ' . $slug),
                    $this->normalizeFormulaTitleKey($kw)
                );
                if ($sc > 0) {
                    $pathParts = is_array($entry['p'] ?? null) ? $entry['p'] : [];
                    $breadcrumb = implode(' › ', array_map(
                        static fn($s): string => ucwords(str_replace('-', ' ', (string)$s)),
                        $pathParts
                    ));
                    $subHits[] = [
                        '_score' => $sc,
                        'type' => 'subtopic',
                        'slug' => (string)$slug,
                        'title' => $title,
                        'match_tier' => 2,
                        'snippet' => htmlspecialchars($breadcrumb, ENT_QUOTES, 'UTF-8'),
                        'url' => '/physics/subtopic/' . rawurlencode((string)$slug),
                    ];
                }
            }
            usort($subHits, static fn(array $a, array $b): int => ($b['_score'] <=> $a['_score']) ?: strcmp($a['title'], $b['title']));
            $subCap = $normalizedType === 'all' ? min(6, $limit) : $limit;
            foreach (array_slice($subHits, 0, $subCap) as $sh) {
                $conceptualHits[] = $sh;
            }
        }

        // 3. Score Clean-Slug Canonical Equations via derivation graph
        if (in_array($normalizedType, ['all', 'formula'], true)) {
            $graphNodes = null;
            $gzGraphPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json.gz';
            $graphPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json';
            if (file_exists($gzGraphPath) && function_exists('gzdecode')) {
                $rawGz = @file_get_contents($gzGraphPath);
                $decGz = ($rawGz !== false) ? @gzdecode($rawGz) : false;
                if ($decGz !== false) {
                    $graph = json_decode($decGz, true) ?: [];
                    $graphNodes = $graph['nodes'] ?? null;
                }
            }
            if (!is_array($graphNodes) && file_exists($graphPath)) {
                $graph = json_decode((string)file_get_contents($graphPath), true) ?: [];
                $graphNodes = $graph['nodes'] ?? [];
            }
            $formHits = [];
            foreach (($graphNodes ?: []) as $fid => $gnode) {
                $fidStr = (string)$fid;
                if (preg_match('/-[0-9a-f]{8}$/i', $fidStr) || str_contains($fidStr, '-identity-')) {
                    continue;
                }
                $fTitle = (string)($gnode['title'] ?? $fidStr);
                $fSum = (string)($gnode['summary'] ?? '');
                $sc = $scoreDocument(
                    $this->normalizeFormulaTitleKey($fTitle . ' ' . $fidStr),
                    $this->normalizeFormulaTitleKey($fSum)
                );
                if ($sc > 0) {
                    $formHits[] = [
                        '_score' => $sc,
                        'type' => 'formula',
                        'id' => $fidStr,
                        'slug' => $fidStr,
                        'title' => $fTitle,
                        'equation' => $this->extractCleanSearchLatex((string)($gnode['equation'] ?? '')),
                        'match_tier' => 2,
                        'snippet' => $this->buildSafeSearchSnippet($fSum, $qTokens[0]),
                        'url' => '/physics/equation-explainer?id=' . rawurlencode($fidStr),
                    ];
                }
            }
            usort($formHits, static fn(array $a, array $b): int => ($b['_score'] <=> $a['_score']) ?: strcmp($a['title'], $b['title']));
            $formCap = $normalizedType === 'all' ? min(5, $limit) : $limit;
            foreach (array_slice($formHits, 0, $formCap) as $fh) {
                $conceptualHits[] = $fh;
            }
        }

        if (empty($conceptualHits)) {
            return null;
        }

        usort($conceptualHits, static fn(array $a, array $b): int => ($b['_score'] <=> $a['_score']) ?: strcmp($a['title'], $b['title']));
        $topHits = array_slice($conceptualHits, 0, $limit);
        foreach ($topHits as &$th) {
            unset($th['_score']);
        }
        unset($th);

        return [
            'query' => $cleanQuery,
            'rescue_mode' => 'conceptual',
            'total' => count($topHits),
            'results' => $topHits,
        ];
    }

    /**
     * Generates an HTML-escaped plain-text search snippet without stripping math inequalities (<, >)
     * or leaving orphaned fragments from inline MathJax <svg> elements.
     */
    private function buildSafeSearchSnippet(string $rawHtml, string $cleanQuery = ''): string
    {
        if ($rawHtml === '') {
            return '';
        }

        // Replace inline <svg data-tex="...">...</svg> with its LaTeX or a clean space before strip_tags
        $noSvg = preg_replace_callback(
            '#<svg\b([^>]*)>.*?</svg>#is',
            static function (array $m): string {
                if (preg_match('/data-tex=["\']([^"\']+)["\']/', $m[1], $tm)) {
                    return '\\(' . html_entity_decode($tm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8') . '\\)';
                }
                return ' ';
            },
            $rawHtml
        ) ?? $rawHtml;

        // Protect < and > inside $...$ and \(...\) from being eaten by strip_tags()
        $ltToken = "\x02LT\x03";
        $gtToken = "\x02GT\x03";
        $protected = preg_replace_callback(
            '/(\$\$?.+?\$\$?|\\\\\(.+?\\\\\)|\\\\\[.+?\\\\\])/s',
            static fn(array $m): string => str_replace(['<', '>'], [$ltToken, $gtToken], $m[1]),
            $noSvg
        ) ?? $noSvg;

        $plain = strip_tags($protected);
        $plain = html_entity_decode($plain, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $plain = str_replace([$ltToken, $gtToken], ['<', '>'], $plain);
        $plain = trim(preg_replace('/\s+/u', ' ', $plain) ?? $plain);

        if ($plain === '') {
            return '';
        }

        $pos = ($cleanQuery !== '') ? mb_stripos($plain, $cleanQuery, 0, 'UTF-8') : false;
        if ($pos !== false) {
            $start = max(0, $pos - 40);
            $slice = ($start > 0 ? '...' : '') . mb_substr($plain, $start, 120, 'UTF-8') . '...';
        } else {
            $slice = mb_substr($plain, 0, 120, 'UTF-8') . (mb_strlen($plain, 'UTF-8') > 120 ? '...' : '');
        }

        return htmlspecialchars($slice, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    /**
     * Extracts clean raw LaTeX from a formula equation field (recovering data-tex if an inline SVG was passed).
     */
    public function extractCleanSearchLatex(string $rawEq): string
    {
        $trimmed = trim($rawEq);
        if ($trimmed === '') {
            return '';
        }
        if (str_starts_with($trimmed, '<svg')) {
            if (preg_match('/data-tex=["\']([^"\']+)["\']/i', $trimmed, $m)) {
                return trim(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
            }
            return '';
        }
        return $trimmed;
    }

    /**
     * Computes a unified match-closeness tier (0 = exact concept, 1 = primary title prefix/phrase,
     * 2 = all query words in title or auxiliary fragment, 3 = body/tag/keyword match) across all search entity types.
     */
    public function computeSearchMatchTier(string $cleanQuery, string $title, string $slug = '', array $extra = []): int
    {
        if (!empty($extra['direct_latex']) || !empty($extra['exact_symbol'])) {
            return 0;
        }

        $qNorm = $this->normalizeFormulaTitleKey($cleanQuery);
        $qCore = trim(preg_replace('/^(?:the|an?)\s+/i', '', $qNorm) ?? $qNorm);
        $tNorm = $this->normalizeFormulaTitleKey($title);
        $tCore = trim(preg_replace('/^(?:the|an?)\s+/i', '', $tNorm) ?? $tNorm);
        $slugClean = strtolower(trim($slug));
        $qSlug = $qCore !== '' ? str_replace(' ', '-', $qCore) : '';

        $parenCores = [];
        if (preg_match_all('/\(([^()]+)\)/u', $title, $pm)) {
            foreach ($pm[1] as $pRaw) {
                $pNorm = $this->normalizeFormulaTitleKey($pRaw);
                $pCore = trim(preg_replace('/^(?:the|an?)\s+/i', '', $pNorm) ?? $pNorm);
                if ($pCore !== '') {
                    $parenCores[] = $pCore;
                }
            }
        }

        if (
            ($qCore !== '' && ($tCore === $qCore || $tNorm === $qNorm))
            || ($qSlug !== '' && $slugClean !== '' && $slugClean === $qSlug)
            || ($qCore !== '' && in_array($qCore, $parenCores, true))
        ) {
            return 0;
        }

        $isFragment = (bool)preg_match(
            '/\b(?:auxiliary|component|term|left[\s-]+hand\s+side|right[\s-]+hand\s+side|lhs|rhs|discriminant|numerator|denominator|prefactor|sub-term)\b/i',
            $title
        );

        $parenPrefix = false;
        foreach ($parenCores as $pc) {
            if ($qCore !== '' && str_starts_with($pc, $qCore)) {
                $parenPrefix = true;
                break;
            }
        }

        if (
            $qCore !== ''
            && (
                str_starts_with($tCore, $qCore)
                || str_starts_with($tNorm, $qNorm)
                || str_contains(' ' . $tNorm . ' ', ' ' . $qCore . ' ')
                || ($qSlug !== '' && $slugClean !== '' && str_starts_with($slugClean, $qSlug))
                || $parenPrefix
            )
        ) {
            return $isFragment ? 2 : 1;
        }

        $qWords = array_values(array_filter(explode(' ', $qCore), static fn(string $w): bool => $w !== ''));
        if (count($qWords) > 1) {
            $allInTitle = true;
            foreach ($qWords as $w) {
                if (!str_contains($tNorm, $w) && ($slugClean === '' || !str_contains($slugClean, $w))) {
                    $allInTitle = false;
                    break;
                }
            }
            if ($allInTitle) {
                return 2;
            }
        }

        return 3;
    }

    /**
     * Builds a compact, TeX-free canonical phrase dictionary ([phrase, scopeCode]) for 0ms Cmd+K
     * inline predictive ghost-text autocomplete, cached to public/cache/search_prefixes.json.
     * Scope codes: 't' = treatise/hub, 'l' = lab/simulation, 'r' = constant/symbol, 'f' = formula.
     */
    public function getSearchPrefixDictionary(): array
    {
        $cachePath = PROJECT_ROOT . '/public/cache/search_prefixes.json';
        $sourcePaths = [
            PROJECT_ROOT . '/app/config/content/categories.json',
            PROJECT_ROOT . '/app/config/simulations.json',
            PROJECT_ROOT . '/app/config/content/constants.json',
            PROJECT_ROOT . '/app/config/content/search_index.json',
            PROJECT_ROOT . '/app/config/formula_derivation_graph.json',
            __FILE__,
        ];
        if (file_exists($cachePath)) {
            $cacheMtime = (int)@filemtime($cachePath);
            $stale = false;
            foreach ($sourcePaths as $sp) {
                if (file_exists($sp) && (int)@filemtime($sp) > $cacheMtime) {
                    $stale = true;
                    break;
                }
            }
            if (!$stale) {
                $cached = json_decode((string)@file_get_contents($cachePath), true);
                if (is_array($cached) && !empty($cached)) {
                    return $cached;
                }
            }
        }

        $entries = [];
        $seen = [];

        $cleanPhrase = static function (string $raw): string {
            $s = trim($raw);
            if ($s === '') return '';
            // Strip parenthetical or inline MathJax blocks like (\(S^1\)) or $...$
            $s = preg_replace('/\(\s*(?:\\\\\(.+?\\\\\)|\$[^$]+\$)\s*\)/u', '', $s) ?? $s;
            $s = preg_replace('/\\\\\(.+?\\\\\)|\\\\\[.+?\\\\\]|\$[^$]+\$/u', '', $s) ?? $s;
            $s = trim(preg_replace('/\s+/u', ' ', $s) ?? $s);
            if ($s === '' || strpbrk($s, '\\{}^_<>=$') !== false) {
                return '';
            }
            return $s;
        };

        $register = static function (string $raw, string $scope, int $priority) use (&$entries, &$seen, $cleanPhrase): void {
            $cleaned = $cleanPhrase($raw);
            if ($cleaned === '') return;

            // Extract concise parenthesized alias first if present, e.g. "The Symmetry Playground (Noether's Vault)"
            $candidates = [];
            if (preg_match_all('/\(([^()]+)\)/u', $cleaned, $pm)) {
                $baseOnly = trim(preg_replace('/\s*\([^()]+\)/u', '', $cleaned) ?? $cleaned);
                if ($baseOnly !== '') {
                    $candidates[] = $baseOnly;
                }
                foreach ($pm[1] as $pAlias) {
                    $pAlias = trim($pAlias);
                    if ($pAlias !== '' && !preg_match('/^(?:1d|2d|3d|4d|si|cgs|wkb|rk4|gpu|ode|pde|qft|cmb|ligo|isco)$/i', $pAlias)) {
                        $candidates[] = $pAlias;
                    }
                }
            } else {
                $candidates[] = $cleaned;
            }

            foreach ($candidates as $cand) {
                $stripped = trim(preg_replace('/^(?:The|An?)\s+/u', '', $cand) ?? $cand);
                $variants = [];
                if ($stripped !== '' && $stripped !== $cand) {
                    $variants[] = [$stripped, $priority];
                    $variants[] = [$cand, $priority + 1];
                } else {
                    $variants[] = [$cand, $priority];
                }

                foreach ($variants as [$phrase, $prio]) {
                    $len = mb_strlen($phrase, 'UTF-8');
                    if ($len < 4 || $len > 44) continue;
                    $key = mb_strtolower($phrase, 'UTF-8');
                    if (isset($seen[$key])) continue;
                    $seen[$key] = true;
                    $entries[] = [
                        'phrase' => $phrase,
                        'scope' => $scope,
                        'prio' => $prio,
                        'len' => $len,
                    ];
                }
            }
        };

        // 1. 12 Discipline Hubs (highest priority)
        $catsPath = PROJECT_ROOT . '/app/config/content/categories.json';
        $cats = file_exists($catsPath) ? (json_decode((string)file_get_contents($catsPath), true) ?: []) : [];
        foreach ($cats as $cMeta) {
            if (is_array($cMeta) && !empty($cMeta['title'])) {
                $register((string)$cMeta['title'], 't', 10);
            }
        }

        // 2. 17 Simulations & 8 Analytical Workbenches
        $workbenchTitles = [
            'The Analytical Mechanics Workbench',
            'Legendre Transformer',
            "The Symmetry Playground (Noether's Vault)",
            'The Quantum-to-Classical Bridge',
            'The Rosetta Stone of Physics',
            'The Multiverse Creator (Anthropic Tuner)',
            'The Equation Explainer',
            'Physics Universe Graph',
            'The Unified Physics Laboratory',
            'The Simulations Observatory',
        ];
        foreach ($workbenchTitles as $wbTitle) {
            $register($wbTitle, 'l', 15);
        }

        $simsPath = PROJECT_ROOT . '/app/config/simulations.json';
        $sims = file_exists($simsPath) ? (json_decode((string)file_get_contents($simsPath), true) ?: []) : [];
        foreach ($sims as $sim) {
            if (is_array($sim) && !empty($sim['title'])) {
                $register((string)$sim['title'], 'l', 16);
            }
        }

        // 3. Fundamental Physical Constants
        $constsPath = PROJECT_ROOT . '/app/config/content/constants.json';
        $consts = file_exists($constsPath) ? (json_decode((string)file_get_contents($constsPath), true) ?: []) : [];
        foreach ($consts as $cVal) {
            if (is_array($cVal) && !empty($cVal['name'])) {
                $register((string)$cVal['name'], 'r', 18);
            }
        }

        // 4. 1,704 Subtopic Treatises
        $idxPath = PROJECT_ROOT . '/app/config/content/search_index.json';
        $sIdx = file_exists($idxPath) ? (json_decode((string)file_get_contents($idxPath), true) ?: []) : [];
        foreach ($sIdx as $entry) {
            if (is_array($entry) && !empty($entry['t'])) {
                $register((string)$entry['t'], 't', 22);
            }
        }

        // 5. Clean-slug Canonical Equations (excluding -8hex hashes, -identity- stubs, and algebraic fragments)
        $graphNodes = null;
        $gzGraphPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json.gz';
        $graphPath = PROJECT_ROOT . '/app/config/formula_derivation_graph.json';
        if (file_exists($gzGraphPath) && function_exists('gzdecode')) {
            $rawGz = @file_get_contents($gzGraphPath);
            $decGz = ($rawGz !== false) ? @gzdecode($rawGz) : false;
            if ($decGz !== false) {
                $graph = json_decode($decGz, true) ?: [];
                $graphNodes = $graph['nodes'] ?? null;
            }
        }
        if (!is_array($graphNodes) && file_exists($graphPath)) {
            $graph = json_decode((string)file_get_contents($graphPath), true) ?: [];
            $graphNodes = $graph['nodes'] ?? [];
        }
        foreach (($graphNodes ?: []) as $fid => $gnode) {
            $fidStr = (string)$fid;
            if (preg_match('/-[0-9a-f]{8}$/i', $fidStr) || str_contains($fidStr, '-identity-')) {
                continue;
            }
            $fTitle = trim((string)($gnode['title'] ?? ''));
            if ($fTitle === '') continue;
            if (preg_match('/\b(?:auxiliary|component|term|left[\s-]+hand\s+side|right[\s-]+hand\s+side|lhs|rhs|discriminant|numerator|denominator|prefactor|sub-term)\b/i', $fTitle)) {
                continue;
            }
            $register($fTitle, 'f', 30);
        }

        usort($entries, static fn(array $a, array $b): int =>
            ($a['prio'] <=> $b['prio'])
            ?: ($a['len'] <=> $b['len'])
            ?: strcmp($a['phrase'], $b['phrase'])
        );

        $compact = array_map(static fn(array $e): array => [$e['phrase'], $e['scope']], $entries);

        $cacheDir = dirname($cachePath);
        if (is_dir($cacheDir) && is_writable($cacheDir)) {
            @file_put_contents($cachePath, json_encode($compact, JSON_UNESCAPED_UNICODE));
        }

        return $compact;
    }

    /**
     * Normalizes a formula title into a typography- and diacritic-insensitive equivalence key
     * (collapsing curly vs. straight apostrophes, dashes, and common physics diacritics like ö -> o).
     */
    public function normalizeFormulaTitleKey(string $title): string
    {
        $t = trim($title);
        if ($t === '') {
            return '';
        }
        $t = strtr($t, [
            '’' => "'", '‘' => "'", '`' => "'", '´' => "'",
            '“' => '"', '”' => '"',
            '–' => '-', '—' => '-', '−' => '-',
            'ö' => 'o', 'Ö' => 'o', 'ä' => 'a', 'Ä' => 'a', 'ü' => 'u', 'Ü' => 'u',
            'é' => 'e', 'É' => 'e', 'è' => 'e', 'È' => 'e', 'ê' => 'e', 'Ê' => 'e', 'ë' => 'e', 'Ë' => 'e',
            'à' => 'a', 'À' => 'a', 'á' => 'a', 'Á' => 'a', 'â' => 'a', 'Â' => 'a',
            'í' => 'i', 'Í' => 'i', 'î' => 'i', 'Î' => 'i', 'ï' => 'i', 'Ï' => 'i',
            'ó' => 'o', 'Ó' => 'o', 'ô' => 'o', 'Ô' => 'o', 'ø' => 'o', 'Ø' => 'o',
            'ú' => 'u', 'Ú' => 'u', 'û' => 'u', 'Û' => 'u',
            'ç' => 'c', 'Ç' => 'c', 'ñ' => 'n', 'Ñ' => 'n', 'å' => 'a', 'Å' => 'a',
        ]);
        $t = mb_strtolower($t, 'UTF-8');
        $t = str_replace("'", '', $t);
        $t = preg_replace('/[^a-z0-9]+/u', ' ', $t) ?? $t;
        return trim($t);
    }

    /**
     * Builds a case- and operator-preserving LaTeX equivalence key for search deduplication
     * (ignoring outer math delimiters and purely cosmetic spacing macros while preserving
     * symbol case H vs. h and differential/operator modifiers like \dot, \hat, \vec, \bar).
     */
    public function normalizeSearchEquationKey(string $latex): string
    {
        $s = $this->extractCleanSearchLatex($latex);
        if ($s === '') {
            return '';
        }
        $s = preg_replace('/^(?:\\\\\[|\\\\\(|\$\$|\$)|(?:\\\\\]|\\\\\)|\$\$|\$)$/', '', $s) ?? $s;
        // Strip trailing parenthetical prose notes like \quad (\text{if } p=0) or (\text{Energy Equivalence})
        $s = preg_replace('/(?:\\\\quad|\\\\qquad|\\\\,|\\\\;|\s+)*\(\s*\\\\(?:text|mathrm)\{[^{}]*\}[^()]*\)\s*$/', '', trim($s)) ?? trim($s);
        $s = preg_replace('/\\\\(?:left|right)(?![a-zA-Z])/', '', $s) ?? $s;
        $s = preg_replace('/\\\\(?:quad|qquad|,|;|:|!|\s)/', '', $s) ?? $s;
        $s = preg_replace('/\\\\(?:dfrac|tfrac)(?![a-zA-Z])/', '\\frac', $s) ?? $s;
        $s = preg_replace('/\\\\(?:mathrm|text)\{d\}/', 'd', $s) ?? $s;
        $s = preg_replace('/([_^])\{([a-zA-Z0-9])\}/', '$1$2', $s) ?? $s;
        $s = preg_replace('/\s+/', '', $s) ?? $s;
        return $s;
    }

    /**
     * Computes a deterministic multi-tier canonical ranking vector for a formula search candidate:
     *   1. Exact ID match (never suppressed)
     *   2. Direct LaTeX AST lookup match
     *   3. Lexical title match tier (exact title > prefix title > title contains)
     *   4. Multi-step derivation proof presence (derivation_steps > 0)
     *   5. Clean canonical human slug (no -8hex hash suffix or -identity-N auto-minted stub)
     *   6. Symbolic CAS verification status (cas_verified)
     *   7. Equation record type & downstream lineage richness
     */
    private function buildFormulaSearchScoreTuple(array $row, string $cleanQuery): array
    {
        $fid = trim((string)($row['id'] ?? ''));
        $title = trim((string)($row['title'] ?? $fid));
        $eq = $this->extractCleanSearchLatex((string)($row['latex_source'] ?? $row['equation'] ?? ''));
        $cdef = trim((string)($row['conceptual_definition'] ?? $row['description'] ?? ''));

        $qLow = mb_strtolower($cleanQuery, 'UTF-8');
        $qNorm = $this->normalizeFormulaTitleKey($cleanQuery);
        $qCore = preg_replace('/^(?:the|an?)\s+/i', '', $qNorm) ?? $qNorm;
        $tLow = mb_strtolower($title, 'UTF-8');
        $tNorm = $this->normalizeFormulaTitleKey($title);
        $tCore = preg_replace('/^(?:the|an?)\s+/i', '', $tNorm) ?? $tNorm;

        $parenExact = 0;
        if ($qCore !== '' && preg_match_all('/\(([^()]+)\)/u', $title, $pm)) {
            foreach ($pm[1] as $pRaw) {
                $pNorm = $this->normalizeFormulaTitleKey($pRaw);
                $pCore = preg_replace('/^(?:the|an?)\s+/i', '', $pNorm) ?? $pNorm;
                if ($pCore !== '' && $pCore === $qCore) {
                    $parenExact = 1;
                    break;
                }
            }
        }

        $isFragmentTitle = (bool)preg_match(
            '/\b(?:auxiliary|component|term|left[\s-]+hand\s+side|right[\s-]+hand\s+side|lhs|rhs|discriminant|numerator|denominator|prefactor|sub-term)\b/i',
            $title
        );
        $notFragment = $isFragmentTitle ? 0 : 1;

        $exactId = (strtolower($fid) === strtolower($cleanQuery)) ? 1 : 0;
        $directLatex = !empty($row['_direct_latex_match']) ? 1 : 0;
        $exactTitle = ($tLow === $qLow || ($qCore !== '' && ($tCore === $qCore || $tNorm === $qNorm)) || $parenExact === 1) ? 1 : 0;
        $prefixTitle = (str_starts_with($tLow, $qLow) || ($qCore !== '' && (str_starts_with($tCore, $qCore) || str_starts_with($tNorm, $qNorm)))) ? 1 : 0;
        $inTitle = (mb_stripos($title, $cleanQuery, 0, 'UTF-8') !== false || ($qCore !== '' && str_contains($tNorm, $qCore))) ? 1 : 0;
        $prefixId = str_starts_with(strtolower($fid), strtolower($cleanQuery)) ? 1 : 0;
        $inId = (stripos($fid, $cleanQuery) !== false) ? 1 : 0;
        $inEq = ($eq !== '' && stripos($eq, $cleanQuery) !== false) ? 1 : 0;

        $steps = $row['derivation_steps'] ?? null;
        if (is_string($steps) && $steps !== '') {
            $steps = json_decode($steps, true);
        }
        $stepCount = is_array($steps) ? count($steps) : 0;
        $hasProof = ($stepCount > 0) ? 1 : 0;

        $casVal = $row['cas_validation'] ?? null;
        if (is_string($casVal) && $casVal !== '') {
            $casVal = json_decode($casVal, true);
        }
        $lineageConf = (string)($row['lineage_confidence'] ?? '');
        $isCasVerified = (
            $lineageConf === 'cas_verified'
            || !empty($row['cas_verified'])
            || (is_array($casVal) && !empty($casVal['cas_verified']))
        ) ? 1 : 0;

        $subs = $row['subcomponents'] ?? null;
        if (is_string($subs) && $subs !== '') {
            $subs = json_decode($subs, true);
        }
        $childCount = is_array($subs) ? count($subs) : 0;

        $hasHexSuffix = (bool)preg_match('/-[0-9a-f]{8}$/i', $fid);
        $isAutoIdentity = (bool)preg_match('/-identity-\d+(?:-[0-9a-f]{8})*/i', $fid);
        $isCleanSlug = (!$hasHexSuffix && !$isAutoIdentity) ? 1 : 0;
        $notAutoIdentity = $isAutoIdentity ? 0 : 1;
        $hasNoTrailingNote = preg_match('/\(\s*\\\\(?:text|mathrm)\{/', $eq) ? 0 : 1;
        $isEquation = ((string)($row['record_type'] ?? 'equation') === 'equation') ? 1 : 0;
        $hasRichDef = (strlen($cdef) >= 40) ? 1 : 0;

        return [
            $exactId,
            $directLatex,
            $exactTitle,
            ($inTitle === 1 ? $notFragment : 0),
            $prefixTitle,
            $inTitle,
            $hasProof,
            $isCleanSlug,
            $notAutoIdentity,
            $hasNoTrailingNote,
            $isCasVerified,
            $isEquation,
            $prefixId,
            $inId,
            $inEq,
            min($stepCount, 12),
            min($childCount, 20),
            $hasRichDef,
            -mb_strlen($title, 'UTF-8'),
            -strlen($fid),
        ];
    }

    /**
     * Spaceship comparator (>0 when $a outranks $b) over buildFormulaSearchScoreTuple().
     */
    private function compareFormulaSearchCandidates(array $a, array $b, string $cleanQuery): int
    {
        $ta = $this->buildFormulaSearchScoreTuple($a, $cleanQuery);
        $tb = $this->buildFormulaSearchScoreTuple($b, $cleanQuery);
        $len = count($ta);
        for ($i = 0; $i < $len; $i++) {
            if ($ta[$i] !== $tb[$i]) {
                return $ta[$i] <=> $tb[$i];
            }
        }
        return strcmp((string)($b['id'] ?? ''), (string)($a['id'] ?? ''));
    }

    /**
     * Ranks formula search candidates by canonical richness (multi-step proof > clean canonical slug > CAS verified)
     * and collapses duplicate-title and duplicate-equation clones while preserving exact ID lookups.
     */
    public function rankAndDeduplicateFormulaCandidates(
        array $candidates,
        string $cleanQuery,
        int $limit,
        array $alreadySeenIds = []
    ): array {
        if (empty($candidates) || $limit <= 0) {
            return [];
        }

        // 1. Normalize & deduplicate raw candidate rows by formula ID first
        $byId = [];
        foreach ($candidates as $rawRow) {
            if (!is_array($rawRow)) {
                continue;
            }
            $fid = trim((string)($rawRow['id'] ?? ''));
            if ($fid === '' || isset($alreadySeenIds[$fid])) {
                continue;
            }
            $rawRow['id'] = $fid;
            $rawRow['equation'] = $this->extractCleanSearchLatex((string)($rawRow['latex_source'] ?? $rawRow['equation'] ?? ''));
            if (!isset($byId[$fid])) {
                $byId[$fid] = $rawRow;
            } elseif (!empty($rawRow['_direct_latex_match'])) {
                $byId[$fid]['_direct_latex_match'] = true;
            }
        }

        if (empty($byId)) {
            return [];
        }

        $uniqueRows = array_values($byId);
        usort($uniqueRows, fn(array $a, array $b): int => $this->compareFormulaSearchCandidates($b, $a, $cleanQuery));

        // 2. Collapse duplicate normalized titles and duplicate normalized LaTeX equations
        $seenTitles = [];
        $seenEquations = [];
        $selected = [];
        $qLow = strtolower(trim($cleanQuery));

        foreach ($uniqueRows as $row) {
            $fid = (string)$row['id'];
            $isExactId = (strtolower($fid) === $qLow);
            $titleKey = $this->normalizeFormulaTitleKey((string)($row['title'] ?? $fid));
            $eqKey = $this->normalizeSearchEquationKey((string)($row['equation'] ?? ''));

            if (!$isExactId) {
                if ($titleKey !== '' && isset($seenTitles[$titleKey])) {
                    continue;
                }
                if ($eqKey !== '' && strlen($eqKey) >= 4 && isset($seenEquations[$eqKey])) {
                    continue;
                }
            }

            if ($titleKey !== '') {
                $seenTitles[$titleKey] = true;
            }
            if ($eqKey !== '' && strlen($eqKey) >= 4) {
                $seenEquations[$eqKey] = true;
            }

            $selected[] = $row;
            if (count($selected) >= $limit) {
                break;
            }
        }

        return $selected;
    }
}

