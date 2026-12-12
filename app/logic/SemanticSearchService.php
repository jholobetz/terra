<?php

namespace app\logic;

use Flight;

class SemanticSearchService
{
    private string $embeddingsPath;
    private string $embeddingsGzPath;
    private string $subtopicsPath;
    private string $subtopicsGzPath;
    private string $queryCachePath;
    private ?array $embeddingsIndex = null;
    private ?array $subtopicsIndex = null;
    private ?array $queryCache = null;
    private ?string $apiKey = null;
    private bool $externalApiDisabled = false;
    private string $embeddingModel = 'gemini-embedding-001';

    public function __construct()
    {
        $this->embeddingsPath = PROJECT_ROOT . '/app/config/physics_embeddings.json';
        $this->embeddingsGzPath = PROJECT_ROOT . '/app/config/physics_embeddings.json.gz';
        $this->subtopicsPath = PROJECT_ROOT . '/app/config/subtopic_embeddings.json';
        $this->subtopicsGzPath = PROJECT_ROOT . '/app/config/subtopic_embeddings.json.gz';
        $this->queryCachePath = PROJECT_ROOT . '/public/cache/embeddings_query_cache.json';

        // Load model from centralized ai_models.json
        $modelsPath = PROJECT_ROOT . '/app/config/ai_models.json';
        if (file_exists($modelsPath)) {
            $models = json_decode(file_get_contents($modelsPath), true) ?: [];
            $this->embeddingModel = $models['embedding'] ?? 'gemini-embedding-001';
        }

        // Load environment variables from .env and OS process environment
        $env = [];
        if (file_exists(PROJECT_ROOT . '/.env')) {
            $parsed = @parse_ini_file(PROJECT_ROOT . '/.env');
            if (is_array($parsed)) {
                $env = $parsed;
            }
        }

        require_once __DIR__ . '/AuthService.php';
        $effectiveAppEnv = AuthService::resolveAppEnv($env['APP_ENV'] ?? null);
        $isProduction = ($effectiveAppEnv === 'production');

        $osApiKey = getenv('GEMINI_API_KEY') ?: (getenv('GEMINI_FREE_API_KEY') ?: ($_ENV['GEMINI_API_KEY'] ?? $_ENV['GEMINI_FREE_API_KEY'] ?? null));
        $this->apiKey = $osApiKey ?: ($env['GEMINI_API_KEY'] ?? $env['GEMINI_FREE_API_KEY'] ?? null);

        $osDisable = getenv('DISABLE_EXTERNAL_EMBEDDING_API');
        $rawDisableFlag = ($osDisable !== false && $osDisable !== '')
            ? $osDisable
            : ($_ENV['DISABLE_EXTERNAL_EMBEDDING_API'] ?? $env['DISABLE_EXTERNAL_EMBEDDING_API'] ?? null);

        if ($rawDisableFlag !== null && $rawDisableFlag !== '') {
            $this->externalApiDisabled = in_array(strtolower((string)$rawDisableFlag), ['1', 'true', 'yes'], true);
        } else {
            // Production defaults to $0.00 live external embedding spend unless explicitly enabled via DISABLE_EXTERNAL_EMBEDDING_API=0
            $this->externalApiDisabled = $isProduction;
        }
    }

    /**
     * Indicates whether outbound live Gemini embedding API calls are disabled.
     */
    public function isExternalApiDisabled(): bool
    {
        return $this->externalApiDisabled;
    }

    /**
     * Lazy-loads the formula vector database into memory.
     */
    public function loadIndex(): ?array
    {
        if ($this->embeddingsIndex !== null) {
            return $this->embeddingsIndex;
        }

        if (file_exists($this->embeddingsGzPath) && function_exists('gzdecode')) {
            $raw = file_get_contents($this->embeddingsGzPath);
            $json = $raw !== false ? gzdecode($raw) : false;
            if ($json !== false) {
                $this->embeddingsIndex = json_decode($json, true);
                return $this->embeddingsIndex;
            }
        }
        if (file_exists($this->embeddingsPath)) {
            $json = file_get_contents($this->embeddingsPath);
            $this->embeddingsIndex = json_decode($json, true);
        }

        return $this->embeddingsIndex;
    }

    /**
     * Lazy-loads the subtopic article vector database into memory.
     */
    public function loadSubtopicIndex(): ?array
    {
        if ($this->subtopicsIndex !== null) {
            return $this->subtopicsIndex;
        }

        if (file_exists($this->subtopicsGzPath) && function_exists('gzdecode')) {
            $raw = file_get_contents($this->subtopicsGzPath);
            $json = $raw !== false ? gzdecode($raw) : false;
            if ($json !== false) {
                $this->subtopicsIndex = json_decode($json, true);
                return $this->subtopicsIndex;
            }
        }
        if (file_exists($this->subtopicsPath)) {
            $json = file_get_contents($this->subtopicsPath);
            $this->subtopicsIndex = json_decode($json, true);
        }

        return $this->subtopicsIndex;
    }

    /**
     * Generates an embedding vector for a query using the centralized Gemini embedding model,
     * backed by a persistent local disk cache (Pillar 5 of docs/cost_governance.md) so repeated
     * queries never incur redundant external API calls.
     */
    public function embedQuery(string $text): ?array
    {
        $normalized = strtolower(trim(preg_replace('/\s+/', ' ', $text)));
        if ($normalized === '' || strlen($normalized) > 500) {
            return null;
        }

        $model = $this->embeddingModel ?: 'gemini-embedding-001';
        $cacheKey = hash('sha256', $model . ':' . $normalized);

        if ($this->queryCache === null) {
            $this->queryCache = [];
            if (file_exists($this->queryCachePath)) {
                $raw = @file_get_contents($this->queryCachePath);
                if ($raw) {
                    $decoded = json_decode($raw, true);
                    if (is_array($decoded)) {
                        $this->queryCache = $decoded;
                    }
                }
            }
        }

        if (isset($this->queryCache[$cacheKey]) && is_array($this->queryCache[$cacheKey])) {
            return $this->queryCache[$cacheKey];
        }

        if ($this->externalApiDisabled || !$this->apiKey) {
            return null;
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:embedContent?key={$this->apiKey}";
        $payload = [
            'model' => "models/{$model}",
            'content' => [
                'parts' => [['text' => $normalized]]
            ]
        ];

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_HTTPHEADER => ["Content-Type: application/json"],
            CURLOPT_TIMEOUT => 8
        ]);

        $res = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);

        if ($code === 200 && $res) {
            $data = json_decode($res, true);
            $values = $data['embedding']['values'] ?? null;
            if (is_array($values) && !empty($values)) {
                // Keep at most 1,000 recent query embeddings in the disk cache
                if (count($this->queryCache) >= 1000) {
                    $this->queryCache = array_slice($this->queryCache, -800, null, true);
                }
                $this->queryCache[$cacheKey] = $values;
                $cacheDir = dirname($this->queryCachePath);
                if (!is_dir($cacheDir)) {
                    @mkdir($cacheDir, 0775, true);
                }
                @file_put_contents($this->queryCachePath, json_encode($this->queryCache), LOCK_EX);
                return $values;
            }
        }

        return null;
    }


    /**
     * Executes dense semantic vector search across all Subtopic Encyclopedia Articles.
     */
    public function searchSubtopics(string $query, int $limit = 8, float $minScore = 0.40): array
    {
        $query = trim($query);
        if (empty($query)) {
            return [];
        }

        $subtopics = $this->loadSubtopicIndex();
        if (empty($subtopics)) {
            return [];
        }

        $queryVector = $this->embedQuery($query);
        if (empty($queryVector)) {
            return [];
        }

        $queryNorm = sqrt(array_sum(array_map(fn($x) => $x * $x, $queryVector)));
        if ($queryNorm <= 0.0) {
            return [];
        }

        $qLen = count($queryVector);
        $scored = [];

        foreach ($subtopics as $slug => $entry) {
            $vec = $entry['vector'] ?? null;
            if (!is_array($vec) || count($vec) !== $qLen) {
                continue;
            }

            // Dot product
            $dot = 0.0;
            $vNormSq = 0.0;
            for ($i = 0; $i < $qLen; $i++) {
                $dot += $queryVector[$i] * $vec[$i];
                $vNormSq += $vec[$i] * $vec[$i];
            }

            $sim = ($vNormSq > 0) ? ($dot / ($queryNorm * sqrt($vNormSq))) : 0.0;

            if ($sim >= $minScore) {
                $scored[] = [
                    'type' => 'subtopic',
                    'slug' => $slug,
                    'title' => $entry['title'] ?? $slug,
                    'domain' => $entry['domain'] ?? 'Physics',
                    'snippet' => $entry['snippet'] ?? '',
                    'url' => '/physics/subtopic/' . $slug,
                    'similarity' => round($sim, 4),
                    'confidence' => round($sim * 100, 1) . '%'
                ];
            }
        }

        usort($scored, fn($a, $b) => $b['similarity'] <=> $a['similarity']);
        return array_slice($scored, 0, $limit);
    }

    /**
     * Computes top N conceptually related subtopics using in-memory vector cosine similarity.
     */
    public function getRelatedSubtopics(string $subtopicSlug, int $limit = 4): array
    {
        $subtopics = $this->loadSubtopicIndex();
        if (empty($subtopics) || !isset($subtopics[$subtopicSlug])) {
            return [];
        }

        $targetVector = $subtopics[$subtopicSlug]['vector'] ?? null;
        if (!is_array($targetVector)) {
            return [];
        }

        $targetNorm = sqrt(array_sum(array_map(fn($x) => $x * $x, $targetVector)));
        if ($targetNorm <= 0.0) {
            return [];
        }

        $vLen = count($targetVector);
        $scored = [];

        foreach ($subtopics as $slug => $entry) {
            if ($slug === $subtopicSlug) continue;
            $vec = $entry['vector'] ?? null;
            if (!is_array($vec) || count($vec) !== $vLen) continue;

            $dot = 0.0;
            $vNormSq = 0.0;
            for ($i = 0; $i < $vLen; $i++) {
                $dot += $targetVector[$i] * $vec[$i];
                $vNormSq += $vec[$i] * $vec[$i];
            }

            $sim = ($vNormSq > 0) ? ($dot / ($targetNorm * sqrt($vNormSq))) : 0.0;

            if ($sim >= 0.55) {
                $scored[] = [
                    'slug' => $slug,
                    'title' => $entry['title'] ?? $slug,
                    'domain' => $entry['domain'] ?? 'Physics',
                    'url' => '/physics/subtopic/' . $slug,
                    'similarity' => round($sim, 4),
                    'confidence' => round($sim * 100, 1) . '%'
                ];
            }
        }

        usort($scored, fn($a, $b) => $b['similarity'] <=> $a['similarity']);
        return array_slice($scored, 0, $limit);
    }

    /**
     * Executes dense semantic vector search (prioritizing Subtopic Articles).
     */
    public function search(string $query, int $limit = 8, float $minScore = 0.40): array
    {
        // 1. First, search Subtopic Articles via Dense Embeddings
        $results = $this->searchSubtopics($query, $limit, $minScore);
        if (!empty($results)) {
            return $results;
        }

        // 2. Fallback to Formula Vectors if subtopics didn't meet score threshold
        $query = trim($query);
        $index = $this->loadIndex();
        if (empty($index)) {
            return [];
        }

        $queryVector = $this->embedQuery($query);
        if (empty($queryVector)) {
            return [];
        }

        $queryNorm = sqrt(array_sum(array_map(fn($x) => $x * $x, $queryVector)));
        if ($queryNorm <= 0.0) {
            return [];
        }

        $qLen = count($queryVector);
        $scored = [];

        foreach ($index as $formulaId => $entry) {
            $vec = $entry['vector'] ?? null;
            if (!is_array($vec) || count($vec) !== $qLen) {
                continue;
            }

            // Dot product
            $dot = 0.0;
            $vNormSq = 0.0;
            for ($i = 0; $i < $qLen; $i++) {
                $dot += $queryVector[$i] * $vec[$i];
                $vNormSq += $vec[$i] * $vec[$i];
            }

            $sim = ($vNormSq > 0) ? ($dot / ($queryNorm * sqrt($vNormSq))) : 0.0;

            if ($sim >= $minScore) {
                $scored[] = [
                    'id' => $formulaId,
                    'entry' => $entry,
                    'similarity' => $sim,
                ];
            }
        }

        // Sort descending by cosine similarity and over-slice slightly so duplicate clones can be collapsed
        usort($scored, fn($a, $b) => $b['similarity'] <=> $a['similarity']);
        $topScored = array_slice($scored, 0, min(50, max($limit * 4, 24)));

        $physicsService = (class_exists('\Flight') && \Flight::has('physicsService'))
            ? \Flight::physicsService()
            : null;

        $hydrated = [];
        $seenFormulaTitles = [];
        $seenFormulaEqs = [];
        foreach ($topScored as $cand) {
            $formulaId = (string)$cand['id'];
            $entry = $cand['entry'];
            $sim = $cand['similarity'];

            $rawTitle = (string)($entry['title'] ?? $formulaId);
            $rawEq = (string)($entry['equation'] ?? '');
            $tKey = $physicsService
                ? $physicsService->normalizeFormulaTitleKey($rawTitle)
                : strtolower(trim((string)preg_replace('/[^a-zA-Z0-9]+/', ' ', $rawTitle)));
            $eKey = $physicsService
                ? $physicsService->normalizeSearchEquationKey($rawEq)
                : preg_replace('/\s+/', '', $rawEq);

            if ($tKey !== '' && isset($seenFormulaTitles[$tKey])) {
                continue;
            }
            if ($eKey !== '' && strlen((string)$eKey) >= 4 && isset($seenFormulaEqs[$eKey])) {
                continue;
            }
            if ($tKey !== '') {
                $seenFormulaTitles[$tKey] = true;
            }
            if ($eKey !== '' && strlen((string)$eKey) >= 4) {
                $seenFormulaEqs[$eKey] = true;
            }

            $subtopics = $physicsService ? $physicsService->getSubtopicsByFormula($formulaId) : [];
            $primarySubtopic = !empty($subtopics) ? $subtopics[0] : null;
            $url = $primarySubtopic
                ? ('/physics/subtopic/' . $primarySubtopic['slug'])
                : ($formulaId !== ''
                    ? ('/physics/equation-explainer?id=' . rawurlencode($formulaId))
                    : ('/physics/equation-explainer?latex=' . urlencode($rawEq)));
            $displayTitle = $primarySubtopic ? $primarySubtopic['title'] : $rawTitle;
            $snippet = $primarySubtopic
                ? ($rawTitle . ' — $$' . $rawEq . '$$')
                : ('$$' . $rawEq . '$$');

            $hydrated[] = [
                'id' => $formulaId,
                'type' => 'formula',
                'title' => $displayTitle,
                'formula_title' => $rawTitle,
                'equation' => $rawEq,
                'snippet' => $snippet,
                'url' => $url,
                'similarity' => round($sim, 4),
                'confidence' => round($sim * 100, 1) . '%'
            ];

            if (count($hydrated) >= $limit) {
                break;
            }
        }

        return $hydrated;
    }
}

