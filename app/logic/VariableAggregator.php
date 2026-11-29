<?php

namespace app\logic;

class VariableAggregator
{
    private static ?array $registry = null;

    /**
     * Load canonical variable registry from app/config/variable_registry.json
     */
    public static function getRegistry(): array
    {
        if (self::$registry === null) {
            $path = PROJECT_ROOT . '/app/config/variable_registry.json';
            if (\file_exists($path)) {
                $content = \file_get_contents($path);
                self::$registry = \json_decode($content, true) ?? [];
            } else {
                self::$registry = [];
            }
        }
        return self::$registry;
    }

    /**
     * Clean raw TeX symbol to extract base variable key
     */
    public static function cleanSymbol(string $sym): string
    {
        $clean = \trim(\str_replace(['$', '\\mathbf{', '\\vec{', '\\mathrm{', '\\boldsymbol{', '}', '\\'], '', $sym));
        $parts = \explode('_', $clean);
        return $parts[0];
    }

    /**
     * Resolve distinct dictionary key for hover-tooltip lookups, preserving physical subscripts
     * (e.g. k_B, T_c, T_H, r_s, v_s, epsilon_0, mu_0, g_ij, g_munu) and Greek names (kappa, lambda)
     * so Boltzmann's k_B never overwrites wavenumber/curvature k.
     */
    public static function resolveMapKey(string $sym): string
    {
        $s = \trim($sym);
        if (\str_contains($s, 'g_{i\\bar{j}}')) {
            return 'g_kahler';
        }
        if (\str_contains($s, 'g_{\\mu\\nu}') || \str_contains($s, 'g_{\\mu \\nu}')) {
            return 'g_munu';
        }
        if (\str_contains($s, 'F_{\\mu\\nu}') || \str_contains($s, 'F_{\\mu \\nu}')) {
            return 'F_munu';
        }
        if (\str_contains($s, 'g_{ij}')) {
            return 'g_ij';
        }

        $clean = \preg_replace('/\\\\(mathbf|vec|hat|tilde|mathrm|boldsymbol)\{([^}]+)\}/', '$2', $s) ?? $s;
        $clean = \trim(\str_replace(['$', '{', '}', '\\'], '', $clean));

        if (\str_contains($clean, '_')) {
            [$base, $sub] = \explode('_', $clean, 2);
            // Strip pure Cartesian/dummy component indices (x_i -> x, F_x -> F), preserve semantic subscripts (k_B, T_c, r_s, epsilon_0)
            if (\preg_match('/^[ijkxyz123]$/i', $sub) || \strtolower($sub) === 'net') {
                return $base;
            }
            return $base . '_' . $sub;
        }

        return $clean;
    }

    private static function isTrackableVariableKey(string $mapKey, string $rawSym): bool
    {
        if (\strlen($mapKey) === 1 && \ctype_alpha($mapKey)) {
            return true;
        }
        static $allowedKeys = [
            'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta',
            'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma',
            'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega',
            'Gamma', 'Delta', 'Theta', 'Lambda', 'Xi', 'Pi', 'Sigma', 'Phi', 'Psi', 'Omega',
            'hbar', 'nabla', 'Box', 'ell',
            'k_B', 'T_c', 'T_H', 'r_s', 'v_s', 'c_s', 'a_0', 'N_A', 'G_F', 'R_0',
            'epsilon_0', 'varepsilon_0', 'mu_0', 'm_e', 'm_p', 'm_n', 'lambda_L',
            'g_ij', 'g_munu', 'g_kahler', 'F_munu', 'A_mu',
        ];
        if (\in_array($mapKey, $allowedKeys, true)) {
            return true;
        }
        return (bool)\preg_match('/^[a-zA-Z]{1,10}_[a-zA-Z0-9]{1,4}$/', $mapKey);
    }

    /**
     * Build aggregated subtopic variable payload for Option A & Option B UI components
     */
    public static function buildSubtopicVariables(array $subtopicData): array
    {
        $registry = self::getRegistry();
        $symbolMap = [];

        // 1. Seed with explicit key_variables from subtopic metadata if present
        if (!empty($subtopicData['key_variables']) && \is_array($subtopicData['key_variables'])) {
            foreach ($subtopicData['key_variables'] as $varKey) {
                if (isset($registry[$varKey])) {
                    $item = $registry[$varKey];
                    $symKey = $item['display_symbol'] ?? self::cleanSymbol($item['symbol']);
                    $symbolMap[$symKey] = $item;
                }
            }
        }

        // 2. Process formulas linked to this subtopic
        $formulas = $subtopicData['formulas'] ?? [];
        foreach ($formulas as $fId => $formula) {
            if (!\is_array($formula)) continue;
            $fTitle = $formula['title'] ?? $fId;
            $fEq = $formula['equation'] ?? '';
            $semVars = $formula['semantic_variables'] ?? [];

            foreach ($semVars as $vSym => $vDef) {
                if (!\is_array($vDef)) continue;
                $mapKey = self::resolveMapKey((string)$vSym);
                $cleanSym = self::cleanSymbol((string)$vSym);
                
                if (self::isTrackableVariableKey($mapKey, (string)$vSym)) {
                    if (!isset($symbolMap[$mapKey])) {
                        $vName = $vDef['name'] ?? '';
                        $isGeneric = empty($vName) || \preg_match('/^\\\\?[a-zA-Z\\s]+ Parameter$/i', $vName);

                        if (!$isGeneric) {
                            $symbolMap[$mapKey] = [
                                'symbol' => $vSym,
                                'display_symbol' => $mapKey,
                                'name' => $vDef['name'],
                                'unit' => $vDef['unit'] ?? '',
                                'domain' => $vDef['domain'] ?? 'General Physics',
                                'description' => $vDef['description'] ?? ''
                            ];
                        } else {
                            // Exact symbol matching against registry fallback (only match exact symbol when subscripted)
                            $matchedRegistry = null;
                            $hasSubscript = \str_contains($mapKey, '_');
                            foreach ($registry as $rKey => $rVal) {
                                $rMap = self::resolveMapKey((string)($rVal['symbol'] ?? ''));
                                $rDisp = $rVal['display_symbol'] ?? '';
                                if ($rMap === $mapKey || (!$hasSubscript && ($rDisp === $cleanSym || self::cleanSymbol((string)($rVal['symbol'] ?? '')) === $cleanSym))) {
                                    $matchedRegistry = $rVal;
                                    break;
                                }
                            }

                            if ($matchedRegistry) {
                                $symbolMap[$mapKey] = $matchedRegistry;
                            } else {
                                $symbolMap[$mapKey] = [
                                    'symbol' => $vSym,
                                    'display_symbol' => $mapKey,
                                    'name' => $vDef['name'] ?? $vSym,
                                    'unit' => $vDef['unit'] ?? '',
                                    'domain' => 'General Physics',
                                    'description' => $vDef['description'] ?? ''
                                ];
                            }
                        }
                    }

                    // Attach equation reference with deduplication
                    if (!isset($symbolMap[$mapKey]['equations'])) {
                        $symbolMap[$mapKey]['equations'] = [];
                    }

                    $alreadyAdded = false;
                    foreach ($symbolMap[$mapKey]['equations'] as $existingEq) {
                        if (($existingEq['title'] ?? '') === $fTitle || ($existingEq['equation'] ?? '') === $fEq) {
                            $alreadyAdded = true;
                            break;
                        }
                    }

                    if (!$alreadyAdded && \count($symbolMap[$mapKey]['equations']) < 4) {
                        $symbolMap[$mapKey]['equations'][] = [
                            'id' => $fId,
                            'title' => $fTitle,
                            'equation' => $fEq
                        ];
                    }
                }
            }
        }

        // 3. Scan subtopic content prose for any embedded data-tex symbols (e.g. k, \omega)
        $prose = $subtopicData['content'] ?? '';
        if (!empty($prose)) {
            \preg_match_all('/data-tex=["\']([^"\']+)["\']/i', $prose, $texMatches);
            if (!empty($texMatches[1])) {
                foreach ($texMatches[1] as $tex) {
                    $mapKey = self::resolveMapKey((string)$tex);
                    if (self::isTrackableVariableKey($mapKey, (string)$tex) && !isset($symbolMap[$mapKey])) {
                        $hasSubscript = \str_contains($mapKey, '_');
                        foreach ($registry as $rKey => $rVal) {
                            $rMap = self::resolveMapKey((string)($rVal['symbol'] ?? ''));
                            $rDisp = $rVal['display_symbol'] ?? '';
                            if ($rMap === $mapKey || (!$hasSubscript && $rDisp === $mapKey)) {
                                $symbolMap[$mapKey] = $rVal;
                                break;
                            }
                        }
                    }
                }
            }
        }

        // 4. Fallback: If symbolMap is empty, populate default fundamental mechanics variables
        if (empty($symbolMap)) {
            $defaultKeys = ['v_velocity', 'm_mass', 'F_force', 'p_momentum', 'E_energy', 'a_acceleration', 't_time'];
            foreach ($defaultKeys as $dKey) {
                if (isset($registry[$dKey])) {
                    $item = $registry[$dKey];
                    $symKey = $item['display_symbol'];
                    $symbolMap[$symKey] = $item;
                }
            }
        }

        return $symbolMap;
    }

    /**
     * Build aggregated topic variable payload by scanning subtopics belonging to the specified topic
     */
    public static function buildTopicVariables(string $topicSlug, array $topicData, array $allSubtopics, ?callable $fetchSubtopicFunc = null): array
    {
        $topicSubSlugs = [];

        // 1. Add overview subtopic
        $overviewSlug = $topicSlug . '-overview';
        $topicSubSlugs[$overviewSlug] = true;

        // 2. Add subtopics listed in topic pillars
        $pillars = $topicData['pillars'] ?? [];
        if (\is_string($pillars)) {
            $pillars = \json_decode($pillars, true) ?: [];
        }
        if (!empty($pillars) && \is_array($pillars)) {
            foreach ($pillars as $pillar) {
                if (!empty($pillar['slugs']) && \is_array($pillar['slugs'])) {
                    foreach ($pillar['slugs'] as $sSlug) {
                        $topicSubSlugs[$sSlug] = true;
                    }
                }
            }
        }

        // 3. Add subtopics referencing parent_topic or parents
        foreach ($allSubtopics as $sSlug => $sub) {
            if (!\is_array($sub)) continue;
            $parentTopic = $sub['parent_topic'] ?? '';
            $parents = (array)($sub['parents'] ?? []);
            if ($parentTopic === $topicSlug || \in_array($topicSlug, $parents, true)) {
                $topicSubSlugs[$sSlug] = true;
            }
        }

        // 4. Aggregate variables across all matched topic subtopics
        $topicVariableMap = [];
        foreach (\array_keys($topicSubSlugs) as $sSlug) {
            $subData = null;
            if ($fetchSubtopicFunc !== null) {
                $subData = $fetchSubtopicFunc($sSlug);
            } elseif (isset($allSubtopics[$sSlug]) && \is_array($allSubtopics[$sSlug])) {
                $subData = $allSubtopics[$sSlug];
            }

            if (empty($subData) || !\is_array($subData)) continue;

            $subVars = self::buildSubtopicVariables($subData);
            foreach ($subVars as $sym => $varData) {
                if (!isset($topicVariableMap[$sym])) {
                    $topicVariableMap[$sym] = [
                        'name' => $varData['name'] ?? $sym,
                        'unit' => $varData['unit'] ?? 'dimensionless',
                        'description' => $varData['description'] ?? '',
                        'formulas' => []
                    ];
                }

                if (!empty($varData['equations']) && \is_array($varData['equations'])) {
                    foreach ($varData['equations'] as $eq) {
                        $eqTitle = $eq['title'] ?? '';
                        if (!empty($eqTitle) && \count($topicVariableMap[$sym]['formulas']) < 3 && !\in_array($eqTitle, $topicVariableMap[$sym]['formulas'], true)) {
                            $topicVariableMap[$sym]['formulas'][] = $eqTitle;
                        }
                    }
                }
            }
        }

        return $topicVariableMap;
    }
}
