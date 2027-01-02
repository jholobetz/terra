<?php

namespace app\controllers;

use flight\Engine;
use Flight;

require_once PROJECT_ROOT . '/app/logic/AuthService.php';
require_once PROJECT_ROOT . '/app/logic/VariableAggregator.php';

class PhysicsController
{
    protected Engine $app;
    private array $formulaShardMtimes = [];
    private ?array $formulaAliasesCache = null;

    public function __construct(Engine $app)
    {
        $this->app = $app;
    }

    /**
     * Resolves the decoupled PhysicsService container instance.
     */
    private function service()
    {
        return $this->app->physicsService();
    }

    /**
     * Resolves a fresh AuthService instance reflecting current environment and request headers.
     */
    private function authService(): \app\logic\AuthService
    {
        return new \app\logic\AuthService();
    }

    /**
     * Logs internal exceptions in production and returns a sanitized message safe for public JSON responses.
     */
    private function publicErrorMessage(\Throwable $e, string $fallback = 'Internal server error.'): string
    {
        if ($this->authService()->isProduction()) {
            error_log('[PhysicsController] ' . get_class($e) . ': ' . $e->getMessage());
            return $fallback;
        }
        return $e->getMessage();
    }

    /**
     * Evaluates production readiness across MariaDB, writable log/cache directories,
     * and local SymPy CAS runtime availability without spawning subprocesses or leaking paths.
     */
    public function evaluateHealthChecks(): array
    {
        $dbOk = false;
        try {
            $db = $this->app->db();
            if ($db) {
                $probeQueries = [
                    'SELECT 1 FROM formulas LIMIT 1',
                    'SELECT 1 FROM subtopics LIMIT 1',
                    'SELECT 1 FROM topics LIMIT 1',
                ];
                if (method_exists($db, 'runQuery')) {
                    $dbOk = true;
                    foreach ($probeQueries as $q) {
                        if ($db->runQuery($q) === false) {
                            $dbOk = false;
                            break;
                        }
                    }
                } elseif (method_exists($db, 'query')) {
                    $dbOk = true;
                    foreach ($probeQueries as $q) {
                        if ($db->query($q) === false) {
                            $dbOk = false;
                            break;
                        }
                    }
                }
            }
        } catch (\Throwable $e) {
            $dbOk = false;
        }

        $requiredWritableDirs = [
            PROJECT_ROOT . '/app/log',
            PROJECT_ROOT . '/public/cache',
            PROJECT_ROOT . '/public/cache/subtopic',
            PROJECT_ROOT . '/public/cache/topic',
            PROJECT_ROOT . '/public/cache/cas',
        ];
        $storageOk = true;
        foreach ($requiredWritableDirs as $dirPath) {
            if (!is_dir($dirPath)) {
                @mkdir($dirPath, 0775, true);
            }
            if (!is_dir($dirPath) || !is_writable($dirPath)) {
                $storageOk = false;
                break;
            }
        }

        $casScript = is_file(PROJECT_ROOT . '/lib/cas/cas_engine.py')
            ? PROJECT_ROOT . '/lib/cas/cas_engine.py'
            : PROJECT_ROOT . '/scripts/lib/cas_engine.py';
        $casScriptOk = is_file($casScript);

        $venvPython = PROJECT_ROOT . '/.venv/bin/python3';
        $sympyPackages = glob(PROJECT_ROOT . '/.venv/lib/python*/site-packages/sympy/__init__.py') ?: [];
        $pythonOk = is_file($venvPython) && is_executable($venvPython) && !empty($sympyPackages);
        $casOk = $casScriptOk && $pythonOk;

        $allHealthy = $dbOk && $storageOk && $casOk;
        return [
            'status' => $allHealthy ? 'ok' : 'degraded',
            'http_code' => $allHealthy ? 200 : 503,
            'checks' => [
                'database' => $dbOk,
                'storage' => $storageOk,
                'cas_runtime' => $casOk,
            ],
        ];
    }

    /**
     * Zero-leak JSON readiness probe (/healthz and /physics/healthz).
     */
    public function healthz(): void
    {
        if (class_exists('\Tracy\Debugger')) {
            \Tracy\Debugger::$showBar = false;
        }
        if (!headers_sent()) {
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: no-store, no-cache, must-revalidate');
        }
        $report = $this->evaluateHealthChecks();
        $this->app->response()->status((int)$report['http_code']);
        echo json_encode([
            'status' => $report['status'],
            'checks' => $report['checks'],
        ], JSON_UNESCAPED_SLASHES);
    }

    /**
     * Resolves the canonical public base URL (without trailing slash) from app config or environment,
     * never trusting arbitrary Host headers in production to prevent Host-header cache poisoning.
     */
    public function resolveBaseUrl(): string
    {
        $osAppUrl = getenv('APP_URL');
        $candidates = [
            $this->app->get('terra.app_url'),
            ($osAppUrl !== false && $osAppUrl !== '') ? $osAppUrl : null,
            $_SERVER['APP_URL'] ?? null,
            $_SERVER['REDIRECT_APP_URL'] ?? null,
            $_ENV['APP_URL'] ?? null,
            defined('TERRA_CONFIG_APP_URL') ? constant('TERRA_CONFIG_APP_URL') : null,
        ];

        foreach ($candidates as $val) {
            if (is_string($val)) {
                $trimmed = rtrim(trim($val), '/');
                if ($trimmed !== '' && preg_match('#^https?://[a-zA-Z0-9.-]+(?::\d{1,5})?(?:/.*)?$#', $trimmed)) {
                    return $trimmed;
                }
            }
        }

        if (!$this->authService()->isProduction() && $this->authService()->isLocalDevStudio()) {
            $host = trim((string)($_SERVER['HTTP_HOST'] ?? ''));
            if ($host !== '' && preg_match('/^[a-zA-Z0-9.-]+(?::\d{1,5})?$/', $host)) {
                $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
                return "{$scheme}://{$host}";
            }
        }

        if ($this->authService()->isProduction()) {
            return 'https://physicslab.ca';
        }

        return 'http://localhost:8000';
    }

    /**
     * Strips inline SVGs and HTML markup from prose/snippets into a clean plain-text SEO description.
     */
    public function cleanMetaDescription(string $raw, int $maxLen = 165): string
    {
        if ($raw === '') {
            return '';
        }
        $withoutSvg = preg_replace('/<svg\b[^>]*>.*?<\/svg>/is', '', $raw) ?? $raw;
        $plain = html_entity_decode(strip_tags($withoutSvg), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $plain = trim(preg_replace('/\s+/', ' ', $plain) ?? $plain);
        // Clean stray spacing before punctuation left when inline SVGs are removed
        $plain = preg_replace('/\s+([,.;:!?])/', '$1', $plain) ?? $plain;

        if ($plain === '' || mb_strlen($plain, 'UTF-8') <= $maxLen) {
            return $plain;
        }

        $slice = mb_substr($plain, 0, $maxLen - 3, 'UTF-8');
        $lastSpace = mb_strrpos($slice, ' ', 0, 'UTF-8');
        if ($lastSpace !== false && $lastSpace > (int)($maxLen * 0.6)) {
            $slice = mb_substr($slice, 0, $lastSpace, 'UTF-8');
        }
        return rtrim($slice, " \t\n\r\0\x0B,.;:-") . '...';
    }

    /**
     * Determines whether the current request expects a JSON API error response rather than HTML.
     */
    private function isApiOrJsonRequest(): bool
    {
        $url = parse_url($this->app->request()->url ?? '', PHP_URL_PATH) ?: '';
        if (
            strpos($url, '/api/') !== false
            || str_starts_with($url, '/api')
            || ($this->app->request()->ajax ?? false)
        ) {
            return true;
        }
        $accept = strtolower((string)($_SERVER['HTTP_ACCEPT'] ?? ''));
        return str_contains($accept, 'application/json') && !str_contains($accept, 'text/html');
    }

    /**
     * Ensures CSP nonce and security headers are populated on the Flight Response object
     * even for unmatched 404 routes or top-level 500 error handlers.
     */
    private function applySecurityHeaders(): void
    {
        require_once __DIR__ . '/../middlewares/SecurityHeadersMiddleware.php';
        (new \app\middlewares\SecurityHeadersMiddleware($this->app))->before([]);
    }

    /**
     * Branded 404 handler (HTML inside layout.php for browsers; JSON for API endpoints).
     */
    public function renderNotFound(): void
    {
        $this->applySecurityHeaders();

        if ($this->isApiOrJsonRequest()) {
            if (class_exists('\Tracy\Debugger')) {
                \Tracy\Debugger::$showBar = false;
            }
            $payload = json_encode(['error' => 'Endpoint not found.', 'status' => 404], JSON_UNESCAPED_SLASHES);
            $this->app->response()
                ->clearBody()
                ->status(404)
                ->header('Content-Type', 'application/json; charset=utf-8')
                ->write((string)$payload);
            return;
        }

        if (!$this->app->get('flight.views.path')) {
            $this->app->set('flight.views.path', PROJECT_ROOT . '/app/views');
        }

        ob_start();
        try {
            $this->renderWithLayout('physics/error_404', [
                'title' => '404 Not Found',
                'robots' => 'noindex, nofollow',
                'meta_description' => 'The requested page, topic, or equation could not be found.',
            ], null);
            $html = (string)ob_get_clean();
        } catch (\Throwable $e) {
            ob_end_clean();
            $html = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>404 Not Found - Terra</title></head><body><h1>404 — Page Not Found</h1><p><a href="/physics">Return to Physics Lab</a></p></body></html>';
        }

        $this->app->response()
            ->clearBody()
            ->status(404)
            ->header('Content-Type', 'text/html; charset=utf-8')
            ->write($html);
    }

    /**
     * Branded 500 handler with server-side logging, zero stack-trace leakage in production,
     * and a static HTML fallback if layout rendering itself fails.
     */
    public function renderServerError(\Throwable $e, bool $sendImmediately = true): void
    {
        error_log(sprintf(
            '[PhysicsController 500] %s: %s in %s:%d',
            get_class($e),
            $e->getMessage(),
            $e->getFile(),
            $e->getLine()
        ));
        if (class_exists('\Tracy\Debugger') && \Tracy\Debugger::isEnabled()) {
            try {
                \Tracy\Debugger::log($e, \Tracy\Debugger::EXCEPTION);
            } catch (\Throwable $logErr) {
                // Non-fatal if log directory is unavailable
            }
        }

        $this->applySecurityHeaders();

        if ($this->isApiOrJsonRequest()) {
            if (class_exists('\Tracy\Debugger')) {
                \Tracy\Debugger::$showBar = false;
            }
            $payload = json_encode([
                'error' => $this->publicErrorMessage($e, 'Internal server error.'),
                'status' => 500,
            ], JSON_UNESCAPED_SLASHES);
            $this->app->response()
                ->clearBody()
                ->status(500)
                ->header('Content-Type', 'application/json; charset=utf-8')
                ->write((string)$payload);
            if ($sendImmediately) {
                $this->app->response()->send();
            }
            return;
        }

        if (!$this->app->get('flight.views.path')) {
            $this->app->set('flight.views.path', PROJECT_ROOT . '/app/views');
        }

        ob_start();
        try {
            $this->renderWithLayout('physics/error_500', [
                'title' => '500 Server Error',
                'robots' => 'noindex, nofollow',
                'meta_description' => 'An unexpected error occurred while processing this request.',
            ], null);
            $html = (string)ob_get_clean();
        } catch (\Throwable $renderErr) {
            ob_end_clean();
            $html = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>500 Server Error - Terra</title></head><body><h1>500 — Unexpected Server Error</h1><p><a href="/physics">Return to Physics Lab</a></p></body></html>';
        }

        $this->app->response()
            ->clearBody()
            ->status(500)
            ->header('Content-Type', 'text/html; charset=utf-8')
            ->write($html);

        if ($sendImmediately) {
            $this->app->response()->send();
        }
    }

    /**
     * Redirects legacy /favicon.ico requests to /favicon.svg so browsers never trigger 404 logs.
     */
    public function faviconIco(): void
    {
        $this->app->redirect('/favicon.svg', 301);
    }

    /**
     * Serves /robots.txt dynamically parameterized with the configured base app_url.
     */
    public function robotsTxt(): void
    {
        if (class_exists('\Tracy\Debugger')) {
            \Tracy\Debugger::$showBar = false;
        }
        $baseUrl = $this->resolveBaseUrl();
        $lines = [
            'User-agent: *',
            'Allow: /',
            'Disallow: /healthz',
            'Disallow: /physics/healthz',
            'Disallow: /physics/admin',
            'Disallow: /physics/admin/',
            'Disallow: /physics/sync',
            'Disallow: /physics/random',
            'Disallow: /physics/api/',
            '',
            "Sitemap: {$baseUrl}/sitemap.xml",
            '',
        ];
        $this->app->response()
            ->status(200)
            ->header('Content-Type', 'text/plain; charset=utf-8')
            ->header('Cache-Control', 'public, max-age=3600')
            ->write(implode("\n", $lines));
    }

    /**
     * Compiles and caches public/cache/sitemap.xml across all canonical encyclopedia routes,
     * Topic Hubs, Simulations, and Lab Workbenches using the configured base app_url.
     */
    public function buildSitemapXml(bool $force = false): string
    {
        $baseUrl = $this->resolveBaseUrl();
        $cachePath = PROJECT_ROOT . '/public/cache/sitemap.xml';

        $isStale = $force || !file_exists($cachePath);
        if (!$isStale) {
            $cacheMtime = (int)@filemtime($cachePath);
            foreach ([
                PROJECT_ROOT . '/app/config/content/search_index.json',
                PROJECT_ROOT . '/app/config/simulations.json',
                PROJECT_ROOT . '/app/config/.last_sync',
            ] as $depPath) {
                if (file_exists($depPath) && (int)@filemtime($depPath) > $cacheMtime) {
                    $isStale = true;
                    break;
                }
            }
            if (!$isStale) {
                $cachedXml = (string)@file_get_contents($cachePath);
                $expectedRootLoc = '<loc>' . htmlspecialchars($baseUrl . '/', ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</loc>';
                if ($cachedXml !== '' && str_contains($cachedXml, $expectedRootLoc)) {
                    return $cachedXml;
                }
                $isStale = true;
            }
        }

        $svc = $this->service();
        $svc->loadAllShards();
        $content = $svc->getPhysicsContent();

        $paths = [
            '/' => '1.0',
            '/physics/simulations' => '0.8',
            '/physics/lab-tools' => '0.8',
            '/physics/legendre-transformer' => '0.7',
            '/physics/noethers-vault' => '0.7',
            '/physics/correspondence-workspace' => '0.7',
            '/physics/notation-toggle' => '0.7',
            '/physics/anthropic-tuner' => '0.7',
            '/physics/equation-explainer' => '0.8',
            '/physics/universe-graph' => '0.8',
            '/physics/constants' => '0.7',
            '/physics/symbols' => '0.7',
        ];

        $topicSlugs = [];
        foreach ($content['topics'] ?? [] as $tSlug => $tMeta) {
            if (($tMeta['status'] ?? '') === 'draft') {
                continue;
            }
            $topicSlugs[] = (string)$tSlug;
        }
        sort($topicSlugs, SORT_STRING);
        foreach ($topicSlugs as $tSlug) {
            $paths['/physics/topic/' . rawurlencode($tSlug)] = '0.9';
        }

        $simSlugsMap = [];
        foreach (array_keys($content['simulations'] ?? []) as $sSlug) {
            $simSlugsMap[(string)$sSlug] = true;
        }
        $simsConfigPath = PROJECT_ROOT . '/app/config/simulations.json';
        if (file_exists($simsConfigPath)) {
            $simsConfig = json_decode((string)file_get_contents($simsConfigPath), true) ?: [];
            foreach (array_keys($simsConfig) as $sSlug) {
                $simSlugsMap[(string)$sSlug] = true;
            }
        }
        $simSlugs = array_keys($simSlugsMap);
        sort($simSlugs, SORT_STRING);
        foreach ($simSlugs as $sSlug) {
            if ($sSlug !== '') {
                $paths['/physics/simulations/' . rawurlencode($sSlug)] = '0.8';
            }
        }

        $subtopicSlugs = array_keys($content['subtopics'] ?? []);
        if (empty($subtopicSlugs) && !empty($content['search_index'])) {
            $subtopicSlugs = array_keys($content['search_index']);
        }
        sort($subtopicSlugs, SORT_STRING);
        foreach ($subtopicSlugs as $subSlug) {
            $subSlug = (string)$subSlug;
            if ($subSlug === '' || $subSlug === 'maxwell-equations') {
                continue;
            }
            $paths['/physics/subtopic/' . rawurlencode($subSlug)] = '0.7';
        }

        $xmlLines = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ];
        foreach ($paths as $relPath => $priority) {
            $loc = htmlspecialchars($baseUrl . $relPath, ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $xmlLines[] = "  <url><loc>{$loc}</loc><priority>{$priority}</priority></url>";
        }
        $xmlLines[] = '</urlset>';
        $xml = implode("\n", $xmlLines) . "\n";

        $cacheDir = dirname($cachePath);
        if (!is_dir($cacheDir)) {
            @mkdir($cacheDir, 0775, true);
        }
        @file_put_contents($cachePath, $xml, LOCK_EX);

        return $xml;
    }

    /**
     * Serves /sitemap.xml with proper XML headers.
     */
    public function sitemapXml(): void
    {
        if (class_exists('\Tracy\Debugger')) {
            \Tracy\Debugger::$showBar = false;
        }
        $xml = $this->buildSitemapXml(false);
        $this->app->response()
            ->status(200)
            ->header('Content-Type', 'application/xml; charset=utf-8')
            ->header('Cache-Control', 'public, max-age=3600')
            ->write($xml);
    }

    /**
     * Database index synchronization endpoint (Admin / Local Studio Only).
     */
    public function sync(): void
    {
        $auth = Flight::authService();
        if (!$auth->hasRole('admin')) {
            $this->app->response()->status(403);
            echo '403 Forbidden: Admin privileges required.';
            return;
        }

        $this->service()->performSync();
        $syncLock = PROJECT_ROOT . '/app/config/.last_sync';
        touch($syncLock);
        $this->app->redirect('/physics');
    }

    /**
     * Public JSON endpoint serving the search index.
     */
    public function searchIndex(): void
    {
        $path = PROJECT_ROOT . '/app/config/content/search_index.json';
        if (file_exists($path)) {
            $this->app->json(json_decode(file_get_contents($path), true));
        } else {
            $this->app->json([]);
        }
    }

    /**
     * Action redirecting to a randomly selected physics subtopic.
     */
    public function randomSubtopic(): void
    {
        // 1. Try querying database for random subtopic slug
        try {
            $pdo = $this->app->db();
            $stmt = $pdo->query("SELECT slug FROM subtopics ORDER BY RAND() LIMIT 1");
            $slug = $stmt ? $stmt->fetchColumn() : null;

            if ($slug) {
                $this->app->redirect('/physics/subtopic/' . $slug);
                return;
            }
        } catch (\Throwable $e) {
            // DB query uninitialized, fall through to search index
        }

        // 2. Fallback using search index
        try {
            $content = $this->service()->getPhysicsContent();
            $searchIndex = $content['search_index'] ?? [];
            $subtopicSlugs = [];
            foreach ($searchIndex as $item) {
                if (($item['type'] ?? '') === 'subtopic' && !empty($item['slug'])) {
                    $subtopicSlugs[] = $item['slug'];
                }
            }
            if (!empty($subtopicSlugs)) {
                $randomSlug = $subtopicSlugs[array_rand($subtopicSlugs)];
                $this->app->redirect('/physics/subtopic/' . $randomSlug);
                return;
            }
        } catch (\Throwable $e) {
            // Fallback to classical mechanics if all else fails
        }

        $this->app->redirect('/physics/topic/classical-mechanics');
    }

    /**
     * View action rendering physical constants from the single-source-of-truth CODATA 2022 registry (constants.json).
     */
    public function constants()
    {
        $content = $this->service()->getPhysicsContent();
        $constants = $content['constants'] ?? [];

        if (empty($constants)) {
            $notation = $this->service()->getNotation();
            $constants = array_filter($notation, function($item) {
                return ($item['type'] ?? '') === 'constant';
            });
        }

        $this->renderWithLayout('physics/constants', [
            'title' => 'Fundamental Physical Constants',
            'meta_description' => 'NIST CODATA 2022 recommended values for the 24 fundamental physical constants across relativity, quantum mechanics, electromagnetism, and thermodynamics.',
            'constants' => $constants,
            'extra_css' => ['workbench_theme.css', 'constants_reference.css']
        ]);
    }

    public function symbols()
    {
        $content = $this->service()->getPhysicsContent();
        $notation = $this->service()->getNotation();
        $constants = $content['constants'] ?? [];

        // Overlay authoritative CODATA 2022 constants.json onto $notation (single source of truth)
        foreach ($constants as $slug => $c) {
            $existing = $notation[$slug] ?? [];
            $notation[$slug] = array_merge($existing, [
                'symbol' => $c['symbol'] ?? ($existing['symbol'] ?? $slug),
                'name' => $c['name'] ?? ($existing['name'] ?? $slug),
                'type' => 'constant',
                'value' => $c['value'] ?? ($existing['value'] ?? null),
                'unit' => $c['unit'] ?? ($existing['unit'] ?? ''),
                'description' => $c['description'] ?? ($existing['description'] ?? ''),
            ]);
        }

        $searchIndex = $content['search_index'] ?? [];
        $topics = $content['topics'] ?? [];
        
        $this->renderWithLayout('physics/symbols', [
            'title' => 'Symbols & Manifold Lexicon',
            'meta_description' => 'Comprehensive physics notation and symbol reference covering mathematical operators, spacetime tensors, quantum variables, and physical constants.',
            'notation' => $notation,
            'searchIndex' => $searchIndex,
            'topics' => $topics,
            'extra_css' => ['workbench_theme.css', 'symbols_lexicon.css']
        ]);
    }

    /**
     * Deprecated action: redirects legacy Dimensional Solver requests to the Lab Tools hub.
     */
    public function dimensionalSolver()
    {
        \Flight::redirect('/physics/lab-tools', 301);
    }

    /**
     * View action rendering the interactive Multi-Representation Notation Toggle.
     */
    public function notationToggle()
    {
        $this->renderWithLayout('physics/notation_toggle', [
            'title' => 'Multi-Representation Notation Toggle',
            'meta_description' => 'Compare physical laws side-by-side across vector calculus, relativistic tensors, differential forms, Dirac bra-ket, and spinor formalisms.',
            'extra_css' => ['workbench_theme.css', 'analytical_workbenches.css']
        ]);
    }

    /**
     * View action rendering the Symbolic Legendre Transformer.
     */
    public function legendreTransformer()
    {
        $this->renderWithLayout('physics/legendre_transformer', [
            'title' => 'Symbolic Legendre Transformer',
            'meta_description' => 'Compute canonical momenta, velocity Hessian matrices, singular constraints, and Hamiltonians symbolically from Lagrangians via SymPy CAS.',
            'extra_css' => ['workbench_theme.css', 'analytical_workbenches.css']
        ]);
    }

    /**
     * View action rendering the Lab Tools landing page.
     */
    public function labTools()
    {
        $this->renderWithLayout('physics/lab_tools', [
            'title' => 'Lab Tools Hub',
            'meta_description' => 'Interactive computational physics workbenches for symbolic Legendre duality, Noether symmetries, quantum-classical correspondence, and derivation lineage.',
            'extra_css' => ['lab_tools.css']
        ]);
    }

    /**
     * View action rendering the interactive Equation Explainer.
     */
    public function equationExplainer()
    {
        $id = is_string($this->app->request()->query['id'] ?? null) ? $this->app->request()->query['id'] : '';
        $latex = is_string($this->app->request()->query['latex'] ?? null) ? $this->app->request()->query['latex'] : '';
        $subtopicSlug = is_string($this->app->request()->query['subtopic'] ?? null) ? $this->app->request()->query['subtopic'] : '';
        $domain = is_string($this->app->request()->query['domain'] ?? null) ? $this->app->request()->query['domain'] : '';
        
        if (!empty($latex)) {
            $latex = trim($latex, " '\t\n\r\0\x0B\"");
            $quotePos = strpos($latex, "'");
            if ($quotePos !== false && preg_match('/\'\s*(?:\\\\text|\\\\mathrm|\\\\mathbf|[a-zA-Z]{2,})/', substr($latex, $quotePos))) {
                $latex = trim(substr($latex, 0, $quotePos));
            }
        }
        
        $formula = null;
        $subtopics = [];
        $subtopicVariables = [];
        
        if (!empty($id)) {
            $formula = $this->service()->getFormulaWithHierarchy($id);
            if ($formula) {
                $canonicalId = (string)($formula['id'] ?? $id);
                $subtopics = $this->service()->getSubtopicsByFormula($canonicalId);
                if (empty($subtopics) && $canonicalId !== $id) {
                    $subtopics = $this->service()->getSubtopicsByFormula($id);
                }
            }
        }
        
        if (!$formula && !empty($latex) && !$this->service()->isStandaloneSingleSymbol($latex)) {
            $formula = $this->service()->searchFormulaByLatex($latex);
            if ($formula && !empty($formula['id'])) {
                $formula = $this->service()->getFormulaWithHierarchy($formula['id']);
                $subtopics = $this->service()->getSubtopicsByFormula($formula['id']);
            } else if (!$formula) {
                $formula = $this->service()->synthesizeFormulaExplanation($latex);
            }
        }
        if (empty($formula)) {
            $formula = null;
        }
        
        if (!empty($subtopicSlug)) {
            $subtopicData = $this->service()->fetchAndPrepare('subtopics', $subtopicSlug);
            if (!empty($subtopicData)) {
                $subtopicVariables = $subtopicData['variables'] ?? [];
            }
        }
        
        if (($this->app->request()->query['format'] ?? '') === 'json') {
            $this->apiExplain();
            return;
        }

        $currentUser = Flight::authService()->getCurrentUser();
        $isMissingRequestedId = (!empty($id) && empty($latex) && $formula === null);
        if ($isMissingRequestedId) {
            $this->app->response()->status(404);
        }
        $pageTitle = !empty($formula['title'])
            ? ($formula['title'] . ' — Equation Explainer')
            : 'Interactive Equation Explainer';

        $renderData = [
            'title' => $pageTitle,
            'meta_description' => !empty($formula['description'])
                ? $formula['description']
                : (!empty($formula['intuitive_summary'])
                    ? $formula['intuitive_summary']
                    : 'Deconstruct physical equations into constituent variables, SI dimensions, step-by-step derivations, and lineage trees.'),
            'id' => $id,
            'latex' => $latex,
            'formula' => $formula,
            'subtopics' => $subtopics,
            'subtopicSlug' => $subtopicSlug,
            'subtopicVariables' => $subtopicVariables,
            'domain' => $domain,
            'atlas_strata' => $this->buildExplainerAtlasStrata($domain),
            'currentUser' => $currentUser,
            'extra_css' => ['equation_explainer.css']
        ];
        if ($isMissingRequestedId) {
            $renderData['robots'] = 'noindex, follow';
        }

        $this->renderWithLayout('physics/equation_explainer', $renderData);
    }

    /**
     * Assembles the 4-accordion canonical equation & multi-step proof catalog for the Equation Explainer landing atlas
     * (01–03 matching the Homepage's 3 strata + 04 Verified Step-by-Step Derivations).
     */
    private function buildExplainerAtlasStrata(string $requestedDomain = ''): array
    {
        $topicAccents = [
            'classical-mechanics' => 'var(--accent-classical)',
            'electromagnetism' => 'var(--accent-electromagnetism)',
            'fluids-nonlinear' => 'var(--accent-fluids)',
            'thermodynamics-statistical-mechanics' => 'var(--accent-thermodynamics)',
            'quantum-physics' => 'var(--accent-quantum)',
            'condensed-matter' => 'var(--accent-condensed)',
            'standard-model' => 'var(--accent-standard-model)',
            'theoretical-physics' => 'var(--accent-theoretical)',
            'relativity' => 'var(--accent-relativity)',
            'astrophysics' => 'var(--accent-astrophysics)',
            'mathematical-methods' => 'var(--accent-math-methods)',
            'philosophy-of-physics' => 'var(--accent-philosophy)',
        ];

        $topicsRaw = $this->service()->fetchAllData('topics');
        $topicsBySlug = [];
        foreach ($topicsRaw as $t) {
            $s = (string)($t['slug'] ?? '');
            if ($s !== '') {
                $topicsBySlug[$s] = $t;
            }
        }

        $formatItem = function (string $fid, string $fallbackSlug = '') use ($topicsBySlug, $topicAccents): ?array {
            $resolvedId = $this->service()->resolveFormulaId(trim($fid));
            if ($resolvedId === '') {
                return null;
            }
            $f = $this->service()->loadFormula($resolvedId);
            if (!is_array($f) || empty($f['id'])) {
                return null;
            }
            $tex = trim((string)($f['latex_source'] ?? ''));
            if ($tex === '') {
                $eqRaw = trim((string)($f['equation'] ?? ''));
                if ($eqRaw !== '' && !str_starts_with($eqRaw, '<svg')) {
                    $tex = preg_replace('/^(?:\\\\\[|\$\$)|(?:\\\\\]|\$\$)$/', '', $eqRaw) ?? $eqRaw;
                }
            }
            if ($tex === '') {
                return null;
            }

            $catSlug = $fallbackSlug !== '' ? $fallbackSlug : (string)($f['category'] ?? '');
            $domainTitle = !empty($topicsBySlug[$catSlug]['title'])
                ? (string)$topicsBySlug[$catSlug]['title']
                : ucwords(str_replace(['-', '_'], ' ', $catSlug ?: 'Physics'));
            $accent = $topicAccents[$catSlug] ?? 'var(--accent-default, #64ffda)';

            $rawDesc = trim(strip_tags((string)($f['intuitive_summary'] ?? $f['description'] ?? '')));
            // Strip inline LaTeX blocks from 1-line card preview text so plain text reads cleanly alongside the rendered math
            $cleanDesc = trim(preg_replace('/\s+/', ' ', preg_replace('/\$[^$]+\$|\\\\\([\s\S]*?\\\\\)/', '', $rawDesc) ?? $rawDesc) ?? $rawDesc);
            $cleanDesc = preg_replace('/\s+([,.;:!?])/', '$1', $cleanDesc) ?? $cleanDesc;
            $sentences = preg_split('/(?<=[.!?])\s+/', $cleanDesc, 2);
            $summary = mb_strimwidth((string)($sentences[0] ?? $cleanDesc), 0, 145, '...');

            $proofSteps = (!empty($f['derivation_steps']) && is_array($f['derivation_steps']))
                ? count($f['derivation_steps'])
                : 0;

            return [
                'id' => (string)$f['id'],
                'title' => (string)($f['title'] ?? $f['id']),
                'latex' => trim($tex),
                'summary' => $summary,
                'domain_slug' => $catSlug,
                'domain_title' => $domainTitle,
                'accent' => $accent,
                'proof_steps' => $proofSteps,
            ];
        };

        $strataSpec = [
            [
                'num' => '01',
                'tier' => 'Macroscopic & Continuum',
                'title' => 'Classical, Field & Thermal Dynamics',
                'narrative' => 'Variational mechanics, covariant electrodynamics, Navier–Stokes nonlinear flows, and ensemble thermodynamics.',
                'slugs' => ['classical-mechanics', 'electromagnetism', 'fluids-nonlinear', 'thermodynamics-statistical-mechanics'],
                'seed_ids' => [
                    'classical-mechanics' => ['euler-lagrange-equations', 'hamiltons-equations'],
                    'electromagnetism' => ['local-energy-conservation-in-electromagnetism-7fd769fd', 'larmor-formula-aa594928'],
                    'fluids-nonlinear' => ['bernoulli-constant-standard-form-ff90fb4b'],
                    'thermodynamics-statistical-mechanics' => ['carnot-efficiency-factor-47f8b746', 'stefan-boltzmann-law'],
                ],
            ],
            [
                'num' => '02',
                'tier' => 'Microscopic & Gauge',
                'title' => 'Quantum, Subatomic & Condensed Matter',
                'narrative' => 'Hilbert-space wave mechanics, crystalline electronic bands, relativistic Dirac spinors, and Yang–Mills gauge fields.',
                'slugs' => ['quantum-physics', 'condensed-matter', 'standard-model', 'theoretical-physics'],
                'seed_ids' => [
                    'quantum-physics' => ['time-independent-schrodinger-53ae29ae', 'algebraic-uncertainty-bound-9e7e0df3'],
                    'standard-model' => ['dirac-equation-relativistic'],
                    'theoretical-physics' => ['plancks-law'],
                ],
            ],
            [
                'num' => '03',
                'tier' => 'Covariant & Structural',
                'title' => 'Spacetime, Cosmology & Formal Foundations',
                'narrative' => 'Pseudo-Riemannian curvature, Friedmann cosmic expansion, spectral wave operators, and quantum measurement bounds.',
                'slugs' => ['relativity', 'astrophysics', 'mathematical-methods', 'philosophy-of-physics'],
                'seed_ids' => [
                    'relativity' => ['schwarzschild-metric', 'relativistic-energy-momentum-invariant-f61a9ff1'],
                    'astrophysics' => ['jeans-mass-critical-threshold-21a223b3', 'chandrasekhar-limit-88f98df2-31bbfff0-c5efb2d1'],
                    'mathematical-methods' => ['wave-equation-physics-816dc899'],
                ],
            ],
        ];

        $openStratumIdx = 0;
        if ($requestedDomain !== '') {
            foreach ($strataSpec as $idx => $sp) {
                if (in_array($requestedDomain, $sp['slugs'], true)) {
                    $openStratumIdx = $idx;
                    break;
                }
            }
        }

        $builtStrata = [];
        foreach ($strataSpec as $idx => $sp) {
            $items = [];
            $seen = [];
            foreach ($sp['slugs'] as $tSlug) {
                $pickedForTopic = 0;
                $candidates = $sp['seed_ids'][$tSlug] ?? [];
                $topicRow = $topicsBySlug[$tSlug] ?? [];
                $rawFids = $topicRow['formula_ids'] ?? ($topicRow['formula_data'] ?? []);
                $topicFids = is_string($rawFids) ? (json_decode($rawFids, true) ?: []) : (is_array($rawFids) ? $rawFids : []);
                foreach ($topicFids as $tf) {
                    if (is_string($tf) && trim($tf) !== '') {
                        $candidates[] = trim($tf);
                    }
                }

                foreach ($candidates as $candId) {
                    if ($pickedForTopic >= 2) {
                        break;
                    }
                    $item = $formatItem($candId, $tSlug);
                    if ($item && !isset($seen[$item['id']])) {
                        $seen[$item['id']] = true;
                        $items[] = $item;
                        $pickedForTopic++;
                    }
                }
            }

            $peekTitles = array_slice(array_map(static fn(array $it): string => $it['title'], $items), 0, 4);
            $builtStrata[] = [
                'num' => $sp['num'],
                'tier' => $sp['tier'],
                'title' => $sp['title'],
                'narrative' => $sp['narrative'],
                'is_open' => ($idx === $openStratumIdx),
                'peek_summary' => implode(' · ', $peekTitles),
                'items' => $items,
            ];
        }

        // 04: Verified Multi-Step Derivations across diverse domains
        $proofCandidates = [
            ['euler-lagrange-equations-dcda7a85', 'classical-mechanics'],
            ['time-independent-schrodinger-53ae29ae', 'quantum-physics'],
            ['schwarzschild-metric', 'relativity'],
            ['dirac-equation-relativistic', 'standard-model'],
            ['local-energy-conservation-in-electromagnetism-7fd769fd', 'electromagnetism'],
            ['plancks-law', 'thermodynamics-statistical-mechanics'],
            ['exact-gravitational-redshift-factor-schwarzschild-5a0de121', 'relativity'],
            ['bernoulli-constant-standard-form-ff90fb4b', 'fluids-nonlinear'],
            ['virial-theorem', 'astrophysics'],
            ['larmor-formula-aa594928', 'electromagnetism'],
        ];
        $proofItems = [];
        $seenProofs = [];
        foreach ($proofCandidates as [$pId, $pDomain]) {
            if (count($proofItems) >= 8) {
                break;
            }
            $item = $formatItem($pId, $pDomain);
            if ($item && $item['proof_steps'] > 0 && !isset($seenProofs[$item['id']])) {
                $seenProofs[$item['id']] = true;
                $proofItems[] = $item;
            }
        }

        if (!empty($proofItems)) {
            $peekProofs = array_slice(array_map(static fn(array $it): string => $it['title'], $proofItems), 0, 4);
            $builtStrata[] = [
                'num' => '04',
                'tier' => 'Verified Multi-Step Proofs',
                'title' => 'Step-by-Step Derivations',
                'narrative' => 'Canonical identities equipped with sequential, algebraically verified derivation chains from parent axioms.',
                'is_open' => false,
                'peek_summary' => implode(' · ', $peekProofs),
                'items' => $proofItems,
            ];
        }

        return $builtStrata;
    }

    /**
     * REST Action matching user-submitted raw LaTeX or ID to a database formula with full parent/child hierarchy.
     */
    public function apiExplain()
    {
        header('Content-Type: application/json; charset=utf-8');
        
        $id = is_string($this->app->request()->query['id'] ?? null) ? $this->app->request()->query['id'] : '';
        $latex = is_string($this->app->request()->query['latex'] ?? null) ? $this->app->request()->query['latex'] : '';

        if (!empty($latex)) {
            $latex = trim($latex, " '\t\n\r\0\x0B\"");
            $quotePos = strpos($latex, "'");
            if ($quotePos !== false && preg_match('/\'\s*(?:\\\\text|\\\\mathrm|\\\\mathbf|[a-zA-Z]{2,})/', substr($latex, $quotePos))) {
                $latex = trim(substr($latex, 0, $quotePos));
            }
        }

        if (!empty($id)) {
            $formula = $this->service()->getFormulaWithHierarchy($id);
            if ($formula) {
                echo json_encode(['success' => true, 'formula' => $formula]);
                return;
            }
        }
        
        if (empty($latex)) {
            echo json_encode(['success' => false, 'error' => 'No formula ID or LaTeX provided.']);
            return;
        }
        
        $formula = $this->service()->searchFormulaByLatex($latex);
        if ($formula && !empty($formula['id'])) {
            $formula = $this->service()->getFormulaWithHierarchy($formula['id']);
        } else if (!$formula) {
            $formula = $this->service()->synthesizeFormulaExplanation($latex);
        }

        if (empty($formula)) {
            echo json_encode(['success' => false, 'error' => 'Could not analyze or resolve formula.']);
            return;
        }

        echo json_encode(['success' => true, 'formula' => $formula]);
    }

    /**
     * REST Action executing symbolic limit evaluations, series expansions,
     * and dimensional consistency via the local SymPy CAS engine.
     * Hardened with deterministic SHA-256 result caching and per-IP rate limiting.
     */
    public function apiCasEvaluate()
    {
        header('Content-Type: application/json; charset=utf-8');

        $req = $this->app->request();
        $payload = [];

        if ($req->method === 'POST') {
            $rawBody = $req->getBody();
            $decoded = json_decode($rawBody, true);
            if (is_array($decoded)) {
                $payload = $decoded;
            } else {
                $payload = $req->data->getData() ?: [];
            }
        } else {
            $payload = $req->query->getData() ?: [];
        }

        $rawExpr = $payload['latex'] ?? $payload['lagrangian'] ?? $payload['expression'] ?? '';
        if (!is_string($rawExpr) || trim($rawExpr) === '') {
            Flight::response()->status(400);
            echo json_encode(['success' => false, 'error' => 'No mathematical equation or Lagrangian provided.']);
            return;
        }
        $latex = $rawExpr;

        if (strlen($latex) > 2048) {
            Flight::response()->status(400);
            echo json_encode(['success' => false, 'error' => 'Payload exceeds maximum allowed expression length (2048 bytes).']);
            return;
        }

        $casScript = file_exists(PROJECT_ROOT . '/lib/cas/cas_engine.py')
            ? PROJECT_ROOT . '/lib/cas/cas_engine.py'
            : PROJECT_ROOT . '/scripts/lib/cas_engine.py';
        $pythonBin = PROJECT_ROOT . '/.venv/bin/python3';
        if (!file_exists($pythonBin)) {
            $pythonBin = 'python3';
        }

        $allowedModes = ['evaluate', 'legendre', 'dimensions'];
        $rawMode = is_string($payload['mode'] ?? null) ? $payload['mode'] : 'evaluate';
        $mode = in_array($rawMode, $allowedModes, true) ? $rawMode : 'evaluate';

        // Strict mode-aware payload allowlist (prevents arbitrary key injection & unbounded payloads)
        if ($mode === 'legendre') {
            $sanitizeList = static function ($val, string $default): string {
                if (is_array($val)) {
                    $parts = array_filter(array_map(static fn($v) => is_scalar($v) ? trim((string)$v) : '', $val));
                    $str = implode(',', $parts);
                } elseif (is_scalar($val)) {
                    $str = trim((string)$val);
                } else {
                    $str = $default;
                }
                return substr($str !== '' ? $str : $default, 0, 256);
            };
            $casPayload = [
                'mode' => 'legendre',
                'lagrangian' => $latex,
                'coords' => $sanitizeList($payload['coords'] ?? $payload['coord'] ?? 'q', 'q'),
                'velocities' => $sanitizeList($payload['velocities'] ?? $payload['velocity'] ?? 'dq', 'dq'),
                'parameters' => $sanitizeList($payload['parameters'] ?? '', ''),
            ];
        } elseif ($mode === 'dimensions') {
            $customVars = null;
            if (isset($payload['custom_vars']) && is_array($payload['custom_vars'])) {
                $customVars = [];
                foreach (array_slice($payload['custom_vars'], 0, 20, true) as $k => $v) {
                    if (is_string($k) && is_string($v) && strlen($k) <= 32 && strlen($v) <= 128) {
                        $customVars[$k] = $v;
                    }
                }
            }
            $casPayload = [
                'mode' => 'dimensions',
                'latex' => $latex,
            ];
            if (!empty($customVars)) {
                $casPayload['custom_vars'] = $customVars;
            }
        } else {
            $limitVar = (isset($payload['limit_var']) && is_string($payload['limit_var']))
                ? substr(trim($payload['limit_var']), 0, 64)
                : null;
            $limitTo = (isset($payload['limit_to']) && is_scalar($payload['limit_to']))
                ? substr(trim((string)$payload['limit_to']), 0, 64)
                : null;
            $seriesOrder = isset($payload['series_order']) && is_numeric($payload['series_order'])
                ? max(1, min(10, (int)$payload['series_order']))
                : 4;
            $casPayload = [
                'mode' => 'evaluate',
                'latex' => $latex,
                'limit_var' => ($limitVar !== '') ? $limitVar : null,
                'limit_to' => ($limitTo !== '') ? $limitTo : null,
                'series_order' => $seriesOrder,
            ];
        }
        ksort($casPayload);

        $jsonPayload = json_encode($casPayload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        // 1. Check Deterministic SHA-256 CAS Result Cache (<1ms fast path)
        $scriptMtime = file_exists($casScript) ? (int)filemtime($casScript) : 0;
        foreach ([PROJECT_ROOT . '/lib/cas/latex_parser.py', PROJECT_ROOT . '/lib/cas/safe_parse.py'] as $depScript) {
            if (file_exists($depScript)) {
                $scriptMtime = max($scriptMtime, (int)filemtime($depScript));
            }
        }
        $cacheHash = hash('sha256', $jsonPayload . '|' . $scriptMtime);
        $cacheDir = is_writable(PROJECT_ROOT . '/public/cache')
            ? PROJECT_ROOT . '/public/cache/cas'
            : sys_get_temp_dir() . '/terra_cas_cache';
        $cacheFile = $cacheDir . '/' . $cacheHash . '.json';

        $auth = $this->authService();
        // Only authenticated curators/admins may bypass the deterministic CAS cache
        $bypassCache = !empty($payload['nocache']) && $auth->hasRole('curator');
        if (!$bypassCache && file_exists($cacheFile)) {
            $cachedRaw = file_get_contents($cacheFile);
            $cachedResult = json_decode($cachedRaw ?: '', true);
            if (is_array($cachedResult) && !empty($cachedResult['success'])) {
                $cachedResult['cached'] = true;
                echo json_encode($cachedResult);
                return;
            }
        }

        // 2. Per-IP Sliding-Window Rate Limiter on Cold Subprocess Spawns
        $isLocalAdmin = $auth->isLocalDevStudio();
        $maxPerWindow = $isLocalAdmin ? 120 : 20;
        $windowSeconds = 60;
        $clientIp = $auth->resolveClientIp();

        if (!$this->consumeCasRateLimit($clientIp, $maxPerWindow, $windowSeconds)) {
            Flight::response()->status(429);
            echo json_encode([
                'success' => false,
                'error' => 'Rate limit exceeded for live symbolic CAS evaluation. Please wait a moment and try again.'
            ]);
            return;
        }

        // 3. Execute Sandboxed SymPy Subprocess
        $cmd = escapeshellcmd($pythonBin) . ' ' . escapeshellarg($casScript) . ' ' . escapeshellarg($jsonPayload);
        $output = shell_exec($cmd);

        if ($output === null) {
            echo json_encode(['success' => false, 'error' => 'Failed to execute symbolic CAS engine.']);
            return;
        }

        $result = json_decode($output, true);
        if (!$result) {
            $errPayload = ['success' => false, 'error' => 'Invalid response from CAS engine.'];
            if (!$auth->isProduction()) {
                $errPayload['raw_output'] = $output;
            } else {
                error_log('[PhysicsController::apiCasEvaluate] Invalid CAS output: ' . substr((string)$output, 0, 500));
            }
            echo json_encode($errPayload);
            return;
        }

        // Persist valid evaluations in deterministic disk cache under LOCK_EX
        if (!empty($result['success'])) {
            if (!is_dir($cacheDir)) {
                @mkdir($cacheDir, 0775, true);
            }
            @file_put_contents($cacheFile, json_encode($result, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX);
        }

        $result['cached'] = false;
        echo json_encode($result);
    }

    /**
     * Sliding-window rate limiter for expensive API endpoints (stored outside DocumentRoot).
     * Uses flock(LOCK_EX) to prevent race conditions under concurrent HTTP requests.
     */
    public function consumeCasRateLimit(string $clientIp, int $maxRequests, int $windowSeconds, string $scope = 'cas'): bool
    {
        $rlDir = sys_get_temp_dir() . '/terra_cas_ratelimit';
        if (!is_dir($rlDir)) {
            @mkdir($rlDir, 0775, true);
        }

        $bucketKey = ($scope === 'cas') ? $clientIp : ($scope . '|' . $clientIp);
        $bucketFile = $rlDir . '/' . hash('sha256', $bucketKey) . '.json';
        $fp = @fopen($bucketFile, 'c+');
        if ($fp === false) {
            return true;
        }
        if (!flock($fp, LOCK_EX)) {
            fclose($fp);
            return true;
        }

        $now = time();
        $timestamps = [];

        rewind($fp);
        $raw = stream_get_contents($fp);
        if ($raw !== false && $raw !== '') {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $cutoff = $now - $windowSeconds;
                foreach ($decoded as $ts) {
                    if (is_int($ts) && $ts > $cutoff) {
                        $timestamps[] = $ts;
                    }
                }
            }
        }

        if (count($timestamps) >= $maxRequests) {
            flock($fp, LOCK_UN);
            fclose($fp);
            return false;
        }

        $timestamps[] = $now;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($timestamps));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
        return true;
    }

    /**
     * REST Action to define an unregistered LaTeX formula via Gemini AI and save to database.
     */
    public function apiDefineFormula()
    {
        header('Content-Type: application/json; charset=utf-8');
        set_time_limit(120);

        $auth = Flight::authService();
        if (!$auth->hasRole('admin')) {
            $this->app->response()->status(403);
            echo json_encode(['success' => false, 'error' => '403 Forbidden: Admin or Local Studio authority required.']);
            return;
        }

        try {
            $input = json_decode(file_get_contents('php://input'), true);
            $latex = $input['latex'] ?? $this->app->request()->post['latex'] ?? $this->app->request()->query['latex'] ?? '';

            if (empty($latex)) {
                echo json_encode(['success' => false, 'error' => 'No LaTeX equation provided.']);
                return;
            }

            // Run python generator script
            $python = __DIR__ . '/../../.venv/bin/python3';
            if (!file_exists($python)) {
                $python = 'python3';
            }
            $script = __DIR__ . '/../../scripts/maintenance/generate_gemini_formula.py';
            
            $command = [$python, $script, '--latex', $latex];
            $descriptorspec = [
                0 => ["pipe", "r"],
                1 => ["pipe", "w"],
                2 => ["pipe", "w"]
            ];

            $process = proc_open($command, $descriptorspec, $pipes);
            if (!is_resource($process)) {
                echo json_encode(['success' => false, 'error' => 'Failed to initialize process for formula generator.']);
                return;
            }

            fclose($pipes[0]);
            $output = stream_get_contents($pipes[1]);
            fclose($pipes[1]);
            $stderr = stream_get_contents($pipes[2]);
            fclose($pipes[2]);
            $returnCode = proc_close($process);

            if (empty($output)) {
                echo json_encode([
                    'success' => false, 
                    'error' => 'Failed to execute Gemini formula generator script: ' . ($stderr ?: 'Empty output')
                ]);
                return;
            }

            $res = json_decode(trim($output), true);
            if (!$res) {
                echo json_encode([
                    'success' => false, 
                    'error' => 'Invalid response from formula generator: ' . $output . ($stderr ? ' (stderr: ' . $stderr . ')' : '')
                ]);
                return;
            }

            echo json_encode($res);
        } catch (\Throwable $e) {
            echo json_encode([
                'success' => false,
                'error' => 'Server error while defining formula: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * REST Action to load subtopic variables dynamically (for referrer-based overrides).
     */
    public function apiGetSubtopicVariables(string $slug)
    {
        header('Content-Type: application/json; charset=utf-8');
        $subtopic = $this->service()->fetchAndPrepare('subtopics', $slug);
        if ($subtopic) {
            echo json_encode([
                'success' => true,
                'variables' => $subtopic['variables'] ?? []
            ]);
        } else {
            echo json_encode([
                'success' => false,
                'error' => 'Subtopic not found'
            ]);
        }
    }

    /**
     * API action serving high-performance MariaDB FULLTEXT search results.
     */
    public function apiSearch()
    {
        header('Content-Type: application/json; charset=utf-8');
        $query = is_string($_GET['q'] ?? null) ? $_GET['q'] : '';
        $limit = isset($_GET['limit']) && is_numeric($_GET['limit'])
            ? max(1, min(50, (int)$_GET['limit']))
            : 10;
        $type = is_string($_GET['type'] ?? null) ? $_GET['type'] : 'all';
        
        $results = $this->service()->searchContent($query, $limit, $type);
        echo json_encode($results);
    }

    /**
     * Lightweight, TeX-stripped canonical title dictionary for 0ms Cmd+K ghost-text autocomplete.
     */
    public function apiSearchPrefixes(): void
    {
        if (!headers_sent()) {
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: public, max-age=3600');
        }
        $prefixes = $this->service()->getSearchPrefixDictionary();
        echo json_encode(['prefixes' => $prefixes], JSON_UNESCAPED_UNICODE);
    }

    /**
     * API action serving dense vector semantic search powered by Vertex AI text-embedding-004.
     */
    public function apiSemanticSearch()
    {
        header('Content-Type: application/json; charset=utf-8');
        $query = is_string($_GET['q'] ?? null) ? $_GET['q'] : '';
        $limit = isset($_GET['limit']) && is_numeric($_GET['limit'])
            ? max(1, min(50, (int)$_GET['limit']))
            : 10;
        $minScore = isset($_GET['min_score']) && is_numeric($_GET['min_score'])
            ? max(0.0, min(1.0, (float)$_GET['min_score']))
            : 0.40;

        $auth = $this->authService();
        $maxPerWindow = $auth->isLocalDevStudio() ? 120 : 30;
        if (!$this->consumeCasRateLimit($auth->resolveClientIp(), $maxPerWindow, 60, 'semantic_search')) {
            $this->app->response()->status(429);
            echo json_encode([
                'success' => false,
                'error' => 'Rate limit exceeded for semantic search. Please wait a moment and try again.',
                'results' => []
            ]);
            return;
        }

        try {
            $semanticService = Flight::semanticSearchService();
            $results = $semanticService->search($query, $limit, $minScore);
            echo json_encode([
                'success' => true,
                'query' => $query,
                'total' => count($results),
                'results' => $results
            ]);
        } catch (\Throwable $e) {
            $this->app->response()->status(500);
            echo json_encode([
                'success' => false,
                'error' => $this->publicErrorMessage($e, 'Semantic search is temporarily unavailable.'),
                'results' => []
            ]);
        }
    }

    /**
     * API action returning deterministic related subtopics resolved from Git-tracked manifold topology.
     */
    public function apiRelatedSubtopics(string $slug)
    {
        header('Content-Type: application/json; charset=utf-8');
        try {
            $results = $this->service()->getRelatedTopics($slug, 4);
            echo json_encode([
                'success' => true,
                'slug' => $slug,
                'total' => count($results),
                'results' => $results
            ]);
        } catch (\Throwable $e) {
            $this->app->response()->status(500);
            echo json_encode([
                'success' => false,
                'error' => $this->publicErrorMessage($e, 'Could not load related subtopics.'),
                'results' => []
            ]);
        }
    }

    /**
     * API action returning local derivation & lineage subgraph for an equation.
     */
    public function apiFormulaGraph(string $id)
    {
        header('Content-Type: application/json; charset=utf-8');
        try {
            $depth = (int) (Flight::request()->query->depth ?? 2);
            if ($depth < 1) $depth = 1;
            if ($depth > 4) $depth = 4;
            $verifiedParam = strtolower((string) (Flight::request()->query->verified ?? '0'));
            $verifiedOnly = in_array($verifiedParam, ['1', 'true', 'yes'], true);
            require_once __DIR__ . '/../logic/FormulaGraphService.php';
            $subgraph = \app\logic\FormulaGraphService::getFormulaSubgraph($id, $depth, $verifiedOnly);
            echo json_encode([
                'success' => true,
                'data' => $subgraph
            ]);
        } catch (\Throwable $e) {
            $this->app->response()->status(500);
            echo json_encode([
                'success' => false,
                'error' => $this->publicErrorMessage($e, 'Could not load formula derivation graph.')
            ]);
        }
    }

    /**
     * API action finding shortest derivation path between two formulas.
     */
    public function apiFormulaPath()
    {
        header('Content-Type: application/json; charset=utf-8');
        try {
            $start = Flight::request()->query->start ?? '';
            $end = Flight::request()->query->end ?? '';
            if (empty($start) || empty($end)) {
                echo json_encode(['success' => false, 'error' => 'Both start and end parameters required']);
                return;
            }
            require_once __DIR__ . '/../logic/FormulaGraphService.php';
            $path = \app\logic\FormulaGraphService::findDerivationPath($start, $end);
            echo json_encode([
                'success' => true,
                'data' => $path
            ]);
        } catch (\Throwable $e) {
            $this->app->response()->status(500);
            echo json_encode([
                'success' => false,
                'error' => $this->publicErrorMessage($e, 'Could not compute formula derivation path.')
            ]);
        }
    }

    /** @var array{subtopics:int,formulas:int}|null */
    private ?array $cachedCatalogCounts = null;

    /**
     * Single-source live catalog counts (MariaDB primary, latest.json / canonical constants offline fallback).
     *
     * @return array{subtopics:int,formulas:int}
     */
    public function getCatalogCounts(): array
    {
        if ($this->cachedCatalogCounts !== null) {
            return $this->cachedCatalogCounts;
        }

        $totalSubtopics = 1704;
        $totalFormulas = 14571;

        $latestReportPath = PROJECT_ROOT . '/docs/reports/latest.json';
        if (is_file($latestReportPath)) {
            $latest = json_decode((string)@file_get_contents($latestReportPath), true);
            if (is_array($latest)) {
                $repSubs = (int)($latest['knowledge_web']['total_subtopics'] ?? 0);
                $repForms = (int)($latest['mathematical_manifold']['total_formulas'] ?? 0);
                if ($repSubs > 0) {
                    $totalSubtopics = $repSubs;
                }
                if ($repForms > 0) {
                    $totalFormulas = $repForms;
                }
            }
        }

        try {
            $db = $this->app->db();
            if ($db && method_exists($db, 'query')) {
                $subStmt = $db->query('SELECT COUNT(*) FROM subtopics');
                $subCnt = $subStmt ? (int)$subStmt->fetchColumn() : 0;
                if ($subCnt > 0) {
                    $totalSubtopics = $subCnt;
                }
                $fStmt = $db->query('SELECT COUNT(*) FROM formulas');
                $fCnt = $fStmt ? (int)$fStmt->fetchColumn() : 0;
                if ($fCnt > 0) {
                    $totalFormulas = $fCnt;
                }
            }
        } catch (\Throwable $e) {
            // Offline fallback defaults preserved
        }

        $this->cachedCatalogCounts = [
            'subtopics' => $totalSubtopics,
            'formulas' => $totalFormulas,
        ];
        return $this->cachedCatalogCounts;
    }

    /**
     * View action rendering the interactive Physics Universe Knowledge Graph.
     */
    public function universeGraph()
    {
        $counts = $this->getCatalogCounts();
        $formattedFormulas = number_format($counts['formulas']);
        $this->renderWithLayout('physics/universe_graph', [
            'title' => "Physics Universe Graph - Mathematical Lineage & Derivations",
            'meta_description' => "Interactive directed acyclic graph mapping mathematical derivations and foundational axioms across {$formattedFormulas} physics formulas and 12 domains.",
            'total_formulas' => $counts['formulas'],
            'total_subtopics' => $counts['subtopics'],
            'extra_css' => ['universe_graph.css']
        ]);
    }

    /**
     * View action rendering the interactive Noether's Vault (Symmetry-to-Conservation Mapping).
     */
    public function noethersVault()
    {
        $this->renderWithLayout('physics/noethers_vault', [
            'title' => "Noether's Vault - Symmetry & Conservation",
            'meta_description' => "Explore Noether's theorem interactively by perturbing continuous spacetime and U(1) gauge symmetries to observe conserved currents.",
            'extra_css' => ['workbench_theme.css', 'analytical_workbenches.css']
        ]);
    }

    /**
     * View action rendering the interactive Classical-to-Quantum Correspondence Workspace (Pillar D).
     */
    public function correspondenceWorkspace()
    {
        $this->renderWithLayout('physics/correspondence_workspace', [
            'title' => "Correspondence Workspace - Classical vs Quantum Flows",
            'meta_description' => 'Compare quantum wave-packet evolution and Wigner phase-space quasi-probability flows against classical Hamiltonian trajectories.',
            'extra_css' => ['workbench_theme.css', 'analytical_workbenches.css']
        ]);
    }

    /**
     * View action rendering the interactive Anthropic Constant Tuner & Cosmological Scaling Sandbox (Pillar E).
     */
    public function anthropicTuner()
    {
        $this->renderWithLayout('physics/anthropic_tuner', [
            'title' => "Anthropic Constant Tuner & Cosmological Sandbox",
            'meta_description' => 'Vary the fine-structure, gravitational, and Planck constants to test atomic stability, planetary orbits, and stellar fusion boundaries.',
            'extra_css' => ['workbench_theme.css', 'analytical_workbenches.css']
        ]);
    }

    /**
     * Deprecated action: redirects legacy Genealogy Explorer prototype requests to the canonical Universe Graph.
     */
    public function genealogyExplorer()
    {
        \Flight::redirect('/physics/universe-graph', 301);
    }

    /**
     * View action rendering interactive simulations list.
     */
    public function simulations()
    {
        $sims = $this->service()->fetchAllData('simulations');
        $configPath = PROJECT_ROOT . '/app/config/simulations.json';
        $simsConfig = file_exists($configPath) ? (json_decode(file_get_contents($configPath), true) ?: []) : [];

        foreach ($sims as &$s) {
            $sArr = is_object($s) && method_exists($s, 'getData') ? $s->getData() : (array)$s;
            $slug = $sArr['slug'] ?? '';
            if (isset($simsConfig[$slug]) && is_array($simsConfig[$slug])) {
                $cfg = $simsConfig[$slug];
                $sArr = array_merge($sArr, $cfg);
                if (is_string($sArr['equations'] ?? null)) {
                    $sArr['equations'] = json_decode($sArr['equations'], true) ?: [];
                }
                if (empty($sArr['equations']) && !empty($cfg['equations'])) {
                    $sArr['equations'] = $cfg['equations'];
                }
            } elseif (is_string($sArr['equations'] ?? null)) {
                $sArr['equations'] = json_decode($sArr['equations'], true) ?: [];
            }
            $s = $sArr;
        }
        unset($s);

        $this->renderWithLayout('physics/simulations', [
            'title' => 'The Simulations Observatory',
            'meta_description' => '17 interactive numerical physics simulations including a 60fps WebGL2 Kerr black hole raytracer, RK4 chaotic pendula, quantum tunneling, and fluid vortex shedding.',
            'simulations' => $sims,
            'load_mathjax' => true,
            'extra_css' => ['simulations_observatory.css'],
        ]);
    }

    /**
     * View action rendering an individual simulation sandbox page.
     */
    public function viewSimulation(string $slug)
    {
        $data = $this->service()->fetchAndPrepare('simulations', $slug);
        if (is_object($data) && method_exists($data, 'getData')) {
            $data = $data->getData();
        } elseif (!is_array($data)) {
            $data = [];
        }
        $configPath = PROJECT_ROOT . '/app/config/simulations.json';
        $simsConfig = file_exists($configPath) ? (json_decode(file_get_contents($configPath), true) ?: []) : [];
        if (isset($simsConfig[$slug]) && is_array($simsConfig[$slug])) {
            $data = array_merge($data, $simsConfig[$slug]);
        }
        if (empty($data)) {
            $this->renderNotFound();
            return;
        }
        if (isset($data['equations']) && is_string($data['equations'])) {
            $data['equations'] = json_decode($data['equations'], true) ?: [];
        }
        if (isset($data['equation_ids']) && is_string($data['equation_ids'])) {
            $data['equation_ids'] = json_decode($data['equation_ids'], true) ?: [];
        }
        $this->renderWithLayout('physics/simulation_page', array_merge($data, [
            'slug' => $slug,
            'equations' => $data['equations'] ?? [],
            'equation_ids' => $data['equation_ids'] ?? [],
            'primary_formula_id' => $data['primary_formula_id'] ?? '',
            'physics' => $data['physics'] ?? $data['description'] ?? '',
            'meta_description' => $data['description'] ?? '',
            'load_mathjax' => true,
            'extra_css' => ['simulations_observatory.css', 'equations_ledger.css'],
        ]));
    }

    /**
     * View action rendering a comprehensive Topic Hub.
     */
    public function viewTopic(string $slug)
    {
        if (!preg_match('/^[a-z0-9-]+$/', $slug)) {
            $this->renderNotFound();
            return;
        }

        $cachePath = PROJECT_ROOT . "/public/cache/topic/{$slug}.html";
        $isStale = $this->isHubCacheStale($slug, $cachePath);

        // Auto-sync stale hub manifests (local development only; production syncs atomically via cli_sync.php)
        if (!$this->authService()->isProduction() && ($isStale || $this->service()->isPreviewActive())) {
            $manifestPath = PROJECT_ROOT . "/hub_manifests/{$slug}.json";
            if (file_exists($manifestPath)) {
                $manifestData = json_decode(file_get_contents($manifestPath), true);
                if ($manifestData) {
                    try {
                        $this->service()->syncIndividualTopic($slug, $manifestData);
                    } catch (\Throwable $e) {
                        // Non-fatal when running in offline/db-unavailable fallback mode
                    }
                }
            }
        }

        if (file_exists($cachePath) && !$isStale && !$this->service()->isPreviewActive()) {
            if (!headers_sent()) {
                header('Content-Type: text/html; charset=utf-8');
            }
            $html = file_get_contents($cachePath);
            $nonce = $this->app->get('csp_nonce') ?? '';
            echo $this->injectLayoutDynamicTokens($html, $nonce, false);
            return;
        }

        if ($isStale && file_exists($cachePath)) {
            unlink($cachePath);
        }

        $this->service()->loadAllShards();
        $topic = $this->service()->fetchAndPrepare('topics', $slug);
        if (empty($topic)) {
            $this->renderNotFound();
            return;
        }

        $content = $this->service()->getPhysicsContent();
        
        // Load math sprites for dynamic inlining on hub card views
        $sprites = [];
        $spritesPath = PROJECT_ROOT . '/app/config/content/math_sprites.svg';
        if (file_exists($spritesPath)) {
            $spritesContent = file_get_contents($spritesPath);
            preg_match_all('/<path\s+id="([^"]+)"\s+d="([^"]+)"\s*\/?>/', $spritesContent, $matches, PREG_SET_ORDER);
            foreach ($matches as $match) {
                $sprites[$match[1]] = $match[2];
            }
        }

        $inlineSvgFunc = function(string $svg) use ($sprites): string {
            if (empty($svg) || empty($sprites)) return $svg;
            return preg_replace_callback('/<use\s+(?:href|xlink:href)="#(math-path-[a-f0-9]+)"([^>]*)\/?>/i', function($m) use ($sprites) {
                $id = $m[1];
                $attrs = $m[2];
                $d = $sprites[$id] ?? '';
                if ($d) {
                    return '<path id="' . $id . '" d="' . $d . '"' . $attrs . ' />';
                }
                return $m[0];
            }, $svg);
        };

        $wrapVariableTriggers = function(string $html): string {
            if (empty($html)) return $html;
            return preg_replace_callback('/<svg\s+[^>]*data-tex="([^"]+)"[^>]*>.*?<\/svg>/is', function($match) {
                $fullSvg = $match[0];
                $rawTex = $match[1];
                while (strpos($rawTex, '&') !== false) {
                    $prev = $rawTex;
                    $rawTex = html_entity_decode($rawTex, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                    if ($rawTex === $prev) break;
                }
                $tex = trim($rawTex);

                // Reject any math string > 15 chars or containing operators / punctuation / subscripts
                if (strlen($tex) > 15 || strpbrk($tex, "=+-*/^()[]<>:;!,.&~`\"'") !== false) {
                    return $fullSvg;
                }

                // Check allowed TeX macros
                if (preg_match('/\\\\[a-zA-Z]+/i', $tex, $m)) {
                    $cmd = strtolower($m[0]);
                    $allowed = ['\\mathbf', '\\vec', '\\hat', '\\bar', '\\dot', '\\ddot', '\\tilde', '\\mathcal'];
                    if (!in_array($cmd, $allowed)) {
                        return $fullSvg;
                    }
                }

                // Strictly anchored regex matching standalone single-letter variables (e.g. "E", "\mathbf{E}", "q", "\hat{p}")
                if (preg_match('/^\s*(?:\\\\(?:mathbf|vec|hat|mathcal|bar|dot|ddot|tilde))?\\{?([a-zA-Z])\\}?\s*$/i', $tex, $symbolMatch)) {
                    $symbol = $symbolMatch[1];
                    return '<span class="variable-hover-trigger" data-symbol="' . htmlspecialchars($symbol) . '" data-tex="' . htmlspecialchars($match[1]) . '">' . $fullSvg . '</span>';
                }
                return $fullSvg;
            }, $html);
        };

        // Fetch overview subtopic first paragraph for high-signal intro
        $overviewSlug = $slug . '-overview';
        $overviewSub = $this->service()->fetchAndPrepare('subtopics', $overviewSlug);
        $firstParagraph = null;
        if (!empty($overviewSub) && !empty($overviewSub['content'])) {
            if (preg_match('/<p>(.*?)<\/p>/is', $overviewSub['content'], $pMatches)) {
                $firstParagraph = $this->getFirstSentences($pMatches[1], 3);
            }
        }
        $intro = $firstParagraph ?? ($topic['intro'] ?? null);
        $intro = $wrapVariableTriggers($inlineSvgFunc($intro ?? ''));

        // Decode pillars early so we only compile SVG/variable triggers for subtopics in this Topic Hub
        $pillars = !empty($topic['pillars']) ? (is_string($topic['pillars']) ? json_decode($topic['pillars'], true) : $topic['pillars']) : null;
        $targetSlugs = [];
        if (is_array($pillars)) {
            foreach ($pillars as $p) {
                if (!empty($p['slugs']) && is_array($p['slugs'])) {
                    foreach ($p['slugs'] as $s) {
                        $targetSlugs[$s] = true;
                    }
                }
            }
        }

        // Resolve canonical formula ID + raw TeX for Orbital Menu "Dissect Equation" action
        $extractHeroTex = static function (string $rawHeroMath): string {
            if ($rawHeroMath === '') return '';
            if (preg_match('/data-tex="([^"]+)"/i', $rawHeroMath, $m)) {
                $decoded = $m[1];
                while (str_contains($decoded, '&')) {
                    $prev = $decoded;
                    $decoded = html_entity_decode($decoded, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                    if ($decoded === $prev) break;
                }
                return trim($decoded);
            }
            $stripped = trim(strip_tags($rawHeroMath));
            return trim($stripped, "$ \t\n\r\0\x0B");
        };

        $resolveHeroFormulaTarget = function (array $sub, string $subSlug) use ($extractHeroTex): array {
            $heroTex = $extractHeroTex((string)($sub['hero_math'] ?? ''));
            $normHero = $heroTex !== '' ? $this->service()->normalizeLatex($heroTex) : '';
            $fids = is_array($sub['formula_ids'] ?? null) ? $sub['formula_ids'] : [];

            foreach ($fids as $fid) {
                if (!is_string($fid) || trim($fid) === '') continue;
                $loaded = $this->service()->loadFormula($fid);
                if (!$loaded || empty($loaded['id'])) continue;
                $cid = (string)$loaded['id'];
                if ($normHero !== '') {
                    $eqTex = (string)($loaded['latex_source'] ?? $loaded['equation'] ?? '');
                    if ($eqTex !== '' && !str_starts_with(trim($eqTex), '<svg') && $this->service()->normalizeLatex($eqTex) === $normHero) {
                        return ['id' => $cid, 'tex' => $heroTex];
                    }
                    foreach (($loaded['notation_variants'] ?? []) as $nv) {
                        $nvTex = is_array($nv) ? (string)($nv['latex'] ?? '') : (is_string($nv) ? $nv : '');
                        if ($nvTex !== '' && $this->service()->normalizeLatex($nvTex) === $normHero) {
                            return ['id' => $cid, 'tex' => $heroTex];
                        }
                    }
                }
            }

            if ($heroTex !== '' && !$this->service()->isStandaloneSingleSymbol($heroTex)) {
                $byLatex = $this->service()->searchFormulaByLatex($heroTex);
                if ($byLatex && !empty($byLatex['id'])) {
                    $canonHero = $this->service()->canonicalizeLatex($heroTex);
                    $hitMatches = false;
                    $hitEqs = [(string)($byLatex['latex_source'] ?? $byLatex['equation'] ?? '')];
                    foreach (($byLatex['notation_variants'] ?? []) as $nv) {
                        $nvTex = is_array($nv) ? (string)($nv['latex'] ?? '') : (is_string($nv) ? $nv : '');
                        if ($nvTex !== '') {
                            $hitEqs[] = $nvTex;
                        }
                    }
                    foreach ($hitEqs as $hEq) {
                        if ($hEq === '' || str_starts_with(trim($hEq), '<svg')) {
                            continue;
                        }
                        if ($this->service()->normalizeLatex($hEq) === $normHero
                            || ($canonHero !== '' && $canonHero !== '=' && $this->service()->canonicalizeLatex($hEq) === $canonHero)) {
                            $hitMatches = true;
                            break;
                        }
                    }
                    if ($hitMatches) {
                        return ['id' => (string)$byLatex['id'], 'tex' => $heroTex];
                    }
                }
            }

            $slugFormula = $this->service()->loadFormula($subSlug);
            if ($slugFormula && !empty($slugFormula['id'])) {
                $slugEqTex = (string)($slugFormula['latex_source'] ?? $slugFormula['equation'] ?? '');
                if ($normHero === '' || ($slugEqTex !== '' && !str_starts_with(trim($slugEqTex), '<svg') && $this->service()->normalizeLatex($slugEqTex) === $normHero)) {
                    return ['id' => (string)$slugFormula['id'], 'tex' => $heroTex];
                }
            }

            return ['id' => '', 'tex' => $heroTex];
        };

        $extractIntraHubLinks = static function (array $sub, string $selfSlug, array $allowedMap): array {
            $rawHtml = (string)($sub['content'] ?? '');
            if ($rawHtml === '' || empty($allowedMap)) return [];
            $found = [];
            if (preg_match_all('~/physics/subtopic/([a-z0-9-]+)~', $rawHtml, $lm)) {
                foreach ($lm[1] as $cand) {
                    if ($cand !== $selfSlug && isset($allowedMap[$cand])) {
                        $found[$cand] = true;
                        if (count($found) >= 8) break;
                    }
                }
            }
            return array_keys($found);
        };

        // Construct subtopics lookup map for subtopic card details
        $subtopicsMap = [];
        if (!empty($targetSlugs)) {
            foreach ($targetSlugs as $subSlug => $_) {
                $sub = $content['subtopics'][$subSlug] ?? null;
                if (!is_array($sub)) continue;
                $heroTarget = $resolveHeroFormulaTarget($sub, (string)$subSlug);
                $subtopicsMap[$subSlug] = [
                    'title' => $sub['title'] ?? $subSlug,
                    'snippet' => $sub['snippet'] ?? '',
                    'snippet_svg' => $wrapVariableTriggers($inlineSvgFunc($sub['snippet_svg'] ?? '')),
                    'hero_math' => $inlineSvgFunc($sub['hero_math'] ?? ''),
                    'hero_formula_id' => $heroTarget['id'],
                    'hero_tex' => $heroTarget['tex'],
                    'connections' => $extractIntraHubLinks($sub, (string)$subSlug, $targetSlugs),
                ];
            }
        } else {
            foreach ($content['subtopics'] as $subSlug => $sub) {
                if (!is_array($sub)) continue;
                $heroTarget = $resolveHeroFormulaTarget($sub, (string)$subSlug);
                $subtopicsMap[$subSlug] = [
                    'title' => $sub['title'] ?? $subSlug,
                    'snippet' => $sub['snippet'] ?? '',
                    'snippet_svg' => $wrapVariableTriggers($inlineSvgFunc($sub['snippet_svg'] ?? '')),
                    'hero_math' => $inlineSvgFunc($sub['hero_math'] ?? ''),
                    'hero_formula_id' => $heroTarget['id'],
                    'hero_tex' => $heroTarget['tex'],
                ];
            }
        }

        // Map cross-pillar bridge links
        $resolvedBridges = [];
        $topicBridges = !empty($topic['bridges']) ? (is_string($topic['bridges']) ? json_decode($topic['bridges'], true) : $topic['bridges']) : [];
        foreach ($topicBridges as $bridgeKey => $desc) {
            if (isset($content['topics'][$bridgeKey])) {
                $resolvedBridges[] = [
                    'title' => $content['topics'][$bridgeKey]['title'],
                    'slug' => $bridgeKey,
                    'description' => $desc
                ];
            } else {
                $resolvedBridges[] = [
                    'title' => $bridgeKey,
                    'slug' => null,
                    'description' => $desc
                ];
            }
        }

        // Resolve topic-level landmark formula_ids for Key Theoretical Identities drawer
        $topicFormulaIds = !empty($topic['formula_ids']) && is_array($topic['formula_ids'])
            ? $topic['formula_ids']
            : ($content['topics'][$slug]['formula_ids'] ?? []);
        $topicFormulas = [];
        if (is_array($topicFormulaIds)) {
            foreach ($topicFormulaIds as $rawFid) {
                if (!is_string($rawFid) || trim($rawFid) === '') continue;
                $loadedFormula = $this->service()->loadFormula($rawFid);
                if ($loadedFormula && !empty($loadedFormula['id'])) {
                    if (!empty($loadedFormula['equation']) && str_starts_with(trim((string)$loadedFormula['equation']), '<svg')) {
                        $loadedFormula['equation'] = $inlineSvgFunc((string)$loadedFormula['equation']);
                    }
                    $topicFormulas[] = $loadedFormula;
                }
            }
        }

        require_once PROJECT_ROOT . '/app/logic/LabToolsLauncher.php';
        $featuredLab = \app\logic\LabToolsLauncher::resolve($slug . '-overview', $slug);

        // Build topic variable metadata dictionary using unified VariableAggregator scoped to topic subtopics
        $fetchSubtopicFunc = function(string $sSlug) {
            return $this->service()->fetchAndPrepare('subtopics', $sSlug);
        };
        $topicVariableMap = \app\logic\VariableAggregator::buildTopicVariables($slug, $topic, $content['subtopics'] ?? [], $fetchSubtopicFunc);

        $this->renderWithLayout('physics/topic', array_merge($topic, [
            'topic' => $topic,
            'subtopics_map' => $subtopicsMap,
            'pillars' => $pillars,
            'bridges' => $resolvedBridges,
            'formulas' => $topicFormulas,
            'featuredLab' => $featuredLab,
            'intro' => $intro,
            'field' => $topic['field'] ?? null,
            'density' => $topic['density'] ?? null,
            'topicVariableMap' => $topicVariableMap,
            'slug' => $slug,
            'extra_css' => ['topic_constellation.css', 'equations_ledger.css']
        ]), $cachePath);
    }

    /**
     * View action rendering a highly dense Platinum mathematical subtopic.
     */
    public function viewSubtopic(string $slug)
    {
        if (!preg_match('/^[a-z0-9-]+$/', $slug)) {
            $this->renderNotFound();
            return;
        }

        // 1. Canonical alias redirects
        if ($slug === 'maxwell-equations') {
            \Flight::redirect('/physics/subtopic/maxwells-equations', 301);
            return;
        }

        $cachePath = PROJECT_ROOT . "/public/cache/subtopic/{$slug}.html";
        $isStale = $this->isCacheStale($slug, $cachePath);

        if (file_exists($cachePath) && !$isStale && !$this->service()->isPreviewActive()) {
            if (!headers_sent()) {
                header('Content-Type: text/html; charset=utf-8');
            }
            $html = file_get_contents($cachePath);
            $nonce = $this->app->get('csp_nonce') ?? '';
            echo $this->injectLayoutDynamicTokens($html, $nonce, false);
            return;
        }

        if ($isStale && file_exists($cachePath)) {
            unlink($cachePath);
        }

        $subtopic = $this->service()->fetchAndPrepare('subtopics', $slug);
        if (empty($subtopic) || empty($subtopic['title'])) {
            // Check if slug is a notation/symbol reference
            $notation = $this->service()->getNotation();
            if (isset($notation[$slug])) {
                \Flight::redirect('/physics/symbols#' . $slug, 302);
                return;
            }
            $this->renderNotFound();
            return;
        }

        $parents = !empty($subtopic['parents']) ? (is_string($subtopic['parents']) ? (json_decode($subtopic['parents'], true) ?: []) : (array)$subtopic['parents']) : [];
        $breadcrumbs = $this->service()->resolveBreadcrumbs($parents);
        $related = $this->service()->getRelatedTopics($slug, 4);
        $subtopicVariables = \app\logic\VariableAggregator::buildSubtopicVariables($subtopic);

        require_once __DIR__ . '/../logic/LabToolsLauncher.php';
        $hubParentSlug = '';
        if (!empty($breadcrumbs) && is_array($breadcrumbs)) {
            foreach ($breadcrumbs as $crumb) {
                if (isset($crumb['url']) && strpos($crumb['url'], '/physics/topic/') === 0) {
                    $hubParentSlug = str_replace('/physics/topic/', '', (string)$crumb['url']);
                    break;
                }
                if (!empty($crumb['is_multi']) && !empty($crumb['links']) && is_array($crumb['links'])) {
                    foreach ($crumb['links'] as $link) {
                        if (isset($link['url']) && strpos($link['url'], '/physics/topic/') === 0) {
                            $hubParentSlug = str_replace('/physics/topic/', '', (string)$link['url']);
                            break 2;
                        }
                    }
                }
            }
        }
        if ($hubParentSlug === '' && !empty($parents)) {
            $hubParentSlug = is_array($parents) ? (string)reset($parents) : (string)$parents;
        }
        $labLauncher = \app\logic\LabToolsLauncher::resolve($slug, $hubParentSlug);

        $this->renderWithLayout('physics/subtopic', array_merge($subtopic, [
            'slug' => $slug,
            'parents' => $parents,
            'breadcrumbs' => $breadcrumbs,
            'related_topics' => $related,
            'title' => $subtopic['title'],
            'content' => $subtopic['content'],
            'equations' => $subtopic['equations'] ?? [],
            'breakdowns' => $subtopic['breakdowns'] ?? [],
            'formulas' => $subtopic['formulas'] ?? [],
            'subtopicVariables' => $subtopicVariables,
            'labLauncher' => $labLauncher,
            'extra_css' => ['subtopic_editorial.css', 'equations_ledger.css']
        ]), $cachePath);
    }

    /**
     * Render action embedding pages into standard HTML bootstrap templates.
     */
    public function renderWithLayout(string $view, array $data = [], ?string $cachePath = null): void
    {
        $isStudio = $this->authService()->isLocalDevStudio();
        $isPreview = $this->service()->isPreviewActive();
        $isBuildMode = $isStudio && ($this->app->request()->query->build_mode === '1');

        if ($isPreview) {
            $this->service()->loadAllShards();
            $content = $this->service()->getPhysicsContent();
            
            $topicsList = array_map(function($s, $t) {
                $isDraft = ($t['status'] ?? '') === 'draft';
                $title = $isDraft ? '<span class="draft-badge">DRAFT</span> ' . $t['title'] : $t['title'];
                return ['slug' => $s, 'title' => $title];
            }, array_keys($content['topics']), $content['topics']);
            
            $simsList = array_map(function($s, $t) {
                $isDraft = ($t['status'] ?? '') === 'draft';
                $title = $isDraft ? '<span class="draft-badge">DRAFT</span> ' . $t['title'] : $t['title'];
                return ['slug' => $s, 'title' => $title];
            }, array_keys($content['simulations']), $content['simulations']);
        } else {
            try {
                $topicsList = $this->app->db()->fetchAll("SELECT slug, title FROM topics ORDER BY id ASC");
                $simsList = $this->app->db()->fetchAll("SELECT slug, title FROM simulations ORDER BY id ASC");
            } catch (\Throwable $e) {
                $this->service()->loadAllShards();
                $content = $this->service()->getPhysicsContent();
                $topicsList = array_map(function($s, $t) {
                    return ['slug' => $s, 'title' => $t['title'] ?? $s];
                }, array_keys($content['topics'] ?? []), $content['topics'] ?? []);
                $simsList = array_map(function($s, $t) {
                    return ['slug' => $s, 'title' => $t['title'] ?? $s];
                }, array_keys($content['simulations'] ?? []), $content['simulations'] ?? []);
            }
        }

        $menuTopics = [];
        foreach ($topicsList as $topic) {
            $menuTopics[$topic['slug']] = ['title' => $topic['title']];
        }

        $simsOverlayPath = PROJECT_ROOT . '/app/config/simulations.json';
        $simsOverlay = file_exists($simsOverlayPath) ? (json_decode((string)file_get_contents($simsOverlayPath), true) ?: []) : [];
        $menuSimulations = [];
        foreach ($simsList as $sim) {
            $sSlug = (string)$sim['slug'];
            $overrideTitle = (!$isPreview && !empty($simsOverlay[$sSlug]['title'])) ? $simsOverlay[$sSlug]['title'] : $sim['title'];
            $menuSimulations[$sSlug] = ['title' => $overrideTitle];
        }

        $nonce = $this->app->get('csp_nonce') ?? '';

        // Derive SEO metadata, canonical URL, OpenGraph type, and robots directives
        $robots = isset($data['robots'])
            ? (string)$data['robots']
            : ((str_starts_with($view, 'physics/admin/') || str_starts_with($view, 'physics/error_')) ? 'noindex, nofollow' : '');
        $isNoIndex = str_contains($robots, 'noindex');

        $rawDesc = '';
        foreach ([
            $data['meta_description'] ?? null,
            $data['snippet'] ?? null,
            $data['description'] ?? null,
            $data['subtitle'] ?? null,
            $data['intro'] ?? null,
            $data['formula']['description'] ?? null,
            $data['formula']['intuitive_summary'] ?? null,
            $data['formula']['conceptual_definition'] ?? null,
        ] as $descCandidate) {
            if (is_string($descCandidate) && trim($descCandidate) !== '') {
                $rawDesc = $descCandidate;
                break;
            }
        }
        if ($rawDesc === '') {
            $rawDesc = 'Digital physics encyclopedia, mathematical derivation lineage manifold, and interactive simulation laboratory.';
        }
        $metaDescription = $this->cleanMetaDescription($rawDesc, 165);

        $canonicalUrl = '';
        if (!$isNoIndex) {
            if (!empty($data['canonical_path']) && is_string($data['canonical_path'])) {
                $canonicalPath = $data['canonical_path'];
            } elseif ($view === 'physics/subtopic' && !empty($data['slug'])) {
                $canonicalPath = '/physics/subtopic/' . rawurlencode((string)$data['slug']);
            } elseif ($view === 'physics/topic' && !empty($data['slug'])) {
                $canonicalPath = '/physics/topic/' . rawurlencode((string)$data['slug']);
            } elseif ($view === 'physics/simulation_page' && !empty($data['slug'])) {
                $canonicalPath = '/physics/simulations/' . rawurlencode((string)$data['slug']);
            } elseif ($view === 'physics/equation_explainer') {
                $canonicalPath = !empty($data['formula']['id'])
                    ? '/physics/equation-explainer?id=' . rawurlencode((string)$data['formula']['id'])
                    : '/physics/equation-explainer';
            } elseif ($view === 'physics/home') {
                $canonicalPath = '/';
            } else {
                $reqPath = parse_url($this->app->request()->url ?? '/', PHP_URL_PATH) ?: '/';
                $canonicalPath = '/' . ltrim($reqPath, '/');
            }
            $canonicalUrl = $this->resolveBaseUrl() . $canonicalPath;
        }

        $ogType = (string)($data['og_type'] ?? (($view === 'physics/subtopic' || $view === 'physics/equation_explainer') ? 'article' : 'website'));
        $catalogCounts = $this->getCatalogCounts();
        $resolvedSubtopics = (int)($data['total_subtopics'] ?? $catalogCounts['subtopics']);
        $resolvedFormulas = (int)($data['total_formulas'] ?? $catalogCounts['formulas']);

        $viewData = array_merge($data, [
            'nonce' => $nonce,
            'meta_description' => $metaDescription,
            'canonical_url' => $canonicalUrl,
            'og_type' => $ogType,
            'robots' => $robots,
            'total_subtopics' => $resolvedSubtopics,
            'total_formulas' => $resolvedFormulas,
        ]);
        $bodyContent = $this->app->view()->fetch($view, $viewData) ?: '';

        if ($isPreview && !$isBuildMode) {
            $bodyContent .= '
                <div style="position: fixed; bottom: 20px; right: 20px; z-index: 9999;">
                    <form method="post" action="/physics/sync" style="margin: 0;">
                        <button type="submit" class="btn btn-primary" style="cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.3); border-radius: 50px; padding: 12px 24px; display: flex; align-items: center; gap: 8px; background-color: #007bff; color: white; border: none; font-family: sans-serif;">
                            <span>&#8635;</span> <strong>Sync Now</strong>
                        </button>
                    </form>
                </div>';
        }

        $html = $this->app->view()->fetch('physics/layout', array_merge($viewData, [
            'body_content' => $bodyContent,
            'is_preview' => $isPreview && !$isBuildMode,
            'nonce' => $nonce,
            'menu_topics' => $menuTopics,
            'menu_simulations' => $menuSimulations,
            'total_subtopics' => $resolvedSubtopics,
            'total_formulas' => $resolvedFormulas,
        ])) ?: '';

        if ($cachePath && !$isPreview && !$isBuildMode) {
            $dir = dirname($cachePath);
            if (!is_dir($dir)) {
                @mkdir($dir, 0775, true);
            }
            file_put_contents($cachePath, $html, LOCK_EX);
        }

        echo $this->injectLayoutDynamicTokens($html, $nonce, $isPreview && !$isBuildMode);
    }

    /**
     * Injects per-request CSP nonces and the local development studio Admin menu
     * without baking privileged markup into static disk cache files.
     */
    private function injectLayoutDynamicTokens(string $html, string $nonce, bool $isPreview): string
    {
        if ($nonce !== '') {
            $html = preg_replace('/nonce=["\']([a-f0-9]{32})["\']/', 'nonce="' . $nonce . '"', $html);
        }

        $auth = Flight::authService();
        $isDevStudio = $auth && method_exists($auth, 'isLocalDevStudio') && $auth->isLocalDevStudio();

        if (!$isDevStudio) {
            return str_replace('<!-- DEV_STUDIO_NAV_SLOT -->', '', $html);
        }

        $user = $auth->getCurrentUser();
        $currentRole = htmlspecialchars($user->role ?? 'admin');
        $previewToggleUrl = $isPreview ? '?preview=0' : '?preview=1';
        $previewBadge = $isPreview
            ? '<span class="admin-status-pill active">ON</span>'
            : '<span class="admin-status-pill">OFF</span>';

        $roles = ['admin' => 'Admin', 'curator' => 'Curator', 'contributor' => 'Contrib', 'guest' => 'Guest'];
        $roleButtonsHtml = '';
        foreach ($roles as $rKey => $rLabel) {
            $activeClass = ($currentRole === $rKey) ? ' active' : '';
            $roleButtonsHtml .= '<button type="button" class="dev-role-pill' . $activeClass . '" data-dev-role="' . $rKey . '">' . $rLabel . '</button>';
        }

        $reqUrl = parse_url($this->app->request()->url ?? '', PHP_URL_PATH) ?: '';
        $isAdminActive = (bool)preg_match('#^/physics/admin(?:/|$)#', $reqUrl);

        $adminMenuHtml = '
            <div class="dropdown nav-admin-dropdown" id="dev-studio-admin-nav" data-nav-pillar="admin">
                <a href="/physics/admin/assess" class="dropbtn btn btn-admin-studio' . ($isAdminActive ? ' nav-pillar-active' : '') . '" title="Local Developer Studio Controls">
                    Studio <span class="nav-caret">&blacktriangledown;</span>
                </a>
                <div class="dropdown-content dropdown-admin-studio">
                    <div class="mega-section-label">Developer Studio Controls</div>
                    <a href="/physics/admin/assess" class="nav-module-link admin-featured-link' . ($isAdminActive ? ' is-current' : '') . '">
                        <span class="module-title">Assessment &amp; Health Console</span>
                        <span class="module-desc">Live telemetry, ratchets, shard audits &amp; self-healing</span>
                    </a>
                    <form method="post" action="/physics/sync" style="margin: 0;">
                        <button type="submit" class="nav-module-link" style="width: 100%; background: none; border: none; text-align: left; cursor: pointer; font-family: inherit;">
                            <span class="module-title">Sync Shards to MariaDB</span>
                            <span class="module-desc">Synchronize Git JSON shards &amp; search index</span>
                        </button>
                    </form>
                    <a href="' . $previewToggleUrl . '" class="nav-module-link">
                        <span class="module-title" style="display:flex; align-items:center; justify-content:space-between;">
                            <span>Shard Preview Mode</span>
                            ' . $previewBadge . '
                        </span>
                        <span class="module-desc">Toggle live MariaDB vs. offline Git JSON shards</span>
                    </a>
                    <div class="admin-role-switcher-box">
                        <div class="role-switcher-header">
                            <span>Active Studio Role</span>
                            <code id="dev-current-role-badge">' . strtoupper($currentRole) . '</code>
                        </div>
                        <div class="dev-role-pills-row">
                            ' . $roleButtonsHtml . '
                        </div>
                    </div>
                </div>
            </div>';

        return str_replace('<!-- DEV_STUDIO_NAV_SLOT -->', $adminMenuHtml, $html);
    }

    /**
     * Canonical single-source-of-truth flagship formula IDs for the 12 Homepage discipline rows.
     * Both the visually rendered LaTeX on `/` and the Equation Explainer `?id=` link derive from this record.
     */
    public const HOMEPAGE_FLAGSHIP_FORMULAS = [
        'classical-mechanics' => 'euler-lagrange-equations',
        'electromagnetism' => 'ampere-maxwell-law',
        'fluids-nonlinear' => 'hydrodynamic-stability-identity-1-2331b432-0e706a9a',
        'thermodynamics-statistical-mechanics' => 'statistical-entropy-bcb2d134',
        'quantum-physics' => 'time-dependent-schrodinger-equation',
        'condensed-matter' => 'bloch-wavefunction-condensed-c8c165bc',
        'standard-model' => 'standard-model-lagrangian-f2947c97',
        'theoretical-physics' => 'path-integral-7abe0d1c',
        'relativity' => 'einstein-field-equations-cosmological-constant',
        'astrophysics' => 'expansion-clock-26a3aced',
        'mathematical-methods' => 's-matrix-basis-identity-1-b99f66de-20172664',
        'philosophy-of-physics' => 'bell-chsh-inequality-a9d6c165',
    ];

    /**
     * Homepage view action.
     */
    public function index()
    {
        $topics = $this->service()->fetchAllData('topics');
        foreach ($topics as &$topic) {
            $tSlug = (string)($topic['slug'] ?? '');
            $cleanContent = trim(strip_tags($topic['content'] ?? $topic['intro'] ?? ''));
            $sentences = preg_split('/(?<=[.!?])\s+/', $cleanContent, 2);
            $firstSentence = $sentences[0] ?? $cleanContent;
            $topic['description'] = mb_strimwidth($firstSentence, 0, 195, "...");

            $rawPillars = $topic['pillars'] ?? [];
            $pillars = is_string($rawPillars) ? (json_decode($rawPillars, true) ?: []) : (is_array($rawPillars) ? $rawPillars : []);
            $chapterCount = count($pillars);
            $roadmapCount = 0;
            foreach ($pillars as $p) {
                if (!empty($p['slugs']) && is_array($p['slugs'])) {
                    $roadmapCount += count($p['slugs']);
                }
            }
            $topic['chapter_count'] = $chapterCount;
            $topic['roadmap_count'] = $roadmapCount;

            $mappedFid = self::HOMEPAGE_FLAGSHIP_FORMULAS[$tSlug] ?? '';
            if ($mappedFid === '') {
                $rawFids = $topic['formula_ids'] ?? ($topic['formula_data'] ?? []);
                $fids = is_string($rawFids) ? (json_decode($rawFids, true) ?: []) : (is_array($rawFids) ? $rawFids : []);
                foreach ($fids as $cand) {
                    if (is_string($cand) && trim($cand) !== '') {
                        $mappedFid = trim($cand);
                        break;
                    }
                }
            }

            $resolvedFid = $mappedFid !== '' ? $this->service()->resolveFormulaId($mappedFid) : '';
            $loadedFlagship = $resolvedFid !== '' ? $this->service()->loadFormula($resolvedFid) : null;
            if ($loadedFlagship && !empty($loadedFlagship['id'])) {
                $topic['flagship_formula_id'] = (string)$loadedFlagship['id'];
                $eqTex = (string)($loadedFlagship['latex_source'] ?? $loadedFlagship['equation'] ?? '');
                $topic['flagship_equation'] = !str_starts_with(trim($eqTex), '<svg') ? $eqTex : '';
                $topic['flagship_title'] = (string)($loadedFlagship['title'] ?? '');
            } else {
                $topic['flagship_formula_id'] = $resolvedFid;
                $topic['flagship_equation'] = '';
                $topic['flagship_title'] = '';
            }
        }
        unset($topic);

        $counts = $this->getCatalogCounts();
        $totalSubtopics = $counts['subtopics'];
        $totalFormulas = $counts['formulas'];
        $formattedFormulas = number_format($totalFormulas);

        $this->renderWithLayout('physics/home', [
            'title' => 'The Physics Lab',
            'meta_description' => "University-level interactive physics encyclopedia, {$formattedFormulas}-formula mathematical derivation graph, SymPy CAS workbenches, and real-time GPU simulations.",
            'topics' => $topics,
            'total_subtopics' => $totalSubtopics,
            'total_formulas' => $totalFormulas,
            'extra_css' => ['home_atlas.css'],
        ]);
    }

    /**
     * Global layout templates and versioned CSS/JS assets shared across all cached HTML pages.
     * Any update to these files bumps ?v=filemtime URLs in layout.php and invalidates HTML caches.
     */
    private function getSharedLayoutDependencies(): array
    {
        return [
            PROJECT_ROOT . '/app/controllers/PhysicsController.php',
            PROJECT_ROOT . '/app/views/physics/layout.php',
            PROJECT_ROOT . '/app/views/physics/_topic_icons.php',
            PROJECT_ROOT . '/app/config/simulations.json',
            PROJECT_ROOT . '/app/config/content/categories.json',
            PROJECT_ROOT . '/public/css/physics.css',
            PROJECT_ROOT . '/public/img/math_sprites.svg',
            PROJECT_ROOT . '/public/js/mathjax_config.js',
            PROJECT_ROOT . '/public/js/math_prose_formatter.js',
            PROJECT_ROOT . '/public/js/hub_interactions.js',
            PROJECT_ROOT . '/public/js/search_engine.js',
            PROJECT_ROOT . '/public/js/formula_inspector.js',
            PROJECT_ROOT . '/public/js/mathjax_inspector.js',
            PROJECT_ROOT . '/public/js/derivation_accordions.js',
        ];
    }

    private function hasCachedBaseUrlMismatch(string $cachePath): bool
    {
        $head = (string)@file_get_contents($cachePath, false, null, 0, 4096);
        if ($head === '' || !str_contains($head, 'rel="canonical"')) {
            return false;
        }
        $expectedPrefix = 'rel="canonical" href="' . htmlspecialchars($this->resolveBaseUrl() . '/', ENT_QUOTES, 'UTF-8');
        return !str_contains($head, $expectedPrefix);
    }

    /**
     * Returns the modification timestamp of the hex formula shard containing $formulaId.
     */
    private function getFormulaShardMtime(string $formulaId): int
    {
        if ($this->formulaAliasesCache === null) {
            $aliasPath = PROJECT_ROOT . '/app/config/content/formula_aliases.json';
            $this->formulaAliasesCache = file_exists($aliasPath)
                ? (json_decode((string)file_get_contents($aliasPath), true) ?: [])
                : [];
        }
        $resolvedId = (string)($this->formulaAliasesCache[$formulaId] ?? $formulaId);
        $hex = substr(md5($resolvedId), 0, 2);

        if (!array_key_exists($hex, $this->formulaShardMtimes)) {
            $shardPath = PROJECT_ROOT . "/app/config/content/formulas/{$hex}/shard_{$hex}.json";
            $this->formulaShardMtimes[$hex] = file_exists($shardPath) ? (int)filemtime($shardPath) : 0;
        }
        return $this->formulaShardMtimes[$hex];
    }

    private function isHubCacheStale(string $slug, string $cachePath): bool
    {
        if (!file_exists($cachePath)) return true;
        if ($this->hasCachedBaseUrlMismatch($cachePath)) return true;
        $cacheMtime = filemtime($cachePath);

        $hubDependencies = array_merge($this->getSharedLayoutDependencies(), [
            PROJECT_ROOT . '/app/views/physics/topic.php',
            PROJECT_ROOT . '/app/views/physics/_equations_partial.php',
            PROJECT_ROOT . '/public/css/topic_constellation.css',
            PROJECT_ROOT . '/public/css/equations_ledger.css',
            PROJECT_ROOT . '/public/js/topic_constellation.js',
            PROJECT_ROOT . '/app/logic/PhysicsService.php',
            PROJECT_ROOT . '/app/logic/VariableAggregator.php',
            PROJECT_ROOT . '/app/logic/LabToolsLauncher.php',
            PROJECT_ROOT . '/app/config/variable_registry.json',
            PROJECT_ROOT . '/app/config/content/formula_aliases.json',
            PROJECT_ROOT . '/app/config/content/categories.json',
            PROJECT_ROOT . "/app/config/content/topics/{$slug}.json",
            PROJECT_ROOT . "/app/config/content/{$slug}.json",
        ]);
        foreach ($hubDependencies as $depPath) {
            if (file_exists($depPath) && filemtime($depPath) > $cacheMtime) {
                return true;
            }
        }

        $manifestPath = PROJECT_ROOT . "/hub_manifests/{$slug}.json";
        if (!file_exists($manifestPath)) return false;
        return filemtime($manifestPath) > $cacheMtime;
    }

    private function isCacheStale(string $slug, string $cachePath): bool
    {
        if (!file_exists($cachePath)) return true;
        if ($this->hasCachedBaseUrlMismatch($cachePath)) return true;
        $cacheMtime = filemtime($cachePath);

        $subDependencies = array_merge($this->getSharedLayoutDependencies(), [
            PROJECT_ROOT . '/app/views/physics/subtopic.php',
            PROJECT_ROOT . '/public/css/subtopic_editorial.css',
            PROJECT_ROOT . '/public/css/equations_ledger.css',
            PROJECT_ROOT . '/public/js/subtopic_glossary.js',
            PROJECT_ROOT . '/app/views/physics/_equations_partial.php',
            PROJECT_ROOT . '/app/logic/PhysicsService.php',
            PROJECT_ROOT . '/app/logic/VariableAggregator.php',
            PROJECT_ROOT . '/app/logic/LabToolsLauncher.php',
            PROJECT_ROOT . '/app/config/variable_registry.json',
            PROJECT_ROOT . '/app/config/content/constants.json',
            PROJECT_ROOT . '/app/config/content/notation.json',
            PROJECT_ROOT . '/app/config/content/global_slug_registry.json',
            PROJECT_ROOT . '/app/config/content/search_index.json',
        ]);
        foreach ($subDependencies as $depPath) {
            if (file_exists($depPath) && filemtime($depPath) > $cacheMtime) {
                return true;
            }
        }

        $content = $this->service()->getPhysicsContent($slug);
        $shardFile = $content['search_index'][$slug]['s'] ?? null;
        if ($shardFile) {
            $shardPath = PROJECT_ROOT . '/app/config/content/' . $shardFile;
            if (file_exists($shardPath) && filemtime($shardPath) > $cacheMtime) {
                return true;
            }
        }

        // Invalidate subtopic HTML cache whenever any referenced formula's hex shard is updated (e.g. fixlatex / proofs)
        $formulaIds = $content['subtopics'][$slug]['formula_ids'] ?? [];
        if (is_array($formulaIds)) {
            foreach ($formulaIds as $fId) {
                if (is_string($fId) && $fId !== '' && $this->getFormulaShardMtime($fId) > $cacheMtime) {
                    return true;
                }
            }
        }

        return false;
    }

    private function getFirstSentences(string $html, int $count = 3): string
    {
        $len = strlen($html);
        $inTag = false;
        $sentenceCount = 0;
        $endPos = $len;
        
        for ($i = 0; $i < $len; $i++) {
            $char = $html[$i];
            if ($char === '<') {
                $inTag = true;
            } elseif ($char === '>') {
                $inTag = false;
            } elseif (!$inTag) {
                if (in_array($char, ['.', '!', '?'])) {
                    $prevChar = ($i > 0) ? $html[$i-1] : '';
                    $nextChar = ($i < $len - 1) ? $html[$i+1] : '';
                    
                    if (is_numeric($prevChar) || is_numeric($nextChar)) {
                        continue;
                    }
                    
                    if ($i >= 3) {
                        $last3 = substr($html, $i-3, 3);
                        if ($last3 === 'QED' || $last3 === 'e.g' || $last3 === 'i.e') {
                            continue;
                        }
                    }
                    
                    if ($nextChar === '' || ctype_space($nextChar) || $nextChar === '<') {
                        $sentenceCount++;
                        if ($sentenceCount === $count) {
                            $endPos = $i + 1;
                            break;
                        }
                    }
                }
            }
        }
        
        if ($endPos < $len) {
            return rtrim(substr($html, 0, $endPos)) . ' ...';
        }
        return $html;
    }

    /**
     * Pre-renders Topic Hub and Subtopic HTML cache files in-process without requiring
     * a running local HTTP server or curl subprocesses. Preserves 32-char CSP nonce
     * placeholders and <!-- DEV_STUDIO_NAV_SLOT --> markers for dynamic per-request injection.
     *
     * @param bool        $force      Rebuild even when existing cache file is fresh
     * @param array|null  $onlySlugs  Optional allowlist of slugs to warm (for targeted runs/tests)
     * @param callable|null $onProgress Optional callback(int $done, int $total, string $slug, string $status)
     */
    public function warmHtmlCache(bool $force = false, ?array $onlySlugs = null, ?callable $onProgress = null): array
    {
        clearstatcache();
        $this->formulaShardMtimes = [];
        $svc = $this->service();
        $wasPreview = $svc->isPreviewActive();

        $prevGetPreview = $_GET['preview'] ?? null;
        $prevGetBuild = $_GET['build_mode'] ?? null;
        $prevCookiePreview = $_COOKIE['physics_preview'] ?? null;
        $prevAppReqUrl = $this->app->request()->url ?? '';
        $prevFlightReqUrl = \Flight::request()->url ?? '';
        $prevAppReqBase = $this->app->request()->base ?? '/';
        $prevFlightReqBase = \Flight::request()->base ?? '/';

        // Guarantee a valid 32-hex-char nonce placeholder so injectLayoutDynamicTokens() always matches on cache hit
        $currentNonce = (string)($this->app->get('csp_nonce') ?? '');
        if (!preg_match('/^[a-f0-9]{32}$/', $currentNonce)) {
            $this->app->set('csp_nonce', bin2hex(random_bytes(16)));
        }

        // Guarantee Flight view path is configured even in standalone CLI/test Engine instances
        if (!$this->app->get('flight.views.path')) {
            $this->app->set('flight.views.path', PROJECT_ROOT . '/app/views');
        }

        $hubsBuilt = 0;
        $hubsSkipped = 0;
        $subtopicsBuilt = 0;
        $subtopicsSkipped = 0;
        $errors = [];

        try {
            unset($_GET['preview'], $_GET['build_mode'], $_COOKIE['physics_preview']);
            $svc->setPreviewMode(false);
            $this->app->request()->base = '/';
            \Flight::request()->base = '/';

            if ($onlySlugs !== null) {
                foreach ($onlySlugs as $targetSlug) {
                    $svc->getPhysicsContent((string)$targetSlug);
                }
            } else {
                $svc->loadAllShards();
            }
            $content = $svc->getPhysicsContent();

            $hubSlugs = array_keys($content['topics'] ?? []);
            $subSlugs = array_keys($content['subtopics'] ?? []);

            if ($onlySlugs !== null) {
                $allow = array_flip($onlySlugs);
                $hubSlugs = array_values(array_filter($hubSlugs, fn($s) => isset($allow[$s])));
                $subSlugs = array_values(array_filter($subSlugs, fn($s) => isset($allow[$s])));
            }

            $total = count($hubSlugs) + count($subSlugs);
            $done = 0;

            foreach ($hubSlugs as $slug) {
                $done++;
                $cachePath = PROJECT_ROOT . "/public/cache/topic/{$slug}.html";
                if ($force && file_exists($cachePath)) {
                    @unlink($cachePath);
                }
                if (!$force && file_exists($cachePath) && !$this->isHubCacheStale($slug, $cachePath)) {
                    $hubsSkipped++;
                    if ($onProgress) {
                        $onProgress($done, $total, $slug, 'skipped');
                    }
                    continue;
                }

                ob_start();
                try {
                    $targetUrl = "/physics/topic/{$slug}";
                    $this->app->request()->url = $targetUrl;
                    \Flight::request()->url = $targetUrl;
                    $this->viewTopic($slug);
                } catch (\Throwable $e) {
                    $errors[] = "topic/{$slug}: " . $e->getMessage();
                } finally {
                    ob_end_clean();
                }

                if (file_exists($cachePath) && filesize($cachePath) > 0) {
                    $hubsBuilt++;
                    if ($onProgress) {
                        $onProgress($done, $total, $slug, 'built');
                    }
                } else {
                    $errors[] = "topic/{$slug}: cache file was not written";
                    if ($onProgress) {
                        $onProgress($done, $total, $slug, 'error');
                    }
                }
            }

            foreach ($subSlugs as $slug) {
                $done++;
                if ($slug === 'maxwell-equations') {
                    $subtopicsSkipped++;
                    if ($onProgress) {
                        $onProgress($done, $total, $slug, 'skipped');
                    }
                    continue;
                }

                $cachePath = PROJECT_ROOT . "/public/cache/subtopic/{$slug}.html";
                if ($force && file_exists($cachePath)) {
                    @unlink($cachePath);
                }
                if (!$force && file_exists($cachePath) && !$this->isCacheStale($slug, $cachePath)) {
                    $subtopicsSkipped++;
                    if ($onProgress) {
                        $onProgress($done, $total, $slug, 'skipped');
                    }
                    continue;
                }

                ob_start();
                try {
                    $targetUrl = "/physics/subtopic/{$slug}";
                    $this->app->request()->url = $targetUrl;
                    \Flight::request()->url = $targetUrl;
                    $this->viewSubtopic($slug);
                } catch (\Throwable $e) {
                    $errors[] = "subtopic/{$slug}: " . $e->getMessage();
                } finally {
                    ob_end_clean();
                }

                if (file_exists($cachePath) && filesize($cachePath) > 0) {
                    $subtopicsBuilt++;
                    if ($onProgress) {
                        $onProgress($done, $total, $slug, 'built');
                    }
                } else {
                    $errors[] = "subtopic/{$slug}: cache file was not written";
                    if ($onProgress) {
                        $onProgress($done, $total, $slug, 'error');
                    }
                }
            }

            if ($onlySlugs === null) {
                $this->buildSitemapXml($force);
            }
        } finally {
            $svc->setPreviewMode($wasPreview);
            $this->app->request()->url = $prevAppReqUrl;
            \Flight::request()->url = $prevFlightReqUrl;
            $this->app->request()->base = $prevAppReqBase;
            \Flight::request()->base = $prevFlightReqBase;
            if ($prevGetPreview !== null) {
                $_GET['preview'] = $prevGetPreview;
            }
            if ($prevGetBuild !== null) {
                $_GET['build_mode'] = $prevGetBuild;
            }
            if ($prevCookiePreview !== null) {
                $_COOKIE['physics_preview'] = $prevCookiePreview;
            }
        }

        return [
            'hubs_built' => $hubsBuilt,
            'hubs_skipped' => $hubsSkipped,
            'subtopics_built' => $subtopicsBuilt,
            'subtopics_skipped' => $subtopicsSkipped,
            'errors' => $errors,
        ];
    }

    /**
     * Backward-compatible delegation to AdminController and ReviewController.
     */
    public function __call(string $name, array $arguments)
    {
        $admin = $this->app->adminController();
        if (method_exists($admin, $name)) {
            return $admin->$name(...$arguments);
        }

        $review = $this->app->reviewController();
        if (method_exists($review, $name)) {
            return $review->$name(...$arguments);
        }

        throw new \BadMethodCallException("Undefined method PhysicsController::{$name}()");
    }
}


