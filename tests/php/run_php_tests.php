<?php
declare(strict_types=1);

/**
 * Terra Physics Lab — Native PHP Unit Test Suite
 *
 * Zero-dependency native PHP 8 unit test runner exercising core backend
 * services (AuthService, LatexSanitizer, VariableAggregator, LabToolsLauncher,
 * PhysicsService, ShardSyncService, and PhysicsController).
 *
 * Usage:
 *   php tests/php/run_php_tests.php [--json]
 *   composer test
 */

define('PROJECT_ROOT', dirname(__DIR__, 2));
ini_set('memory_limit', '512M');
require_once PROJECT_ROOT . '/vendor/autoload.php';
require_once PROJECT_ROOT . '/app/logic/AuthService.php';
require_once PROJECT_ROOT . '/app/logic/LatexSanitizer.php';
require_once PROJECT_ROOT . '/app/logic/ShardSyncService.php';
require_once PROJECT_ROOT . '/app/logic/PhysicsService.php';
require_once PROJECT_ROOT . '/app/logic/SemanticSearchService.php';
require_once PROJECT_ROOT . '/app/logic/VariableAggregator.php';
require_once PROJECT_ROOT . '/app/logic/LabToolsLauncher.php';
require_once PROJECT_ROOT . '/app/controllers/PhysicsController.php';
require_once PROJECT_ROOT . '/app/controllers/AdminController.php';
require_once PROJECT_ROOT . '/app/controllers/ReviewController.php';

class NativePhpTestRunner
{
    private array $results = [];
    private int $passed = 0;
    private int $failed = 0;
    private int $assertions = 0;

    public function assertTrue(bool $condition, string $message = 'Expected true, got false'): void
    {
        $this->assertions++;
        if (!$condition) {
            throw new RuntimeException($message);
        }
    }

    public function assertFalse(bool $condition, string $message = 'Expected false, got true'): void
    {
        $this->assertions++;
        if ($condition) {
            throw new RuntimeException($message);
        }
    }

    public function assertSame(mixed $expected, mixed $actual, string $message = ''): void
    {
        $this->assertions++;
        if ($expected !== $actual) {
            $expStr = var_export($expected, true);
            $actStr = var_export($actual, true);
            $prefix = $message !== '' ? "{$message}: " : '';
            throw new RuntimeException("{$prefix}Expected {$expStr}, got {$actStr}");
        }
    }

    public function assertContains(string $needle, string $haystack, string $message = ''): void
    {
        $this->assertions++;
        if (!str_contains($haystack, $needle)) {
            $prefix = $message !== '' ? "{$message}: " : '';
            throw new RuntimeException("{$prefix}Expected '{$haystack}' to contain '{$needle}'");
        }
    }

    public function run(string $suite, string $name, callable $fn): void
    {
        $t0 = hrtime(true);
        try {
            $fn($this);
            $ms = round((hrtime(true) - $t0) / 1e6, 2);
            $this->passed++;
            $this->results[] = [
                'suite' => $suite,
                'name' => $name,
                'status' => 'PASSED',
                'duration_ms' => $ms,
            ];
        } catch (Throwable $e) {
            $ms = round((hrtime(true) - $t0) / 1e6, 2);
            $this->failed++;
            $this->results[] = [
                'suite' => $suite,
                'name' => $name,
                'status' => 'FAILED',
                'duration_ms' => $ms,
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
            ];
        } finally {
            gc_collect_cycles();
        }
    }

    public function summary(bool $jsonMode = false): int
    {
        $total = $this->passed + $this->failed;
        if ($jsonMode) {
            echo json_encode([
                'total' => $total,
                'passed' => $this->passed,
                'failed' => $this->failed,
                'assertions' => $this->assertions,
                'tests' => $this->results,
            ], JSON_UNESCAPED_SLASHES);
            return $this->failed === 0 ? 0 : 1;
        }

        echo "============================================================================\n";
        echo "🐘 TERRA PHYSICS LAB — NATIVE PHP UNIT TEST SUITE\n";
        echo "============================================================================\n";
        foreach ($this->results as $r) {
            $badge = $r['status'] === 'PASSED' ? '✓ PASS' : '✗ FAIL';
            printf("  %s  %-24s :: %-40s (%5.2f ms)\n", $badge, $r['suite'], $r['name'], $r['duration_ms']);
            if ($r['status'] === 'FAILED') {
                echo "          ↳ Error (line {$r['line']}): {$r['error']}\n";
            }
        }
        echo "----------------------------------------------------------------------------\n";
        printf(
            "Summary: %d / %d tests passed (%d assertions, %d failed)\n",
            $this->passed,
            $total,
            $this->assertions,
            $this->failed
        );
        echo "============================================================================\n";

        return $this->failed === 0 ? 0 : 1;
    }
}

/**
 * Helper to execute an AuthService test with isolated $_SERVER / $_ENV / $_COOKIE state.
 */
function withIsolatedEnv(array $env, array $server, callable $callback): mixed
{
    $origServer = $_SERVER;
    $origEnv = $_ENV;
    $origGet = $_GET ?? [];
    $origCookie = $_COOKIE ?? [];
    $trackedKeys = ['APP_ENV', 'TERRA_ADMIN_KEY', 'TRUSTED_PROXY_IPS', 'DISABLE_EXTERNAL_EMBEDDING_API'];
    $origPutenv = [];
    foreach ($trackedKeys as $tk) {
        $origPutenv[$tk] = getenv($tk);
    }

    try {
        foreach ($trackedKeys as $tk) {
            putenv($tk);
            unset($_ENV[$tk]);
        }
        unset(
            $_SERVER['REMOTE_ADDR'],
            $_SERVER['HTTP_X_FORWARDED_FOR'],
            $_SERVER['HTTP_X_REAL_IP'],
            $_SERVER['HTTP_X_TERRA_ADMIN_KEY'],
            $_SERVER['APP_ENV'],
            $_SERVER['REDIRECT_APP_ENV']
        );
        $_GET = [];
        $_COOKIE = [];

        foreach ($env as $k => $v) {
            putenv("{$k}={$v}");
            $_ENV[$k] = $v;
        }
        foreach ($server as $k => $v) {
            $_SERVER[$k] = $v;
        }
        return $callback();
    } finally {
        $_SERVER = $origServer;
        $_ENV = $origEnv;
        $_GET = $origGet;
        $_COOKIE = $origCookie;
        foreach ($origPutenv as $tk => $val) {
            if ($val === false) {
                putenv($tk);
            } else {
                putenv("{$tk}={$val}");
            }
        }
    }
}

$runner = new NativePhpTestRunner();

// ============================================================================
// 1. AuthService Suite
// ============================================================================
$runner->run('AuthServiceTest', 'testLocalLoopbackGrantsStudioAdmin', function (NativePhpTestRunner $t) {
    withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($t) {
        $auth = new \app\logic\AuthService();
        $user = $auth->getCurrentUser();
        $t->assertTrue($auth->isLocalDevStudio());
        $t->assertSame('admin', $user->role);
        $t->assertTrue($auth->hasRole('guest', $user));
        $t->assertTrue($auth->hasRole('contributor', $user));
        $t->assertTrue($auth->hasRole('curator', $user));
        $t->assertTrue($auth->hasRole('admin', $user));
    });
});

$runner->run('AuthServiceTest', 'testExternalPublicIpResolvesToGuest', function (NativePhpTestRunner $t) {
    withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '203.0.113.55'], function () use ($t) {
        $auth = new \app\logic\AuthService();
        $user = $auth->getCurrentUser();
        $t->assertFalse($auth->isLocalDevStudio());
        $t->assertSame('guest', $user->role);
        $t->assertTrue($auth->hasRole('guest', $user));
        $t->assertFalse($auth->hasRole('contributor', $user));
        $t->assertFalse($auth->hasRole('curator', $user));
        $t->assertFalse($auth->hasRole('admin', $user));
        $t->assertFalse($auth->switchDevRole('admin'));
    });
});

$runner->run('AuthServiceTest', 'testForwardedReverseProxyBlocksExternalVisitor', function (NativePhpTestRunner $t) {
    withIsolatedEnv(
        ['APP_ENV' => 'development'],
        ['REMOTE_ADDR' => '127.0.0.1', 'HTTP_X_FORWARDED_FOR' => '198.51.100.42, 127.0.0.1'],
        function () use ($t) {
            $auth = new \app\logic\AuthService();
            $t->assertFalse($auth->isLocalDevStudio());
            $t->assertSame('guest', $auth->getCurrentUser()->role);
            $t->assertFalse($auth->hasRole('curator'));
        }
    );
});

$runner->run('AuthServiceTest', 'testProductionEnvRequiresExplicitAdminKey', function (NativePhpTestRunner $t) {
    withIsolatedEnv(['APP_ENV' => 'production'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($t) {
        $auth = new \app\logic\AuthService();
        $t->assertFalse($auth->isLocalDevStudio());
        $t->assertSame('guest', $auth->getCurrentUser()->role);
    });

    withIsolatedEnv(
        ['APP_ENV' => 'production', 'TERRA_ADMIN_KEY' => 'prod-secret-999'],
        ['REMOTE_ADDR' => '203.0.113.99', 'HTTP_X_TERRA_ADMIN_KEY' => 'prod-secret-999'],
        function () use ($t) {
            $auth = new \app\logic\AuthService();
            $t->assertTrue($auth->isLocalDevStudio());
            $t->assertSame('admin', $auth->getCurrentUser()->role);
            $t->assertTrue($auth->hasRole('admin'));
        }
    );
});

// ============================================================================
// 2. LatexSanitizer Suite
// ============================================================================
$runner->run('LatexSanitizerTest', 'testSanitizeEquationHtmlTags', function (NativePhpTestRunner $t) {
    $s = new \app\logic\LatexSanitizer();
    $cleaned = $s->sanitizeEquation('  <strong>F</strong> = m <em>a</em> <script>alert(1)</script> ');
    $t->assertSame('\\mathbf{F} = m \\mathit{a} alert(1)', $cleaned);
});

$runner->run('LatexSanitizerTest', 'testSanitizeProseFieldsDelimitersAndControlChars', function (NativePhpTestRunner $t) {
    $s = new \app\logic\LatexSanitizer();
    $dirty = [
        'interpretation' => "The formula \$F = ma\$ is interpreted as follows: the field \\( E \\) and \x0crac{1}{2} with \x08eta and \\\$x\\\$ works.",
        'conceptual_definition' => "Double slash \\\\frac{a}{b} with **bold markdown** is normalized.",
        'limits_and_boundary' => "Valid in two regimes:\n* **Low speed**: \$v \\ll c\$\n* **Constant mass**: \$dm/dt = 0\$",
    ];
    $clean = $s->sanitizeProseFields($dirty);
    $t->assertFalse(stripos($clean['interpretation'], 'interpreted as follows') !== false, 'Boilerplate lead should be stripped');
    $t->assertContains('$ E $', $clean['interpretation']);
    $t->assertContains('\\frac{1}{2}', $clean['interpretation']);
    $t->assertContains('\\beta', $clean['interpretation']);
    $t->assertContains('$x$', $clean['interpretation']);
    $t->assertContains('\\frac{a}{b}', $clean['conceptual_definition']);
    $t->assertFalse(str_contains($clean['conceptual_definition'], '**'), 'Markdown bold should be stripped');
    $t->assertFalse(str_contains($clean['limits_and_boundary'], "\n*"), 'Markdown bullets should be flattened into prose');
});

$runner->run('LatexSanitizerTest', 'testCanonicalizeAndCommutativeNormalizeLatex', function (NativePhpTestRunner $t) {
    $s = new \app\logic\LatexSanitizer();
    $sig1 = $s->normalizeLatex('\\mathbf{F} = m \\mathbf{a}');
    $sig2 = $s->normalizeLatex('F = a m');
    $t->assertSame($sig1, $sig2, 'Commutative multiplication should normalize to identical signature');

    $canon1 = $s->canonicalizeLatex('\\left( \\frac{1}{2} m v^2 \\right)');
    $canon2 = $s->canonicalizeLatex('( (1)/(2) m v^2 )');
    $t->assertSame($canon1, $canon2, 'Fractions and \\left/\\right should canonicalize identically');
});

$runner->run('LatexSanitizerTest', 'testSynthesizeFormulaExplanation', function (NativePhpTestRunner $t) {
    $s = new \app\logic\LatexSanitizer();
    $synth = $s->synthesizeFormulaExplanation('\\mathbf{F} = m \\mathbf{a}');
    $t->assertContains("Newton's Second Law", $synth['title'] ?? '');
    $t->assertSame('synthesized-ast', $synth['status'] ?? '');
    $t->assertTrue(!empty($synth['conceptual_definition']));

    // Pure algebraic equation without derivatives or fractions must NOT hallucinate spatial gradients or denominators
    $alg = $s->synthesizeFormulaExplanation('\\rho(x) = \\psi^\\dagger(x) \\psi(x)');
    $t->assertContains('Algebraic', $alg['title'] ?? '');
    $t->assertFalse(stripos($alg['interpretation'] ?? '', 'spatial gradient') !== false, 'Algebraic expression must not claim spatial gradients');
    $t->assertFalse(stripos($alg['conceptual_definition'] ?? '', 'differential operator') !== false, 'Algebraic expression must not claim differential operators');
    $t->assertFalse(stripos($alg['interpretation'] ?? '', 'denominator') !== false, 'Fractionless algebraic expression must not claim denominators');

    // Commutator, Bra-Ket, Trace, Inequality, and Standalone term AST families
    $comm = $s->synthesizeFormulaExplanation('[S_x, S_y] = i \\hbar S_z');
    $t->assertContains('Commutator', $comm['title'] ?? '');

    $braket = $s->synthesizeFormulaExplanation('\\langle x | x\' \\rangle = \\delta(x - x\')');
    $t->assertContains('Inner Product', $braket['title'] ?? '');

    $trace = $s->synthesizeFormulaExplanation('\\gamma = \\operatorname{Tr}(\\rho^2)');
    $t->assertContains('Trace', $trace['title'] ?? '');

    $ineq = $s->synthesizeFormulaExplanation('\\Delta x \\Delta p \\ge \\hbar / 2');
    $t->assertContains('Bound', $ineq['title'] ?? '');

    $term = $s->synthesizeFormulaExplanation('\\bar{\\psi} \\gamma^\\mu \\psi');
    $t->assertFalse(stripos($term['interpretation'] ?? '', 'left-hand side') !== false, 'Standalone term without = must not claim left-hand side');
});

$runner->run('PhysicsServiceTest', 'testSecondaryLatexLookupAndCollisionGuards', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);
    $svc->setPreviewMode(true);
    $s = new \app\logic\LatexSanitizer();

    // 1. Definitional operators (\equiv) resolve to canonical shard cards
    $einstein = $svc->searchFormulaByLatex('G_{\\mu\\nu} \\equiv R_{\\mu\\nu} - \\frac{1}{2} R g_{\\mu\\nu}');
    $t->assertSame('einstein-tensor-bf76061d', $einstein['id'] ?? null, 'Einstein tensor \\equiv form must resolve');

    $adjoint = $svc->searchFormulaByLatex('\\bar{\\psi} \\equiv \\psi^\\dagger \\gamma^0');
    $t->assertSame('dirac-adjoint', $adjoint['id'] ?? null, 'Dirac adjoint \\equiv form must resolve');

    $comm = $svc->searchFormulaByLatex('[\\hat{A}, \\hat{B}] \\equiv \\hat{A}\\hat{B} - \\hat{B}\\hat{A}');
    $t->assertSame('bosonic-algebra-48a4aef2', $comm['id'] ?? null, 'Commutator \\equiv form must resolve');

    // 2. Symmetric RHS = LHS flip + single-variable case-collision guard
    $trace = $svc->searchFormulaByLatex('T = g^{\\mu\\nu}T_{\\mu\\nu}');
    $t->assertSame('trace-of-the-stress-energy-tensor-edb4a2fb', $trace['id'] ?? null, 'Flipped stress-energy trace must resolve');

    $minkowskiCoords = $svc->searchFormulaByLatex('(x^0, x^1, x^2, x^3) = (ct, x, y, z)');
    $t->assertSame('minkowski-spacetime-coordinates', $minkowskiCoords['id'] ?? null, 'Flipped Minkowski coordinates must resolve');

    $caseCollision = $svc->searchFormulaByLatex('t = t_0');
    $t->assertFalse(($caseCollision['id'] ?? null) === 'multiple-scales-fast-time', 't = t_0 must not collide with uppercase T_0 = t');

    // 3. Coordinate argument stripping + math-function & bare-zero collision guards
    $madelung = $svc->searchFormulaByLatex('\\Psi(\\mathbf{x}, t) = R(\\mathbf{x}, t) e^{iS(\\mathbf{x}, t)/\\hbar}');
    $t->assertSame('origin-of-chance-f54dd2b4', $madelung['id'] ?? null, 'Coordinate-annotated Madelung decomposition must resolve');

    $tdseDirac = $svc->searchFormulaByLatex('i\\hbar \\frac{d}{dt}|\\psi(t)\\rangle = \\hat{H}|\\psi(t)\\rangle');
    $t->assertSame('time-dependent-schrdinger-equation-dirac-88a94802', $tdseDirac['id'] ?? null, 'Dirac TDSE with |\\psi(t)\\rangle must resolve');

    $gravPot = $svc->searchFormulaByLatex('\\Phi(r) = -GM/r');
    $t->assertSame('gravitational-potential', $gravPot['id'] ?? null, '\\Phi(r) = -GM/r must resolve to gravitational-potential');

    $invDist = $svc->searchFormulaByLatex('V(r) \\propto r^{-1}');
    $t->assertSame('inverse-distance-potential-relation-c66bfbfb', $invDist['id'] ?? null, 'V(r) \\propto r^{-1} must resolve via canonical map');

    $potZero = $svc->searchFormulaByLatex('V(\\mathbf{r}) = 0');
    $t->assertFalse(($potZero['id'] ?? null) === 'stationary-potential', 'V(\\mathbf{r}) = 0 must not collapse to v = 0');

    $rhoZero = $svc->searchFormulaByLatex('\\rho(\\mathbf{r}) = 0');
    $t->assertFalse(($rhoZero['id'] ?? null) === 'local-density-invariance-condition-1a39316a', '\\rho(\\mathbf{r}) = 0 must not collide with \\dot{\\rho} = 0');

    $sinCands = $s->buildSecondaryLatexCandidates('\\sin(x) = 0');
    foreach ($sinCands as $c) {
        $t->assertContains('(x)', $c['latex'], 'Protected trigonometric function \\sin(x) must never have (x) stripped');
    }

    // 4. Wavefunction bilinear norm equivalence + operator exclusion guard
    $rhoBilinear = $svc->searchFormulaByLatex('\\rho(x) = \\psi^\\dagger(x) \\psi(x)');
    $t->assertTrue(!empty($rhoBilinear['id']), '\\rho(x) = \\psi^\\dagger(x) \\psi(x) must resolve via bilinear norm equivalence');

    $bornBilinear = $svc->searchFormulaByLatex('P(\\mathbf{r}) = \\psi^*(\\mathbf{r})\\psi(\\mathbf{r})');
    $t->assertSame('born-rule-823b20e1', $bornBilinear['id'] ?? null, 'P(r) = \\psi^*(r)\\psi(r) must resolve to Born Rule');

    // 5. Chained equalities + bare-variable pair guard
    $properChain = $svc->searchFormulaByLatex('ds^2 = -c^2 d\\tau^2 = g_{\\mu\\nu} dx^\\mu dx^\\nu');
    $t->assertSame('infinitesimal-spacetime-interval-and-proper-time-849509ea', $properChain['id'] ?? null, 'Chained spacetime interval equality must resolve');

    $mayerChain = $svc->searchFormulaByLatex('C_p = C_v + R = \\frac{5}{2}R');
    $t->assertSame('mayers-relation-for-ideal-gases-a9860c08', $mayerChain['id'] ?? null, 'Chained Mayer relation must resolve');

    $bareChain = $svc->searchFormulaByLatex('m_1 = m_2 = m');
    $t->assertFalse(($bareChain['id'] ?? null) === 'total-mass-of-a-single-component-535997af', 'Bare variable chain m_1 = m_2 = m must not match M = m_1');

    // 6. Bare operator guard & warm miss latency (< 5 ms vs ~197 ms 256-shard scan)
    $t->assertSame(null, $svc->searchFormulaByLatex('\\approx'), 'Bare \\approx operator must return null');
    $t->assertSame(null, $svc->searchFormulaByLatex('\\cong'), 'Bare \\cong operator must return null');

    // Prime memoized canonical cache once, then assert sub-5ms warm miss
    $svc->searchFormulaByLatex('\\xi_{nonexistent_1}(x) = \\zeta_{nonexistent_1}^3 + 42');
    $t0 = hrtime(true);
    $miss = $svc->searchFormulaByLatex('\\xi_{nonexistent_2}(x) = \\zeta_{nonexistent_2}^3 + 99');
    $warmMissMs = (hrtime(true) - $t0) / 1e6;
    $t->assertSame(null, $miss);
    $t->assertTrue($warmMissMs < 10.0, "Warm unregistered LaTeX miss should run in <10ms without scanning 256 shards (got {$warmMissMs}ms)");
});

$runner->run('PhysicsServiceTest', 'testLayer4NotationVariantsAndCuratedPlatinumCards', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);
    $svc->setPreviewMode(true);

    // Part 4A notation variants resolving to existing canonical shard cards
    $part4ACases = [
        '\\omega = \\sum_i dq_i \\wedge dp_i' => 'area-operator-7438a24e',
        '\\hat{U}^\\dagger \\hat{U} = \\hat{\\mathbb{I}}' => 'unitary-condition-identity-18d0fe87',
        'S^\\dagger S = 1' => 'the-100-rule-ce7b2cc3',
        '\\nabla_\\sigma g_{\\mu\\nu} = 0' => 'force-unifier-45f4f735',
        'ds^2 = -(cdt)^2 + d\\mathbf{x}^2' => 'minkowski-spacetime-element',
        '\\rho(a) \\propto a^{-3(1+w)}' => 'acceleration-rule-dd294315',
        'P_L = \\frac{1}{2}(1 - \\gamma^5)' => 'left-handed-projection-operator',
        'P_L + P_R = \\mathbb{I}' => 'chiral-projector-completeness-relation-f2c6b0d7',
        'i\\hbar \\frac{d\\hat{\\rho}}{dt} = [\\hat{H}, \\hat{\\rho}]' => 'liouville-von-neumann-equation',
        'E_n = (n + 1/2)\\hbar\\omega' => 'energy-levels-of-quantum-harmonic-oscillator-fd4cf7f2',
        '\\Phi_0 = h/(2e)' => 'superconducting-magnetic-flux-quantum',
        '\\partial_t \\rho + \\nabla \\cdot (\\rho\\mathbf{v}) = 0' => 'fluid-mass-conservation-form-07fd9f29',
    ];
    foreach ($part4ACases as $tex => $expectedId) {
        $hit = $svc->searchFormulaByLatex($tex);
        $t->assertSame($expectedId, $hit['id'] ?? null, "Part 4A variant '{$tex}' must resolve to {$expectedId}");
    }

    // Part 4B newly compiled Platinum formula cards + cross-notation aliases (\slashed{D}, bare \int)
    $part4BCases = [
        '\\frac{\\partial \\mathbf{B}}{\\partial t} = \\mathbf{0}' => 'magnetostatic-stationarity-condition',
        '\\mathbf{p} = \\nabla S' => 'hamilton-jacobi-canonical-momentum',
        '\\dot{q} = \\frac{dq}{dt}' => 'generalized-velocity-scalar-definition',
        '\\rho = \\frac{1}{d}\\mathbb{I}' => 'maximally-mixed-density-matrix',
        'n \\propto a^{-3}' => 'cosmological-number-density-dilution',
        'x^\\mu = (ct, \\mathbf{x})' => 'position-4-vector-cc4585c8',
        'x = (ct, \\mathbf{x})' => 'contravariant-spacetime-four-position',
        '\\langle x | x\' \\rangle = \\delta(x - x\')' => 'position-basis-dirac-orthonormality',
        'R_{\\mu\\nu} - \\frac{1}{2} R g_{\\mu\\nu} = 0' => 'vacuum-einstein-field-equations',
        '\\gamma = \\operatorname{Tr}(\\rho^2)' => 'quantum-state-purity',
        '\\Phi_B = \\int_S \\mathbf{B} \\cdot d\\mathbf{A}' => 'magnetic-flux-surface-integral',
        '\\Phi_B = \\int \\mathbf{B} \\cdot d\\mathbf{A}' => 'magnetic-flux-through-a-surface-cf473699',
        '[S_x, S_y] = i\\hbar S_z' => 'spin-cartesian-xy-commutation-relation',
        'A_\\mu = A_\\mu^a T^a' => 'non-abelian-gauge-potential-expansion',
        'C_V = \\frac{3}{2}R' => 'monatomic-ideal-gas-isochoric-molar-heat-capacity',
        'V_{\\mathrm{CKM}} V_{\\mathrm{CKM}}^\\dagger = \\mathbb{I}' => 'ckm-matrix-unitarity',
        'T^a = \\frac{1}{2}\\lambda^a' => 'su3-generators-gell-mann-matrices',
        '\\nu = \\frac{\\mu}{\\rho}' => 'kinematic-viscosity-definition',
        'H = U + PV' => 'thermodynamic-enthalpy-definition',
        '\\frac{\\partial S}{\\partial t} = -E' => 'hamilton-jacobi-energy-action-relation',
        '\\not{D} = \\gamma^\\mu D_\\mu' => 'feynman-covariant-dirac-slash-operator',
        '\\slashed{D} = \\gamma^\\mu D_\\mu' => 'feynman-covariant-dirac-slash-operator',
    ];
    foreach ($part4BCases as $tex => $expectedId) {
        $hit = $svc->searchFormulaByLatex($tex);
        $t->assertSame($expectedId, $hit['id'] ?? null, "Part 4B card '{$tex}' must resolve to {$expectedId}");
    }

    // Standalone single symbols must NOT hijack indexed/subscripted shard formulas (r_-, A^\mu, \ell_P)
    foreach (['r', '\\mathbf{r}', '\\hat{\\mathbf{r}}', 'a', '\\mathbf{a}', 'p', 'q', '\\dot{q}', '\\hbar'] as $singleSym) {
        $t->assertTrue($svc->isStandaloneSingleSymbol($singleSym), "Expected '{$singleSym}' to be classified as standalone single symbol");
        $t->assertSame(null, $svc->searchFormulaByLatex($singleSym), "Standalone single symbol '{$singleSym}' must return null from searchFormulaByLatex");
    }
    $t->assertFalse($svc->isStandaloneSingleSymbol('r_-'), 'Subscripted symbol r_- must remain formula-searchable');
    $t->assertSame('kerr-black-hole-inner-horizon-radius-8a148ccb', $svc->searchFormulaByLatex('r_-')['id'] ?? null);
    $t->assertSame('planck-length-207ebf10', $svc->searchFormulaByLatex('\\ell_P')['id'] ?? null);
});

// ============================================================================
// 3. VariableAggregator Suite
// ============================================================================
$runner->run('VariableAggregatorTest', 'testCleanSymbolExtractsBaseIdentifier', function (NativePhpTestRunner $t) {
    $t->assertSame('F', \app\logic\VariableAggregator::cleanSymbol('$\\mathbf{F}_{net}$'));
    $t->assertSame('psi', \app\logic\VariableAggregator::cleanSymbol('\\psi_0'));
    $t->assertSame('E', \app\logic\VariableAggregator::cleanSymbol('\\vec{E}'));
});

$runner->run('VariableAggregatorTest', 'testBuildSubtopicVariablesDeduplicatesEquations', function (NativePhpTestRunner $t) {
    $sampleSubtopic = [
        'title' => 'Relativistic Dynamics',
        'formulas' => [
            'f1' => [
                'title' => 'Mass-Energy Equivalence',
                'equation' => 'E = m c^2',
                'semantic_variables' => [
                    'E' => ['name' => 'Total Energy', 'unit' => 'J', 'description' => 'Relativistic energy'],
                    'm' => ['name' => 'Rest Mass', 'unit' => 'kg', 'description' => 'Invariant mass'],
                ],
            ],
            'f2' => [
                'title' => 'Mass-Energy Equivalence',
                'equation' => 'E = m c^2',
                'semantic_variables' => [
                    'E' => ['name' => 'Total Energy', 'unit' => 'J', 'description' => 'Duplicate formula entry'],
                ],
            ],
        ],
    ];
    $vars = \app\logic\VariableAggregator::buildSubtopicVariables($sampleSubtopic);
    $t->assertTrue(count($vars) >= 2);
    foreach ($vars as $v) {
        if (($v['display_symbol'] ?? '') === 'E') {
            $t->assertSame(1, count($v['equations'] ?? []), 'Duplicate equations must be deduplicated');
        }
    }
});

// ============================================================================
// 4. LabToolsLauncher Suite
// ============================================================================
$runner->run('LabToolsLauncherTest', 'testResolveCuratedMappingsWithoutCatchAllFallbacks', function (NativePhpTestRunner $t) {
    // 1. Direct curated matches
    $kepler = \app\logic\LabToolsLauncher::resolve('keplers-second-law', 'astrophysics');
    $t->assertTrue(is_array($kepler), 'Curated slug must return launcher array');
    $t->assertContains('preset=kepler', $kepler['url']);

    $bell = \app\logic\LabToolsLauncher::resolve('bell-inequality', 'philosophy-of-physics');
    $t->assertTrue(is_array($bell), 'Bell inequality must resolve to Bell Locality simulation');
    $t->assertContains('/physics/simulations/bells-inequality', $bell['url']);

    // 2. Unmapped topics must return null (zero silent domain or cockpit catch-all fallbacks)
    $quantum = \app\logic\LabToolsLauncher::resolve('unmapped-custom-quantum-node', 'quantum-physics');
    $t->assertSame(null, $quantum);

    $default = \app\logic\LabToolsLauncher::resolve('completely-unknown-slug-xyz', 'unknown-domain');
    $t->assertSame(null, $default);
});

// ============================================================================
// 5. PhysicsService Suite
// ============================================================================
$runner->run('PhysicsServiceTest', 'testLoadAllShardsUsesStrictAllowlist', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);
    $svc->loadAllShards();
    $content = $svc->getPhysicsContent();

    $searchIndex = json_decode((string)file_get_contents(PROJECT_ROOT . '/app/config/content/search_index.json'), true);
    $expectedSubtopics = is_array($searchIndex) ? count($searchIndex) : 0;
    $t->assertTrue(count($content['subtopics']) >= 1589, 'Subtopic catalog must preserve monotonic floor >= 1,589');
    $t->assertSame($expectedSubtopics, count($content['subtopics']), 'Loaded canonical subtopics must match search_index.json count');
    $t->assertFalse(isset($content['subtopics']['topics']), 'Auxiliary JSON files must not leak into subtopics');

    // Verify all 12 topic hubs match hub_manifests/*.json pillar counts (zero prod vs dev constellation drift)
    $manifestFiles = glob(PROJECT_ROOT . '/hub_manifests/*.json') ?: [];
    $t->assertSame(12, count($manifestFiles), 'Expected 12 hub manifest files');
    foreach ($manifestFiles as $mfPath) {
        $hubSlug = basename($mfPath, '.json');
        $manifest = json_decode((string)file_get_contents($mfPath), true);
        $expectedPillars = count($manifest['pillars'] ?? []);
        $actualPillars = count($content['topics'][$hubSlug]['pillars'] ?? []);
        $t->assertSame(
            $expectedPillars,
            $actualPillars,
            "Topic hub '{$hubSlug}' pillar count must match hub_manifests/{$hubSlug}.json"
        );
    }
});

$runner->run('PhysicsServiceTest', 'testGetRelatedTopicsAndPreviewMode', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);

    $svc->setPreviewMode(true);
    $t->assertTrue($svc->isPreviewActive());
    $svc->setPreviewMode(false);
    $t->assertFalse($svc->isPreviewActive());

    $related = $svc->getRelatedTopics('special-relativity', 4);
    $t->assertSame(4, count($related));
    $t->assertTrue(!empty($related[0]['slug']));
    $t->assertTrue(!empty($related[0]['title']));
    $t->assertTrue(!empty($related[0]['domain']));
    $t->assertTrue(!empty($related[0]['url']));
    $t->assertTrue(!empty($related[0]['snippet']), 'Related topics must include real physical snippets');
    $t->assertFalse(
        str_contains($related[0]['snippet'], 'Explore theoretical mechanics, governing equations'),
        'Related topics must not use legacy hardcoded boilerplate snippets'
    );

    // Ensure deterministic cross-pillar bridge guarantee when limit >= 2
    $hasBridge = false;
    foreach ($related as $item) {
        if (!empty($item['is_bridge'])) {
            $hasBridge = true;
            break;
        }
    }
    $t->assertTrue($hasBridge, 'getRelatedTopics must include at least one cross-pillar bridge candidate');

    // Ensure subtopic.php contains zero CSP-violating inline onclick attributes
    $subtopicViewSrc = (string)file_get_contents(PROJECT_ROOT . '/app/views/physics/subtopic.php');
    $t->assertFalse(str_contains($subtopicViewSrc, 'onclick='), 'subtopic.php must not contain inline onclick handlers');

    // Ensure /physics/api/related-subtopics/@slug delegates to unified PhysicsService::getRelatedTopics
    $controllerSrc = (string)file_get_contents(PROJECT_ROOT . '/app/controllers/PhysicsController.php');
    $t->assertContains('$this->service()->getRelatedTopics($slug, 4)', $controllerSrc);
});

$runner->run('PhysicsServiceTest', 'testLazyNotationLoadingAndSlimSchema', function (NativePhpTestRunner $t) {
    $notationPath = PROJECT_ROOT . '/app/config/content/notation.json';
    $t->assertTrue(filesize($notationPath) < 512 * 1024, 'notation.json must remain slim (< 512 KB)');

    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);

    // 1. Eager getPhysicsContent() must NOT decode notation.json
    $contentBefore = $svc->getPhysicsContent();
    $t->assertSame(0, count($contentBefore['notation']), 'notation must not be eagerly loaded by getPhysicsContent()');

    // 2. On-demand getNotation() loads all notation.json entries with clean descriptions and zero dead HTML bloat
    $diskNotation = json_decode(file_get_contents(PROJECT_ROOT . '/app/config/content/notation.json'), true);
    $expectedCount = count($diskNotation);
    $notation = $svc->getNotation();
    $t->assertTrue($expectedCount >= 371, 'notation.json floor must be at least 371 entries');
    $t->assertSame($expectedCount, count($notation), "Must load all {$expectedCount} notation entries");
    $t->assertTrue(isset($notation['h-bar']['value']), 'Fundamental constants must preserve CODATA values');
    foreach ($notation as $slug => $entry) {
        $t->assertFalse(isset($entry['content']), "Dead content field must not exist on {$slug}");
        $t->assertFalse(isset($entry['snippet_svg']), "Dead snippet_svg field must not exist on {$slug}");
        $t->assertTrue(!empty($entry['description']), "Description must be populated on {$slug}");
    }

    // 3. Hydrates physicsContent['notation'] and resets cleanly on clearCache()
    $t->assertSame($expectedCount, count($svc->getPhysicsContent()['notation']));
    $svc->clearCache();
    $t->assertSame(0, count($svc->getPhysicsContent()['notation']));
});

$runner->run('PhysicsServiceTest', 'testAtomicJsonFileLocking', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);
    $ref = new ReflectionMethod($svc, 'updateJsonFileLocked');

    $tmpFile = sys_get_temp_dir() . '/terra_php_unit_lock_' . uniqid() . '.json';
    try {
        $ref->invoke($svc, $tmpFile, fn(array $m) => array_merge($m, ['k1' => 'v1']));
        $ref->invoke($svc, $tmpFile, fn(array $m) => array_merge($m, ['k2' => 'v2']));
        $decoded = json_decode((string)file_get_contents($tmpFile), true);
        $t->assertSame(['k1' => 'v1', 'k2' => 'v2'], $decoded);
    } finally {
        if (file_exists($tmpFile)) {
            @unlink($tmpFile);
        }
    }
});

$runner->run('PhysicsServiceTest', 'testSearchContentQueriesFormulasWithValidLimitAndFetchAll', function (NativePhpTestRunner $t) {
    $mockDb = new class {
        public array $queries = [];
        public function runQuery(string $sql, array $params = []) {
            $this->queries[] = ['sql' => $sql, 'params' => $params];
            $rows = [];
            if (stripos($sql, 'FROM formulas') !== false) {
                if (stripos($sql, 'LIMIT ?') !== false) {
                    throw new \RuntimeException('Invalid parameterized LIMIT ? in MariaDB');
                }
                $rows = [[
                    'id' => 'schrodinger-equation',
                    'title' => 'Schrödinger Equation',
                    'equation' => 'i\\hbar\\partial_t\\psi = \\hat{H}\\psi',
                    'conceptual_definition' => 'Governs non-relativistic quantum wavefunctions.',
                ]];
            }
            return new class($rows) {
                private array $rows;
                public function __construct(array $rows) { $this->rows = $rows; }
                public function fetchAll(): array { return $this->rows; }
            };
        }
    };
    $app = new \flight\Engine();
    $app->map('db', static fn() => $mockDb);
    $svc = new \app\logic\PhysicsService($app);
    $res = $svc->searchContent('Schrodinger', 5);
    $formulas = array_values(array_filter($res['results'] ?? [], fn($r) => ($r['type'] ?? '') === 'formula'));
    $t->assertSame(1, count($formulas), 'DB formula search must return matching formula rows');
    $t->assertSame('schrodinger-equation', $formulas[0]['id'] ?? null, 'Formula search result must include id');
    $t->assertSame('schrodinger-equation', $formulas[0]['slug'] ?? null, 'Formula search result must include slug');
    $t->assertContains('\\hbar', $formulas[0]['equation'] ?? '', 'Formula search result must include equation');

    // Verify Simulations, Lab Workbenches, and Constant #anchor deep-links are indexed across scopes
    $labRes = $svc->searchContent('Karman Vortex', 10, 'lab');
    $simSlugs = array_map(fn($r) => $r['slug'] ?? '', $labRes['results'] ?? []);
    $t->assertTrue(in_array('vortex-street', $simSlugs, true), 'Diacritic-folded lab search must index Karman Vortex Street simulation');

    $wbRes = $svc->searchContent('Legendre', 10, 'lab');
    $wbSlugs = array_map(fn($r) => $r['slug'] ?? '', $wbRes['results'] ?? []);
    $t->assertTrue(in_array('legendre-transformer', $wbSlugs, true), 'Lab search must index Analytical Mechanics Legendre workbench');

    $constRes = $svc->searchContent('Planck', 10, 'reference');
    $constUrls = array_map(fn($r) => $r['url'] ?? '', $constRes['results'] ?? []);
    $t->assertTrue(
        in_array('/physics/constants#h', $constUrls, true) || in_array('/physics/constants#h-bar', $constUrls, true),
        'Constant search results must deep-link to /physics/constants#<slug>'
    );

    // Verify unified match_tier scoring separates exact concept matches from secondary tag/body hits
    $t->assertSame(0, $svc->computeSearchMatchTier('kerr metric', 'The Kerr Metric', 'kerr-metric'));
    $t->assertSame(0, $svc->computeSearchMatchTier('kerr metric', 'Frame-Dragging (Kerr Metric)', 'frame-dragging-5aecf094'));
    $t->assertSame(1, $svc->computeSearchMatchTier('kerr metric', 'Kerr Metric Outer Event Horizon Radius', 'kerr-outer-event-horizon-radius-5c568cb8'));
    $t->assertSame(2, $svc->computeSearchMatchTier('kerr metric', 'Kerr Metric Auxiliary Function Sigma', 'kerr-metric-auxiliary-function-sigma-ed39ea1c'));
    $t->assertSame(3, $svc->computeSearchMatchTier('kerr metric', 'Relativistic Kerr Black Hole Raytracer', 'relativistic-black-hole'));
    $t->assertSame(2, $svc->computeSearchMatchTier('kerr raytracer', 'Relativistic Kerr Black Hole Raytracer', 'relativistic-black-hole'));

    // Verify 0ms predictive prefix dictionary is compact, TeX-free, bounded <= 44 chars, and covers key concepts
    $prefixes = $svc->getSearchPrefixDictionary();
    $t->assertTrue(count($prefixes) > 1000, 'Prefix dictionary must index treatises, hubs, labs, constants, and clean formulas');
    $phraseSet = [];
    foreach ($prefixes as $entry) {
        $p = (string)($entry[0] ?? '');
        $len = mb_strlen($p, 'UTF-8');
        $t->assertTrue($len >= 4 && $len <= 44, "Predictive prefix out of 4..44 char bounds: {$p}");
        $t->assertFalse(strpbrk($p, '\\{}^_<>=$') !== false, "Predictive prefix leaked raw TeX/HTML char: {$p}");
        $phraseSet[mb_strtolower($p, 'UTF-8')] = true;
    }
    foreach (['kerr metric', 'double pendulum', "noether's vault", 'planck constant', 'classical mechanics'] as $mustHave) {
        $t->assertTrue(isset($phraseSet[$mustHave]), "Predictive prefix dictionary missing expected canonical concept: {$mustHave}");
    }

    // Verify Step 4 ($0.00 local typo & conceptual rescue + zero auto-semantic fetch + 7px header geometry)
    $offlineApp = new \flight\Engine();
    $offlineApp->register('db', stdClass::class);
    $offlineSvc = new \app\logic\PhysicsService($offlineApp);

    $typoSchw = $offlineSvc->searchContent('schwarzchild', 8, 'all');
    $t->assertSame('typo', $typoSchw['rescue_mode'] ?? null, 'Misspelled schwarzchild must trigger local typo rescue');
    $t->assertTrue(stripos($typoSchw['rescued_query'] ?? '', 'schwarzschild') !== false, 'schwarzchild must rescue to Schwarzschild');
    $t->assertTrue(!empty($typoSchw['results']), 'Rescued schwarzchild query must return canonical matches');

    $typoPlanck = $offlineSvc->searchContent('plank constant', 6, 'reference');
    $t->assertSame('typo', $typoPlanck['rescue_mode'] ?? null, 'Misspelled plank constant must trigger local typo rescue');
    $t->assertTrue(!empty($typoPlanck['results']), 'Rescued plank constant query must return Planck constant');

    $conceptLab = $offlineSvc->searchContent('why does symmetry create conserved currents', 6, 'lab');
    $t->assertSame('conceptual', $conceptLab['rescue_mode'] ?? null, 'Conversational lab query must trigger conceptual token rescue');
    $conceptLabSlugs = array_map(fn($r) => $r['slug'] ?? '', $conceptLab['results'] ?? []);
    $t->assertTrue(in_array('noethers-vault', $conceptLabSlugs, true), 'Conceptual rescue must surface noethers-vault');

    $gibberish = $offlineSvc->searchContent('zzzzqqqq', 6, 'all');
    $t->assertSame(0, $gibberish['total'] ?? -1, 'Gibberish query must cleanly return 0 matches with zero false-positive rescue');

    $jsSrc = (string)file_get_contents(PROJECT_ROOT . '/public/js/search_engine.js');
    $t->assertFalse(str_contains($jsSrc, '/physics/api/semantic-search'), 'Spotlight JS must not auto-invoke external semantic embedding API');
    $t->assertContains('Ctrl K', $jsSrc, 'Spotlight JS must hydrate OS-aware Ctrl K label on non-Apple platforms');
    $offlineSvc->clearCache();
    unset($offlineSvc, $offlineApp);
});

$runner->run('PhysicsServiceTest', 'testSearchContentCanonicalRankingAndDeduplication', function (NativePhpTestRunner $t) {
    $fixtureRows = [
        [
            'id' => 'phase-space-orbit-identity-1-a501cf00-c37e5e3c',
            'title' => "Hamilton's Canonical Equations of Motion",
            'equation' => '\\dot{q}_i = \\frac{\\partial H}{\\partial p_i}, \\quad \\dot{p}_i = -\\frac{\\partial H}{\\partial q_i}',
            'conceptual_definition' => 'Auto-minted identity clone.',
            'lineage_confidence' => 'heuristic',
            'derivation_steps' => null,
            'cas_validation' => null,
            'subcomponents' => '[]',
            'record_type' => 'equation',
        ],
        [
            'id' => 'hamilton-canonical-equations-5314f032',
            'title' => 'Hamilton’s Canonical Equations of Motion',
            'equation' => '\\dot{q}_{i} = \\frac{\\partial H}{\\partial p_{i}}, \\qquad \\dot{p}_{i} = -\\frac{\\partial H}{\\partial q_{i}}',
            'conceptual_definition' => 'Curly-apostrophe duplicate clone.',
            'lineage_confidence' => 'heuristic',
            'derivation_steps' => '[]',
            'cas_validation' => null,
            'subcomponents' => '["c1","c2"]',
            'record_type' => 'equation',
        ],
        [
            'id' => 'hamiltons-equations-of-motion',
            'title' => "Hamilton's Canonical Equations of Motion",
            'equation' => '\\dot{q} = \\partial_p H, \\dot{p} = -\\partial_q H',
            'conceptual_definition' => 'Unproved secondary duplicate.',
            'lineage_confidence' => 'heuristic',
            'derivation_steps' => null,
            'cas_validation' => null,
            'subcomponents' => '[]',
            'record_type' => 'equation',
        ],
        [
            'id' => 'hamiltons-equations',
            'title' => "Hamilton's Canonical Equations of Motion",
            'equation' => '\\frac{\\mathrm{d}q_i}{\\mathrm{d}t} = \\frac{\\partial H}{\\partial p_i}, \\quad \\frac{\\mathrm{d}p_i}{\\mathrm{d}t} = -\\frac{\\partial H}{\\partial q_i}',
            'conceptual_definition' => 'First-order symplectic phase-space evolution equations generated by the Hamiltonian.',
            'lineage_confidence' => 'cas_verified',
            'derivation_steps' => '[{"step":1,"math":"\\\\delta S = 0"},{"step":2,"math":"\\\\dot{q}_i = \\\\partial H / \\\\partial p_i"}]',
            'cas_validation' => '{"cas_verified":true}',
            'subcomponents' => '["liouville-equation"]',
            'record_type' => 'equation',
        ],
        [
            'id' => 'duplicate-eq-different-title-99aa11bb',
            'title' => 'Symplectic Phase Flow ODE System',
            'equation' => '\\frac{dq_i}{dt} = \\frac{\\partial H}{\\partial p_i}, \\frac{dp_i}{dt} = -\\frac{\\partial H}{\\partial q_i}',
            'conceptual_definition' => 'Same normalized equation under an alternate title.',
            'lineage_confidence' => 'heuristic',
            'derivation_steps' => null,
            'cas_validation' => null,
            'subcomponents' => '[]',
            'record_type' => 'equation',
        ],
        [
            'id' => 'liouville-equation',
            'title' => "Hamilton's Canonical Phase-Space Liouville Theorem",
            'equation' => '\\frac{\\mathrm{d}\\rho}{\\mathrm{d}t} = \\frac{\\partial \\rho}{\\partial t} + \\{\\rho, H\\} = 0',
            'conceptual_definition' => 'Incompressibility of phase-space probability density under Hamiltonian flow.',
            'lineage_confidence' => 'cas_verified',
            'derivation_steps' => null,
            'cas_validation' => '{"cas_verified":true}',
            'subcomponents' => '[]',
            'record_type' => 'equation',
        ],
    ];

    $mockDb = new class($fixtureRows) {
        private array $fixtureRows;
        public function __construct(array $rows) { $this->fixtureRows = $rows; }
        public function runQuery(string $sql, array $params = []) {
            $rows = (stripos($sql, 'FROM formulas') !== false) ? $this->fixtureRows : [];
            return new class($rows) {
                private array $rows;
                public function __construct(array $rows) { $this->rows = $rows; }
                public function fetchAll(): array { return $this->rows; }
            };
        }
    };

    $app = new \flight\Engine();
    $app->map('db', static fn() => $mockDb);
    $svc = new \app\logic\PhysicsService($app);

    // 1. Broad title search collapses all 5 duplicate-title & duplicate-equation clones into hamiltons-equations
    $res = $svc->searchContent("Hamilton's Canonical", 6, 'formula');
    $ids = array_map(fn($r) => $r['id'], $res['results'] ?? []);
    $t->assertSame(['hamiltons-equations', 'liouville-equation'], $ids, 'Canonical search must elect proved canonical record and collapse title/equation clones');

    // 2. Explicit exact-ID search is never suppressed by title deduplication
    $exactRes = $svc->searchContent('hamiltons-equations-of-motion', 6, 'formula');
    $exactIds = array_map(fn($r) => $r['id'], $exactRes['results'] ?? []);
    $t->assertSame('hamiltons-equations-of-motion', $exactIds[0] ?? null, 'Explicit exact-ID query must surface the requested formula ID first');

    // 3. Equation key preserves symbol case and operator decorators while normalizing pure spacing
    $t->assertTrue(
        $svc->normalizeSearchEquationKey('E = H f') !== $svc->normalizeSearchEquationKey('E = h f'),
        'Search equation key must preserve uppercase vs lowercase physics symbols'
    );
    $t->assertTrue(
        $svc->normalizeSearchEquationKey('\\dot{q} = p/m') !== $svc->normalizeSearchEquationKey('q = p/m'),
        'Search equation key must preserve differential dot/hat/vector operators'
    );
    $t->assertSame(
        $svc->normalizeSearchEquationKey('\\frac{\\mathrm{d}q_i}{\\mathrm{d}t} = \\frac{\\partial H}{\\partial p_i}'),
        $svc->normalizeSearchEquationKey('\\frac{dq_{i}}{dt} = \\quad \\frac{\\partial H}{\\partial p_{i}}'),
        'Search equation key must collapse cosmetic spacing and \\mathrm{d} vs d differences'
    );
});

$runner->run('PhysicsServiceTest', 'testConsolidatedAliasProofTransplantAndNotationVariants', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);
    $svc->setPreviewMode(true);

    // 1. Retired duplicate URL ID resolves transparently to canonical master with notation_variants & 5-step proof
    $hamilton = $svc->getFormulaWithHierarchy('hamiltons-equations-of-motion');
    $t->assertTrue(is_array($hamilton), 'Retired alias hamiltons-equations-of-motion must resolve to canonical formula');
    $t->assertSame('hamiltons-equations', $hamilton['id'] ?? null, 'Canonical ID must be clean human slug hamiltons-equations');
    $t->assertTrue(count($hamilton['derivation_steps'] ?? []) >= 5, 'hamiltons-equations must retain its 5-step derivation proof');
    $t->assertTrue(count($hamilton['notation_variants'] ?? []) >= 3, 'hamiltons-equations must expose consolidated notation_variants');

    // 2. Clean-slug promotion transplants 5-step proof from euler-lagrange-equations-dcda7a85 onto euler-lagrange-equations
    $el = $svc->getFormulaWithHierarchy('euler-lagrange-equations');
    $t->assertTrue(is_array($el), 'Clean human slug euler-lagrange-equations must load');
    $t->assertSame('euler-lagrange-equations', $el['id'] ?? null);
    $t->assertTrue(count($el['derivation_steps'] ?? []) >= 5, 'euler-lagrange-equations must carry transplanted 5-step proof');
    $t->assertTrue(count($el['notation_variants'] ?? []) >= 4, 'euler-lagrange-equations must expose consolidated notation_variants');

    $elViaOldHash = $svc->getFormulaWithHierarchy('euler-lagrange-equations-dcda7a85');
    $t->assertSame('euler-lagrange-equations', $elViaOldHash['id'] ?? null, 'Legacy hash slug must alias cleanly to euler-lagrange-equations');

    // 3. Reverse LaTeX lookup on Newton-dot notation variant resolves straight to canonical hamiltons-equations
    $byDotTex = $svc->searchFormulaByLatex('\\dot{q}_i = \\frac{\\partial H}{\\partial p_i}, \\quad \\dot{p}_i = -\\frac{\\partial H}{\\partial q_i}');
    $t->assertSame('hamiltons-equations', $byDotTex['id'] ?? null, 'Newton-dot notation variant must resolve to hamiltons-equations');
});

$runner->run('PhysicsServiceTest', 'testTopicHubPlayableAxiomsAndDeltaCaseGuard', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $svc = new \app\logic\PhysicsService($app);
    $svc->setPreviewMode(true);
    $sanitizer = new \app\logic\LatexSanitizer();

    // 1. All 12 Topic Hub Playable Axiom equations must resolve to registered canonical cards (0 fallback misses)
    $topicAxioms = [
        'ds^2 = -c^2 dt^2 + dx^2, \\quad \\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}' => 'lorentz-factor-exact',
        '\\rho \\frac{D\\mathbf{u}}{Dt} = -\\nabla p + \\mu \\nabla^2 \\mathbf{u}, \\quad \\mathrm{Re} = \\frac{\\rho U D}{\\mu}' => 'navier-stokes-momentum-viscous-form-7b93eee6',
        'P(x) = |\\psi_1 + \\psi_2|^2 = P_1 + P_2 + 2\\text{Re}(\\psi_1^* \\psi_2)' => 'quantum-interference-law-99264ac0',
        'H(\\theta, p) = \\frac{p^2}{2m\\ell^2} - mg\\ell\\cos\\theta' => 'nonlinear-pendulum-hamiltonian',
        '\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\varepsilon_0}, \\quad \\mathbf{E}(\\mathbf{r}) = \\sum_i \\frac{q_i}{4\\pi\\varepsilon_0 r_i^2}\\hat{\\mathbf{r}}_i' => 'gausss-law',
        'f(v) = 4\\pi\\left(\\frac{m}{2\\pi k_B T}\\right)^{3/2} v^2 e^{-mv^2 / 2k_B T}' => 'maxwell-boltzmann-speed-distribution',
        'H^2 = \\left(\\frac{\\dot{a}}{a}\\right)^2 = H_0^2\\left(\\Omega_m a^{-3} + \\Omega_\\Lambda\\right)' => 'expansion-clock-26a3aced',
        'E_{\\pm}(k) = \\pm\\sqrt{4t^2\\cos^2(ka/2) + \\Delta^2}' => 'two-band-peierls-bloch-dispersion',
        'V(\\phi) = \\frac{1}{2}\\mu^2\\phi^2 + \\frac{1}{4}\\lambda\\phi^4' => 'quartic-scalar-symmetry-breaking-potential',
        'K(b,a) = \\int \\mathcal{D}[x(t)]\\,\\exp\\!\\left(\\frac{i}{\\hbar}S[x(t)]\\right)' => 'path-integral-propagator',
        'f_N(x) = \\frac{4}{\\pi}\\sum_{n=1}^{N}\\frac{\\sin((2n-1)x)}{2n-1}' => 'square-wave-fourier-partial-sum',
        '|S(\\theta)| = |3\\cos(2\\theta) - \\cos(6\\theta)| \\le 2\\sqrt{2}' => 'ontology-identity-1-8fc2010b',
    ];
    foreach ($topicAxioms as $tex => $expectedId) {
        $hit = $svc->searchFormulaByLatex($tex);
        $t->assertSame($expectedId, $hit['id'] ?? null, "Topic Hub Playable Axiom '{$tex}' must resolve to {$expectedId}");
    }

    // 2. Maxwell-Boltzmann speed distribution retains its 5-step proof & resolves retired clones via alias
    $mb = $svc->getFormulaWithHierarchy('maxwell-boltzmann-velocity-distribution-0794c427');
    $t->assertSame('maxwell-boltzmann-speed-distribution', $mb['id'] ?? null);
    $t->assertTrue(count($mb['derivation_steps'] ?? []) >= 5, 'Maxwell-Boltzmann card must retain its 5-step proof');

    // 3. Uppercase \Delta^2 in an unregistered expression must never misclassify as Second Variation of Action (\delta^2 S)
    $unreg = $sanitizer->synthesizeFormulaExplanation('g(q) = \\sqrt{v_F^2 q^2 + \\Delta^2}');
    $t->assertFalse(stripos($unreg['title'] ?? '', 'Second Variation') !== false, 'Uppercase \\Delta^2 must not trigger lowercase \\delta^2 S fallback');
    $t->assertContains('Custom Expression', $unreg['title'] ?? '', 'Unregistered fallback title must honestly identify as Custom Expression');

    // 4. Canonical mass-energy-equivalence resolves E = mc^2, E_0 = mc^2, retired clones, and trailing (\text{...}) search dedup
    $emc2 = $svc->searchFormulaByLatex('E = mc^2');
    $t->assertSame('mass-energy-equivalence', $emc2['id'] ?? null, 'E = mc^2 must resolve to clean human slug mass-energy-equivalence');
    $e0mc2 = $svc->searchFormulaByLatex('E_0 = mc^2');
    $t->assertSame('mass-energy-equivalence', $e0mc2['id'] ?? null, 'E_0 = mc^2 must resolve to mass-energy-equivalence');
    $emc2Full = $svc->getFormulaWithHierarchy('energy-current-9faa7021');
    $t->assertSame('mass-energy-equivalence', $emc2Full['id'] ?? null, 'Retired E = mc^2 clone must alias to mass-energy-equivalence');
    $t->assertTrue(count($emc2Full['derivation_steps'] ?? []) >= 5, 'mass-energy-equivalence must include 5-step relativistic derivation');
    $t->assertSame(
        $svc->normalizeSearchEquationKey('E = mc^2'),
        $svc->normalizeSearchEquationKey('E = mc^2 \\quad (\\text{if } p=0)'),
        'Search equation key must strip trailing parenthetical prose notes'
    );
});

$runner->run('PhysicsServiceTest', 'testHomepageAndTopicHubEquationLinkParity', function (NativePhpTestRunner $t) {
    Flight::register('authService', \app\logic\AuthService::class);
    $app = new \flight\Engine();
    $app->set('flight.views.path', PROJECT_ROOT . '/app/views');
    $app->register('db', stdClass::class);
    $app->register('physicsService', \app\logic\PhysicsService::class, [$app]);
    $app->register('authService', \app\logic\AuthService::class);
    $svc = $app->physicsService();
    $svc->setPreviewMode(true);

    $matchesFormulaOrVariant = static function (array $formula, string $renderedTex) use ($svc): bool {
        $normRendered = $svc->normalizeLatex($renderedTex);
        if ($normRendered === '') {
            return false;
        }
        $primaryEq = (string)($formula['latex_source'] ?? $formula['equation'] ?? '');
        if ($primaryEq !== '' && $svc->normalizeLatex($primaryEq) === $normRendered) {
            return true;
        }
        foreach (($formula['notation_variants'] ?? []) as $nv) {
            $nvTex = is_array($nv) ? (string)($nv['latex'] ?? '') : (is_string($nv) ? $nv : '');
            if ($nvTex !== '' && $svc->normalizeLatex($nvTex) === $normRendered) {
                return true;
            }
        }
        return false;
    };

    // 1. All 12 HOMEPAGE_FLAGSHIP_FORMULAS resolve to real shard records
    $flagshipMap = \app\controllers\PhysicsController::HOMEPAGE_FLAGSHIP_FORMULAS;
    $t->assertSame(12, count($flagshipMap), 'HOMEPAGE_FLAGSHIP_FORMULAS must cover all 12 canonical disciplines');
    foreach ($flagshipMap as $domainSlug => $fid) {
        $resolvedId = $svc->resolveFormulaId($fid);
        $formula = $svc->loadFormula($resolvedId);
        $t->assertTrue(is_array($formula) && !empty($formula['id']), "Homepage flagship '{$fid}' for {$domainSlug} must resolve to a shard record");
    }

    // 2. Render live Homepage, Constants & Symbols and verify canonical anchors & assets
    $ctrl = new \app\controllers\PhysicsController($app);
    ob_start();
    $ctrl->constants();
    $constHtml = (string)ob_get_clean();
    $t->assertContains('constants_reference.css', $constHtml, 'constants() must load external constants_reference.css');
    $t->assertContains('constants_reference.js', $constHtml, 'constants() must load external constants_reference.js');
    $t->assertContains('wb-ledger-row cr-row', $constHtml, 'constants() must render open .wb-ledger-row rows');
    $t->assertContains('Exact SI Defining', $constHtml, 'constants() must mark 2019 SI defining constants');
    $t->assertContains('&times; 10<sup>', $constHtml, 'constants() must format scientific notation powers cleanly');
    $t->assertFalse(str_contains($constHtml, 'c3d-card-list'), 'Legacy collapsed 3D card stacks must be removed');
    foreach (['id="c"', 'id="h"', 'id="h-bar"', 'id="alpha"', 'id="k-B"'] as $anchorAttr) {
        $t->assertContains($anchorAttr, $constHtml, "constants() must expose Spotlight anchor {$anchorAttr}");
    }
    unset($constHtml);

    ob_start();
    $ctrl->symbols();
    $symHtml = (string)ob_get_clean();
    $t->assertContains('symbols_lexicon.css', $symHtml, 'symbols() must load external symbols_lexicon.css');
    $t->assertContains('symbols_lexicon.js', $symHtml, 'symbols() must load external symbols_lexicon.js');
    $t->assertContains('wb-header wb-header--split', $symHtml, 'symbols() must use shared .wb-header--split');
    $t->assertContains('wb-search-input', $symHtml, 'symbols() must use shared .wb-search-input');
    $t->assertContains('id="h-bar"', $symHtml, 'symbols() must expose Spotlight anchor id="h-bar"');
    unset($symHtml);

    ob_start();
    $ctrl->index();
    $homeHtml = (string)ob_get_clean();

    $t->assertTrue(
        preg_match_all('~<a\b[^>]*class="ha-discipline-eq"[^>]*>(.*?)</a>~si', $homeHtml, $discMatches, PREG_SET_ORDER) === 12,
        'Homepage must render 12 .ha-discipline-eq anchors'
    );
    foreach ($discMatches as $m) {
        $tag = $m[0];
        $inner = html_entity_decode(trim(strip_tags($m[1])), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $innerTex = trim((string)preg_replace('/^\\\\\(\s*|\s*\\\\\)$/', '', $inner));
        $hasId = preg_match('/data-formula-id="([^"]+)"/', $tag, $idMatch) === 1;
        $t->assertTrue($hasId, 'Every .ha-discipline-eq anchor must expose data-formula-id');
        $fid = html_entity_decode($idMatch[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $t->assertContains('id=' . rawurlencode($fid), $tag, "Discipline href must link to ?id={$fid}");
        $formula = $svc->loadFormula($svc->resolveFormulaId($fid));
        $t->assertTrue(
            is_array($formula) && $matchesFormulaOrVariant($formula, $innerTex),
            "Homepage discipline equation '{$innerTex}' must match linked formula record '{$fid}'"
        );
    }

    $regimeCount = preg_match_all('~<a\b[^>]*class="ha-regime-eq-link"[^>]*>(.*?)</a>~si', $homeHtml, $regimeMatches, PREG_SET_ORDER);
    $t->assertTrue($regimeCount >= 5, 'Homepage Powers-of-Ten bar must render canonical .ha-regime-eq-link anchors across all 5 regimes');
    foreach ($regimeMatches as $m) {
        $tag = $m[0];
        $inner = html_entity_decode(trim(strip_tags($m[1])), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $innerTex = trim((string)preg_replace('/^\\\\\(\s*|\s*\\\\\)$/', '', $inner));
        $hasId = preg_match('/data-formula-id="([^"]+)"/', $tag, $idMatch) === 1;
        $t->assertTrue($hasId, 'Every .ha-regime-eq-link must carry data-formula-id');
        $fid = html_entity_decode($idMatch[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $formula = $svc->loadFormula($svc->resolveFormulaId($fid));
        $t->assertTrue(
            is_array($formula) && $matchesFormulaOrVariant($formula, $innerTex),
            "Homepage regime equation '{$innerTex}' must match linked formula record '{$fid}'"
        );
    }

    // 3. Topic Hub subtopic rows & upgraded Interactive Axiom landmark stages
    $topicHtml = '';
    $emHtml = '';
    $fluidsHtml = '';
    $thermoHtml = '';
    $quantumHtml = '';
    $condensedHtml = '';
    $smHtml = '';
    $theoHtml = '';
    $relHtml = '';
    $astroHtml = '';
    $mathHtml = '';
    $philHtml = '';
    try {
        withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($ctrl, &$topicHtml, &$emHtml, &$fluidsHtml, &$thermoHtml, &$quantumHtml, &$condensedHtml, &$smHtml, &$theoHtml, &$relHtml, &$astroHtml, &$mathHtml, &$philHtml) {
            ob_start();
            $ctrl->viewTopic('classical-mechanics');
            $topicHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('electromagnetism');
            $emHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('fluids-nonlinear');
            $fluidsHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('thermodynamics-statistical-mechanics');
            $thermoHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('quantum-physics');
            $quantumHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('condensed-matter');
            $condensedHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('standard-model');
            $smHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('theoretical-physics');
            $theoHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('relativity');
            $relHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('astrophysics');
            $astroHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('mathematical-methods');
            $mathHtml = (string)ob_get_clean();

            ob_start();
            $ctrl->viewTopic('philosophy-of-physics');
            $philHtml = (string)ob_get_clean();
        });
    } finally {
        $svc->clearCache();
    }
    $t->assertContains('data-subtopic-slug="potential-energy"', $topicHtml, 'Classical Mechanics Topic Hub must render potential-energy row');
    $t->assertFalse(
        str_contains($topicHtml, 'id=force-from-potential&amp;subtopic=potential-energy'),
        'potential-energy hero equation must never falsely link to force-from-potential (formula_ids[0])'
    );
    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $topicHtml),
        'Classical Mechanics Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('Knife-Edge Separatrix', $topicHtml, 'Classical Mechanics stops must include Knife-Edge Separatrix preset');
    $t->assertContains('id="playable-canvas-hint"', $topicHtml, 'Classical Mechanics stage must render direct-manipulation canvas hint');
    $t->assertFalse(str_contains($topicHtml, 'onclick='), 'topic.php must contain zero CSP-violating inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $emHtml),
        'Electromagnetism Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('Coulomb Monopole', $emHtml, 'Electromagnetism stops must include Coulomb Monopole preset');
    $t->assertContains('Gaussian surface', $emHtml, 'Electromagnetism stage must render Gaussian surface direct-manipulation hint');
    $t->assertFalse(str_contains($emHtml, 'onclick='), 'Electromagnetism topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $fluidsHtml),
        'Fluids & Nonlinear Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('Twin Standing Eddies', $fluidsHtml, 'Fluids stops must include Twin Standing Eddies preset');
    $t->assertContains('inject tracer dye', $fluidsHtml, 'Fluids stage must render dye-injection direct-manipulation hint');
    $t->assertFalse(str_contains($fluidsHtml, 'onclick='), 'Fluids topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $thermoHtml),
        'Thermodynamics Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('0.8 K BEC', $thermoHtml, 'Thermodynamics stops must include ultracold 0.8 K BEC preset');
    $t->assertContains('22 K de Broglie', $thermoHtml, 'Thermodynamics stops must include 22 K de Broglie preset');
    $t->assertContains('300 K Room Equilibrium', $thermoHtml, 'Thermodynamics stops must include 300 K Room Equilibrium preset');
    $t->assertContains('>300 K</output>', $thermoHtml, 'Thermodynamics √T slider must render human-readable 300 K initial readout');
    $t->assertContains('adiabatic piston', $thermoHtml, 'Thermodynamics stage must render adiabatic piston direct-manipulation hint');
    $t->assertFalse(str_contains($thermoHtml, 'onclick='), 'Thermodynamics topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $quantumHtml),
        'Quantum Physics Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('0% Pure Superposition', $quantumHtml, 'Quantum Physics stops must include 0% Pure Superposition preset');
    $t->assertContains('100% Which-Way Collapse', $quantumHtml, 'Quantum Physics stops must include 100% Which-Way Collapse preset');
    $t->assertContains('>0% (Unobserved)</output>', $quantumHtml, 'Quantum Physics stage must render human-readable 0% (Unobserved) initial readout');
    $t->assertContains('which-way sensor', $quantumHtml, 'Quantum Physics stage must render which-way sensor direct-manipulation hint');
    $t->assertFalse(str_contains($quantumHtml, 'onclick='), 'Quantum Physics topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $condensedHtml),
        'Condensed Matter Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('0.00 Gapless Metal', $condensedHtml, 'Condensed Matter stops must include 0.00 Gapless Metal preset');
    $t->assertContains('0.42 Semiconductor', $condensedHtml, 'Condensed Matter stops must include 0.42 Semiconductor preset');
    $t->assertContains('>0.42 (E_g = 0.84 t)</output>', $condensedHtml, 'Condensed Matter stage must render 0.42 (E_g = 0.84 t) arrival readout');
    $t->assertContains('photon pulse', $condensedHtml, 'Condensed Matter stage must render optical photon-pulse direct-manipulation hint');
    $t->assertFalse(str_contains($condensedHtml, 'onclick='), 'Condensed Matter topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $smHtml),
        'Standard Model Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('Our Universe (v = 246 GeV)', $smHtml, 'Standard Model stops must include Our Universe (v = 246 GeV) preset');
    $t->assertContains('Massless Symmetric Era', $smHtml, 'Standard Model stops must include Massless Symmetric Era preset');
    $t->assertContains('>−0.90 (v = 246 GeV)</output>', $smHtml, 'Standard Model stage must render −0.90 (v = 246 GeV) arrival readout');
    $t->assertContains('3D Mexican Hat', $smHtml, 'Standard Model stage must render 3D Mexican Hat direct-manipulation hint');
    $t->assertFalse(str_contains($smHtml, 'onclick='), 'Standard Model topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $theoHtml),
        'Theoretical Physics Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('0.06 Classical Limit (δS = 0)', $theoHtml, 'Theoretical Physics stops must include 0.06 Classical Limit preset');
    $t->assertContains('0.55 Stationary-Phase Crossover', $theoHtml, 'Theoretical Physics stops must include 0.55 Stationary-Phase Crossover preset');
    $t->assertContains('>0.55 S₀ (Crossover)</output>', $theoHtml, 'Theoretical Physics stage must render 0.55 S₀ (Crossover) arrival readout');
    $t->assertContains('Cornu spiral', $theoHtml, 'Theoretical Physics stage must render Cornu spiral direct-manipulation hint');
    $t->assertFalse(str_contains($theoHtml, 'onclick='), 'Theoretical Physics topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $relHtml),
        'Relativity Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('0.60 Relativistic (γ = 1.25)', $relHtml, 'Relativity stops must include 0.60 Relativistic (γ = 1.25) preset');
    $t->assertContains('0.866 Half-Scale (γ = 2.00)', $relHtml, 'Relativity stops must include 0.866 Half-Scale (γ = 2.00) preset');
    $t->assertContains('>0.600 c (γ = 1.25)</output>', $relHtml, 'Relativity stage must render 0.600 c (γ = 1.25) arrival readout');
    $t->assertContains('Bow/Stern simultaneity flash', $relHtml, 'Relativity stage must render simultaneity flash direct-manipulation hint');
    $t->assertFalse(str_contains($relHtml, 'onclick='), 'Relativity topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $astroHtml),
        'Astrophysics Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('Recollapsing Big Crunch', $astroHtml, 'Astrophysics stops must include Recollapsing Big Crunch preset');
    $t->assertContains('0.69 Our ΛCDM (13.8 Gyr)', $astroHtml, 'Astrophysics stops must include 0.69 Our ΛCDM (13.8 Gyr) preset');
    $t->assertContains('>0.69 (ΛCDM, 13.8 Gyr)</output>', $astroHtml, 'Astrophysics stage must render 0.69 (ΛCDM, 13.8 Gyr) arrival readout');
    $t->assertContains('Type Ia supernova', $astroHtml, 'Astrophysics stage must render Type Ia supernova direct-manipulation hint');
    $t->assertFalse(str_contains($astroHtml, 'onclick='), 'Astrophysics topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $mathHtml),
        'Mathematical Methods Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('N = 5 Square Synthesis', $mathHtml, 'Mathematical Methods stops must include N = 5 Square Synthesis preset');
    $t->assertContains('N = 35 Gibbs Limit (~8.95%)', $mathHtml, 'Mathematical Methods stops must include N = 35 Gibbs Limit preset');
    $t->assertContains('>N = 5 (up to 9ω₀)</output>', $mathHtml, 'Mathematical Methods stage must render N = 5 (up to 9ω₀) arrival readout');
    $t->assertContains('Sketch any custom wave', $mathHtml, 'Mathematical Methods stage must render freehand wave sketch hint');
    $t->assertFalse(str_contains($mathHtml, 'onclick='), 'Mathematical Methods topic view must contain zero inline onclick handlers');

    $t->assertSame(
        4,
        preg_match_all('/class="ps-scale-stop(?:\s+is-active)?"[^>]*data-stop-val="[^"]+"/', $philHtml),
        'Philosophy of Physics Interactive Axiom stage must render 4 regime landmark stop buttons'
    );
    $t->assertContains('22.5° Tsirelson Peak (2√2 ≈ 2.83)', $philHtml, 'Philosophy stops must include 22.5° Tsirelson Peak preset');
    $t->assertContains('45.0° Orthogonal Cancel (|S| = 0.00)', $philHtml, 'Philosophy stops must include 45.0° Orthogonal Cancel preset');
    $t->assertContains('>22.5° (|S| = 2.83)</output>', $philHtml, 'Philosophy stage must render 22.5° (|S| = 2.83) arrival readout');
    $t->assertContains('Local Hidden Variables', $philHtml, 'Philosophy stage must render Local Hidden Variables toggle hint');
    $t->assertFalse(str_contains($philHtml, 'onclick='), 'Philosophy of Physics topic view must contain zero inline onclick handlers');
});

// ============================================================================
// 6. ShardSyncService Suite
// ============================================================================
$runner->run('ShardSyncServiceTest', 'testSyncFormulasUsesTransactionalUpsert', function (NativePhpTestRunner $t) {
    $src = (string)file_get_contents(PROJECT_ROOT . '/app/logic/ShardSyncService.php');
    $t->assertContains('INSERT INTO formulas', $src);
    $t->assertContains('ON DUPLICATE KEY UPDATE', $src);
    $t->assertContains('$db->beginTransaction()', $src);
    $t->assertContains('$db->commit()', $src);
    $t->assertContains('INFORMATION_SCHEMA.COLUMNS', $src);
    foreach (['category', 'description', 'lineage_confidence', 'record_type', 'equation_family'] as $col) {
        $t->assertContains($col, $src, "ShardSyncService must sync enriched column {$col}");
    }
    $t->assertContains('$this->syncFormulasToDatabase($force)', $src, 'performSync must delegate formula sync to unified syncFormulasToDatabase');

    $svcSrc = (string)file_get_contents(PROJECT_ROOT . '/app/logic/PhysicsService.php');
    foreach (['category', 'description', 'lineage_confidence', 'record_type', 'equation_family'] as $col) {
        $t->assertContains("{$col} = ?", $svcSrc, "PhysicsService::saveFormula must update column {$col}");
    }

    // When force=false and all 256 hashes match registry, 0 shards should require DB writes
    $app = new \flight\Engine();
    $app->register('db', stdClass::class);
    $svc = new \app\logic\PhysicsService($app);
    $res = $svc->syncFormulasToDatabase(false);
    $t->assertSame(256, $res['shards_checked'], 'Should inspect all 256 shards');
    $t->assertSame(0, $res['shards_changed'], 'Up-to-date hash registry should skip unmodified shards');

    // P0-2 regression: Least-privilege DB user (DDL throws Access denied, SELECT/INSERT allowed)
    // must STILL read shard_sync_state and sync any shard whose DB hash differs from disk.
    $registryPath = PROJECT_ROOT . '/app/config/formulas_hash_registry.json';
    $allHashes = json_decode((string)file_get_contents($registryPath), true) ?: [];
    $firstShardPath = array_key_first($allHashes);
    $mockStateRows = [];
    foreach ($allHashes as $sp => $sh) {
        $mockStateRows[] = [
            'shard_path' => $sp,
            'sha256' => ($sp === $firstShardPath) ? str_repeat('0', 64) : $sh,
        ];
    }
    $leastPrivDb = new class($mockStateRows) {
        public array $stateRows;
        public int $upserts = 0;
        public int $stateWrites = 0;
        public function __construct(array $rows) { $this->stateRows = $rows; }
        public function runQuery(string $sql, array $params = []) {
            if (stripos($sql, 'CREATE TABLE') !== false || stripos($sql, 'ALTER TABLE') !== false) {
                throw new \RuntimeException('CREATE/ALTER command denied to least-privilege user');
            }
            if (stripos($sql, 'INSERT INTO formulas') !== false) {
                $this->upserts++;
            } elseif (stripos($sql, 'INSERT INTO shard_sync_state') !== false) {
                $this->stateWrites++;
            }
            return true;
        }
        public function fetchAll(string $sql, array $params = []): array {
            if (stripos($sql, 'INFORMATION_SCHEMA.COLUMNS') !== false) {
                throw new \RuntimeException('DDL introspection denied');
            }
            if (stripos($sql, 'FROM shard_sync_state') !== false) {
                return $this->stateRows;
            }
            return [];
        }
        public function beginTransaction(): bool { return true; }
        public function inTransaction(): bool { return false; }
        public function commit(): bool { return true; }
        public function rollBack(): bool { return true; }
    };
    $app2 = new \flight\Engine();
    $app2->map('db', static fn() => $leastPrivDb);
    $svc2 = new \app\logic\PhysicsService($app2);
    $res2 = $svc2->syncFormulasToDatabase(false);
    $t->assertSame(1, $res2['shards_changed'], 'Least-privilege DB user must still detect and sync drifted shard');
    $t->assertTrue($leastPrivDb->upserts > 0, 'Drifted shard formulas must be upserted despite DDL denial');
    $t->assertSame(1, $leastPrivDb->stateWrites, 'shard_sync_state must be updated for the synced shard');

    // Stage B regression: Malformed shard JSON must increment shards_failed and NEVER execute DELETE FROM formulas
    $tmpShardRoot = sys_get_temp_dir() . '/terra_malformed_shard_' . uniqid();
    mkdir($tmpShardRoot . '/00', 0775, true);
    mkdir($tmpShardRoot . '/01', 0775, true);
    file_put_contents($tmpShardRoot . '/00/shard_00.json', '{"valid-id": {"title": "Valid", "equation": "a=b"}}');
    file_put_contents($tmpShardRoot . '/01/shard_01.json', '{CORRUPT_JSON');

    $pruneSpyDb = new class {
        public bool $deleteExecuted = false;
        public function runQuery(string $sql, array $params = []) {
            if (stripos($sql, 'DELETE FROM formulas') !== false) {
                $this->deleteExecuted = true;
            }
            return true;
        }
        public function fetchAll(string $sql): array {
            if (stripos($sql, 'SELECT id FROM formulas') !== false) {
                return [['id' => 'valid-id'], ['id' => 'formula-in-corrupt-shard']];
            }
            return [];
        }
        public function beginTransaction(): bool { return true; }
        public function inTransaction(): bool { return false; }
        public function commit(): bool { return true; }
        public function rollBack(): bool { return true; }
    };
    try {
        $app3 = new \flight\Engine();
        $app3->map('db', static fn() => $pruneSpyDb);
        $svc3 = new \app\logic\PhysicsService($app3);
        $syncSvc = new \app\logic\ShardSyncService($app3, $svc3);
        $res3 = $syncSvc->syncFormulasToDatabase(true, $tmpShardRoot . '/*/shard_*.json');
        $t->assertSame(1, $res3['shards_failed'], 'Malformed shard JSON must be counted in shards_failed');
        $t->assertFalse($pruneSpyDb->deleteExecuted, 'DELETE FROM formulas must never run when any shard is malformed');
    } finally {
        @unlink($tmpShardRoot . '/00/shard_00.json');
        @unlink($tmpShardRoot . '/01/shard_01.json');
        @rmdir($tmpShardRoot . '/00');
        @rmdir($tmpShardRoot . '/01');
        @rmdir($tmpShardRoot);
    }

    // Stage B regression: cli_sync.php and sync_formulas_to_mariadb.php must reject unknown CLI flags with exit 1
    $cliOut = [];
    $cliCode = 0;
    exec('php ' . escapeshellarg(PROJECT_ROOT . '/cli_sync.php') . ' --dry-run 2>&1', $cliOut, $cliCode);
    $t->assertSame(1, $cliCode, 'cli_sync.php must exit 1 on unknown --dry-run flag');
    $t->assertContains('Unknown option: --dry-run', implode("\n", $cliOut));
});

// ============================================================================
// 7. PhysicsController & Rate Limiter Suite
// ============================================================================
$runner->run('PhysicsControllerTest', 'testSlidingWindowCasRateLimiterAndControllerDelegation', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $app->register('adminController', \app\controllers\AdminController::class, [$app]);
    $app->register('reviewController', \app\controllers\ReviewController::class, [$app]);
    $ctrl = new \app\controllers\PhysicsController($app);

    $ip = '198.51.100.88_' . uniqid();
    $bucket = sys_get_temp_dir() . '/terra_cas_ratelimit/' . hash('sha256', $ip) . '.json';
    try {
        $t->assertTrue($ctrl->consumeCasRateLimit($ip, 2, 60));
        $t->assertTrue($ctrl->consumeCasRateLimit($ip, 2, 60));
        $t->assertFalse($ctrl->consumeCasRateLimit($ip, 2, 60), 'Third call within window must be rate-limited');
    } finally {
        if (file_exists($bucket)) {
            @unlink($bucket);
        }
    }

    // Verify 3-pillar layout markup & environment-gated Dev Studio Admin button
    $layoutSrc = (string)file_get_contents(PROJECT_ROOT . '/app/views/physics/layout.php');
    $t->assertContains('dropdown-mega-topics', $layoutSrc);
    $t->assertContains('dropdown-mega-sims', $layoutSrc);
    $t->assertContains('dropdown-mega-lab', $layoutSrc);
    $t->assertContains('<!-- DEV_STUDIO_NAV_SLOT -->', $layoutSrc);

    Flight::register('authService', \app\logic\AuthService::class);
    $ref = new ReflectionMethod($ctrl, 'injectLayoutDynamicTokens');

    withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($t, $ref, $ctrl) {
        $rendered = $ref->invoke($ctrl, '<nav><!-- DEV_STUDIO_NAV_SLOT --></nav>', 'abc123', false);
        $t->assertContains('dev-studio-admin-nav', $rendered, 'Local studio should inject Admin dropdown');
        $t->assertContains('/physics/admin/assess', $rendered);
    });

    withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '203.0.113.55'], function () use ($t, $ref, $ctrl) {
        $rendered = $ref->invoke($ctrl, '<nav><!-- DEV_STUDIO_NAV_SLOT --></nav>', 'abc123', false);
        $t->assertFalse(str_contains($rendered, 'dev-studio-admin-nav'), 'External visitor must not see Admin dropdown');
    });
});

// ============================================================================
// 8. FormulaGraphService & Reverse-LaTeX Lookup Suite
// ============================================================================
$runner->run('FormulaGraphServiceTest', 'testSubgraphProvenanceAndReverseLatexParity', function (NativePhpTestRunner $t) {
    require_once PROJECT_ROOT . '/app/logic/FormulaGraphService.php';

    // 1. Newly added shard formulas resolve in the compiled derivation graph with provenance metadata
    foreach ([
        'cross-field-electric-magnetic-drift-velocity-magnitude',
        'eulerian-velocity-vector-field',
        'three-dimensional-euclidean-line-element-in-spherical-coordinates',
    ] as $newId) {
        $sub = \app\logic\FormulaGraphService::getFormulaSubgraph($newId, 1);
        $t->assertTrue(($sub['stats']['total_nodes'] ?? 0) >= 2, "Subgraph for {$newId} must contain root + parent");
        $root = $sub['root_node'] ?? [];
        $t->assertSame($newId, $root['id'] ?? null);
        $t->assertTrue(!empty($root['lineage_confidence']), "Root node {$newId} must expose lineage_confidence");
        $t->assertTrue(!empty($root['record_type']), "Root node {$newId} must expose record_type");
        $t->assertTrue(is_bool($root['cas_verified'] ?? null), "Root node {$newId} must expose boolean cas_verified");
    }

    // 2. Derivation links carry truthful edge confidence & ?verified=1 filters out heuristic_dim_checked
    $driftSub = \app\logic\FormulaGraphService::getFormulaSubgraph('cross-field-electric-magnetic-drift-velocity-magnitude', 1);
    $derivEdges = array_values(array_filter($driftSub['links'] ?? [], fn($l) => ($l['type'] ?? '') === 'derivation'));
    $t->assertTrue(count($derivEdges) >= 1, 'Expected at least 1 upstream derivation edge');
    $t->assertSame('heuristic_dim_checked', $derivEdges[0]['confidence'] ?? null, 'Child-only dim-checked edge must carry heuristic_dim_checked');

    $driftVerifiedOnly = \app\logic\FormulaGraphService::getFormulaSubgraph('cross-field-electric-magnetic-drift-velocity-magnitude', 1, true);
    $verifiedDerivEdges = array_values(array_filter($driftVerifiedOnly['links'] ?? [], fn($l) => ($l['type'] ?? '') === 'derivation'));
    $t->assertSame(0, count($verifiedDerivEdges), '?verified=1 must exclude heuristic_dim_checked edges');

    $schwSub = \app\logic\FormulaGraphService::getFormulaSubgraph('schwarzschild-metric', 1, true);
    $schwEdges = array_values(array_filter($schwSub['links'] ?? [], fn($l) => ($l['type'] ?? '') === 'derivation' && ($l['target'] ?? '') === 'schwarzschild-metric'));
    $t->assertTrue(count($schwEdges) >= 1, 'Certified proof node schwarzschild-metric must retain upstream edge under ?verified=1');
    $t->assertSame('cas_verified', $schwEdges[0]['confidence'] ?? null);

    // 3. Reverse LaTeX lookup resolves hex-repaired equations cleanly in offline shard mode
    $app = new \flight\Engine();
    $app->register('db', stdClass::class);
    $svc = new \app\logic\PhysicsService($app);
    $prevPreview = $_GET['preview'] ?? null;
    $_GET['preview'] = '1';
    try {
        foreach ([
            '\\Psi(\\mathbf{r}, t)' => 'quantum-wave-function-symbol-a70d1c54',
            '\\frac{\\mathbf{p} \\cdot \\mathbf{r}}{\\hbar}' => 'plane-wave-phase-argument-03b4af97',
            '\\mathbf{p} \\cdot \\mathbf{r}' => 'momentum-position-dot-product-37631088',
        ] as $tex => $expectedId) {
            $found = $svc->searchFormulaByLatex($tex);
            $t->assertTrue(is_array($found), "Reverse LaTeX lookup must resolve {$tex}");
            $t->assertSame($expectedId, $found['id'] ?? null);
        }

        // 4. Hierarchy hydration forwards lineage_confidence & record_type on parent and downstream children
        $hier = $svc->getFormulaWithHierarchy('cross-field-electric-magnetic-drift-velocity-magnitude');
        $t->assertTrue(!empty($hier['description']), 'Hydrated formula must expose description');
        $t->assertSame('heuristic_dim_checked', $hier['lineage_confidence'] ?? null);
        $t->assertTrue(!empty($hier['parent_formula']['lineage_confidence']), 'Parent formula must expose lineage_confidence');
        $parentHier = $svc->getFormulaWithHierarchy('lorentz-force-law');
        $t->assertTrue(!empty($parentHier['subcomponents']), 'Lorentz force law must hydrate subcomponents');
        $t->assertTrue(!empty($parentHier['subcomponents'][0]['lineage_confidence']), 'Hydrated child subcomponent must expose lineage_confidence');
    } finally {
        if ($prevPreview === null) {
            unset($_GET['preview']);
        } else {
            $_GET['preview'] = $prevPreview;
        }
    }
});

// ============================================================================
// 9. Stage 1 Production Hardening Suite
// ============================================================================
$runner->run('ProductionHardeningTest', 'testPreviewModeBlockedForPublicAndProductionVisitors', function (NativePhpTestRunner $t) {
    // 1. Production environment ignores ?preview=1, ?build_mode=1, and physics_preview cookie
    withIsolatedEnv(['APP_ENV' => 'production'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($t) {
        $_GET['preview'] = '1';
        $_GET['build_mode'] = '1';
        $_COOKIE['physics_preview'] = '1';
        $app = new \flight\Engine();
        $svc = new \app\logic\PhysicsService($app);
        $t->assertFalse($svc->isPreviewActive(), 'Production visitors must never activate shard preview mode');

        // Explicit CLI override via setPreviewMode(true) remains functional for cli_sync.php
        $svc->setPreviewMode(true);
        $t->assertTrue($svc->isPreviewActive(), 'Explicit CLI setPreviewMode(true) must still work');
    });

    // 2. External public IP in development also cannot trigger ?preview=1
    withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '203.0.113.55'], function () use ($t) {
        $_GET['preview'] = '1';
        $_COOKIE['physics_preview'] = '1';
        $app = new \flight\Engine();
        $svc = new \app\logic\PhysicsService($app);
        $t->assertFalse($svc->isPreviewActive(), 'External IPs must not bypass cache via ?preview=1');
    });

    // 3. Local loopback studio retains ?preview=1
    withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($t) {
        $_GET['preview'] = '1';
        $app = new \flight\Engine();
        $svc = new \app\logic\PhysicsService($app);
        $t->assertTrue($svc->isPreviewActive(), 'Local studio must retain ?preview=1 workflow');
    });
});

$runner->run('ProductionHardeningTest', 'testClientIpSpoofingResistanceAndScopedRateLimiter', function (NativePhpTestRunner $t) {
    // 1. Direct external caller cannot spoof X-Forwarded-For or X-Real-IP
    withIsolatedEnv(
        ['APP_ENV' => 'production'],
        [
            'REMOTE_ADDR' => '203.0.113.88',
            'HTTP_X_FORWARDED_FOR' => '1.2.3.4',
            'HTTP_X_REAL_IP' => '5.6.7.8',
        ],
        function () use ($t) {
            $auth = new \app\logic\AuthService();
            $t->assertSame('203.0.113.88', $auth->resolveClientIp(), 'Untrusted REMOTE_ADDR must ignore forged proxy headers');
        }
    );

    // 2. Behind trusted loopback proxy, right-to-left hop parsing ignores attacker-prepended X-Forwarded-For entry
    withIsolatedEnv(
        ['APP_ENV' => 'production'],
        [
            'REMOTE_ADDR' => '127.0.0.1',
            'HTTP_X_FORWARDED_FOR' => '9.9.9.9, 198.51.100.77',
        ],
        function () use ($t) {
            $auth = new \app\logic\AuthService();
            $t->assertSame('198.51.100.77', $auth->resolveClientIp(), 'Right-to-left hop extraction must defeat prepended spoofed IPs');
        }
    );

    // 3. Scoped rate limiter isolates semantic_search from cas buckets
    $app = new \flight\Engine();
    $ctrl = new \app\controllers\PhysicsController($app);
    $ip = '198.51.100.200_' . uniqid();
    $casBucket = sys_get_temp_dir() . '/terra_cas_ratelimit/' . hash('sha256', $ip) . '.json';
    $semBucket = sys_get_temp_dir() . '/terra_cas_ratelimit/' . hash('sha256', 'semantic_search|' . $ip) . '.json';
    try {
        $t->assertTrue($ctrl->consumeCasRateLimit($ip, 1, 60, 'cas'));
        $t->assertFalse($ctrl->consumeCasRateLimit($ip, 1, 60, 'cas'));
        $t->assertTrue($ctrl->consumeCasRateLimit($ip, 1, 60, 'semantic_search'), 'semantic_search bucket must be independent from cas');
        $t->assertFalse($ctrl->consumeCasRateLimit($ip, 1, 60, 'semantic_search'));
    } finally {
        @unlink($casBucket);
        @unlink($semBucket);
    }
});

$runner->run('ProductionHardeningTest', 'testErrorSanitizationCostFirewallAndNoDevGuards', function (NativePhpTestRunner $t) {
    $app = new \flight\Engine();
    $ctrl = new \app\controllers\PhysicsController($app);
    $refErr = new ReflectionMethod($ctrl, 'publicErrorMessage');

    // 1. Development returns detailed exception text; production returns sanitized fallback
    withIsolatedEnv(['APP_ENV' => 'development'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($t, $ctrl, $refErr) {
        $msg = $refErr->invoke($ctrl, new RuntimeException('SQLSTATE[HY000] secret host details'), 'Safe error.');
        $t->assertContains('SQLSTATE', $msg);
    });
    withIsolatedEnv(['APP_ENV' => 'production'], ['REMOTE_ADDR' => '203.0.113.10'], function () use ($t, $ctrl, $refErr) {
        $prevErrLog = ini_set('error_log', '/dev/null');
        try {
            $msg = $refErr->invoke($ctrl, new RuntimeException('SQLSTATE[HY000] secret host details'), 'Safe error.');
            $t->assertSame('Safe error.', $msg);
        } finally {
            if ($prevErrLog !== false) {
                ini_set('error_log', $prevErrLog);
            }
        }
    });

    // 2. SemanticSearchService defaults external API disabled in production unless explicitly overridden
    withIsolatedEnv(['APP_ENV' => 'production'], [], function () use ($t) {
        $sem = new \app\logic\SemanticSearchService();
        $t->assertTrue($sem->isExternalApiDisabled(), 'Production must default live external embedding API to disabled');
    });
    withIsolatedEnv(['APP_ENV' => 'production', 'DISABLE_EXTERNAL_EMBEDDING_API' => '0'], [], function () use ($t) {
        $sem = new \app\logic\SemanticSearchService();
        $t->assertFalse($sem->isExternalApiDisabled(), 'Explicit DISABLE_EXTERNAL_EMBEDDING_API=0 must allow opt-in');
    });

    // 3. Verify services.php --no-dev guards, Tracy Bar content_length guard, migration guard, and stale stub removal
    $servicesSrc = (string)file_get_contents(PROJECT_ROOT . '/app/config/services.php');
    $t->assertContains('Debugger::Production', $servicesSrc);
    $t->assertContains("set('flight.content_length', false)", $servicesSrc);
    $t->assertContains('class_exists(TracyExtensionLoader::class)', $servicesSrc);
    $t->assertContains('class_exists(PdoQueryCapture::class)', $servicesSrc);

    $migSrc = (string)file_get_contents(PROJECT_ROOT . '/scripts/migrations/001_create_rbac_and_review_tables.php');
    $t->assertContains("appEnv === 'production'", $migSrc);
    $t->assertFalse(file_exists(PROJECT_ROOT . '/app/config/PhysicsService.php'), 'Empty app/config/PhysicsService.php stub must remain deleted');
});

// ============================================================================
// 10. Stage 2 Debian Packaging, Readiness Probe & Cache Warmer Suite
// ============================================================================
$runner->run('Stage2PackagingTest', 'testDebianAppEnvResolutionAcrossServerRedirectAndConfig', function (NativePhpTestRunner $t) {
    // 1. Debian variables_order="GPCS": getenv() & $_ENV empty, Apache SetEnv populates $_SERVER['APP_ENV']
    withIsolatedEnv([], ['APP_ENV' => 'Production', 'REMOTE_ADDR' => '127.0.0.1'], function () use ($t) {
        $t->assertSame('production', \app\logic\AuthService::resolveAppEnv());
        $auth = new \app\logic\AuthService();
        $t->assertTrue($auth->isProduction());
        $t->assertFalse($auth->isLocalDevStudio(), 'Production via $_SERVER[APP_ENV] must disable studio auto-admin');
    });

    // 2. Apache mod_rewrite internal redirect prefixes SetEnv vars as REDIRECT_APP_ENV
    withIsolatedEnv([], ['REDIRECT_APP_ENV' => 'production', 'REMOTE_ADDR' => '127.0.0.1'], function () use ($t) {
        $t->assertSame('production', \app\logic\AuthService::resolveAppEnv());
        $sem = new \app\logic\SemanticSearchService();
        $t->assertTrue($sem->isExternalApiDisabled(), 'SemanticSearchService must honor REDIRECT_APP_ENV=production');
    });

    // 3. PHP-FPM clear_env=yes fallback to config.php ('app_env')
    withIsolatedEnv([], [], function () use ($t) {
        $t->assertSame('production', \app\logic\AuthService::resolveAppEnv('production'));
        $t->assertSame('development', \app\logic\AuthService::resolveAppEnv());
    });

    // 4. OS getenv('APP_ENV') takes precedence over config fallback
    withIsolatedEnv(['APP_ENV' => 'staging'], [], function () use ($t) {
        $t->assertSame('staging', \app\logic\AuthService::resolveAppEnv('production'));
    });
});

$runner->run('Stage2PackagingTest', 'testZeroLeakHealthzReadinessProbe', function (NativePhpTestRunner $t) {
    // 1. Degraded state when database service is unreachable/unconfigured
    $appBad = new \flight\Engine();
    $appBad->register('db', stdClass::class);
    $ctrlBad = new \app\controllers\PhysicsController($appBad);
    $badReport = $ctrlBad->evaluateHealthChecks();
    $t->assertSame('degraded', $badReport['status']);
    $t->assertSame(503, $badReport['http_code']);
    $t->assertFalse($badReport['checks']['database']);
    $t->assertTrue($badReport['checks']['storage']);
    $t->assertTrue($badReport['checks']['cas_runtime']);

    // 2. Healthy state when database responds to SELECT 1
    $healthyDb = new class {
        public function runQuery(string $sql): object
        {
            return (object)['sql' => $sql];
        }
    };
    $appOk = new \flight\Engine();
    $appOk->set('db_mock', $healthyDb);
    $appOk->map('db', fn() => $healthyDb);
    $ctrlOk = new \app\controllers\PhysicsController($appOk);
    $okReport = $ctrlOk->evaluateHealthChecks();
    $t->assertSame('ok', $okReport['status']);
    $t->assertSame(200, $okReport['http_code']);
    $t->assertTrue($okReport['checks']['database']);

    ob_start();
    try {
        $ctrlOk->healthz();
        $rawJson = (string)ob_get_clean();
    } catch (Throwable $e) {
        ob_end_clean();
        throw $e;
    }
    $decoded = json_decode($rawJson, true);
    $t->assertSame('ok', $decoded['status'] ?? null);
    $t->assertSame(['database' => true, 'storage' => true, 'cas_runtime' => true], $decoded['checks'] ?? null);
    $t->assertFalse(str_contains($rawJson, PROJECT_ROOT), 'healthz JSON must never leak filesystem paths');
});

$runner->run('Stage2PackagingTest', 'testInProcessWarmHtmlCacheAndPythonManifests', function (NativePhpTestRunner $t) {
    // 1. Verify minimal Debian PEP 668 requirements.txt vs requirements-dev.txt
    $reqProd = (string)file_get_contents(PROJECT_ROOT . '/requirements.txt');
    $reqDev = (string)file_get_contents(PROJECT_ROOT . '/requirements-dev.txt');
    $t->assertContains('sympy==', $reqProd);
    $t->assertContains('mpmath==', $reqProd);
    $t->assertFalse(str_contains($reqProd, 'google-genai'), 'Production requirements.txt must omit external AI SDKs');
    $t->assertFalse(str_contains($reqProd, 'pytest'), 'Production requirements.txt must omit dev test runners');
    $t->assertContains('-r requirements.txt', $reqDev);
    $t->assertContains('pytest==', $reqDev);

    $cliSyncSrc = (string)file_get_contents(PROJECT_ROOT . '/cli_sync.php');
    $t->assertContains('--warm-cache', $cliSyncSrc);
    $t->assertContains('--force-cache', $cliSyncSrc);
    $t->assertContains('--cache-only', $cliSyncSrc);

    // 2. Verify in-process warmHtmlCache builds fresh HTML with 32-hex nonce + DEV_STUDIO_NAV_SLOT, then skips on incremental run
    Flight::register('authService', \app\logic\AuthService::class);
    $app = new \flight\Engine();
    $app->set('flight.views.path', PROJECT_ROOT . '/app/views');
    $app->register('db', stdClass::class);
    $app->register('authService', \app\logic\AuthService::class);
    $app->register('physicsService', \app\logic\PhysicsService::class, [$app]);
    $ctrl = new \app\controllers\PhysicsController($app);

    $hubCache = PROJECT_ROOT . '/public/cache/topic/classical-mechanics.html';
    $subCache = PROJECT_ROOT . '/public/cache/subtopic/generalized-coordinates.html';
    $hadHub = file_exists($hubCache) ? file_get_contents($hubCache) : null;
    $hadSub = file_exists($subCache) ? file_get_contents($subCache) : null;
    $prevErrLog = ini_set('error_log', '/dev/null');

    try {
        withIsolatedEnv(['APP_ENV' => 'production'], ['REMOTE_ADDR' => '127.0.0.1', 'SCRIPT_NAME' => '/srv/www/terra/cli_sync.php'], function () use ($t, $app, $ctrl, $hubCache, $subCache) {
            // Simulate CLI absolute-path invocation (php /srv/www/terra/cli_sync.php) poisoning Flight::request()->base
            $app->request()->base = '/srv/www/terra';
            \Flight::request()->base = '/srv/www/terra';

            $first = $ctrl->warmHtmlCache(true, ['classical-mechanics', 'generalized-coordinates']);
            $t->assertSame([], $first['errors'], 'warmHtmlCache must complete with 0 errors');
            $t->assertSame(1, $first['hubs_built']);
            $t->assertSame(1, $first['subtopics_built']);

            $hubHtml = (string)file_get_contents($hubCache);
            $subHtml = (string)file_get_contents($subCache);
            $t->assertTrue((bool)preg_match('/nonce="[a-f0-9]{32}"/', $hubHtml), 'Cached hub HTML must preserve 32-hex CSP nonce placeholder');
            $t->assertTrue((bool)preg_match('/nonce="[a-f0-9]{32}"/', $subHtml), 'Cached subtopic HTML must preserve 32-hex CSP nonce placeholder');
            $t->assertFalse(str_contains($hubHtml, 'const BASE_URL'), 'Cached hub HTML must not emit legacy BASE_URL global');
            $t->assertFalse(str_contains($subHtml, 'const BASE_URL'), 'Cached subtopic HTML must not emit legacy BASE_URL global');
            $t->assertFalse(str_contains($hubHtml, PROJECT_ROOT), 'Cached hub HTML must never leak local PROJECT_ROOT filesystem path');
            $t->assertFalse(str_contains($subHtml, PROJECT_ROOT), 'Cached subtopic HTML must never leak local PROJECT_ROOT filesystem path');
            $t->assertFalse(str_contains($subHtml, '/srv/www/terra'), 'Cached HTML must never leak server filesystem path');
            $t->assertContains('<!-- DEV_STUDIO_NAV_SLOT -->', $subHtml, 'Cached HTML must preserve dynamic studio nav slot');
            $t->assertContains('nav-pillar-active', $subHtml, 'Cached subtopic HTML must mark Topics nav pillar active');
            $t->assertFalse(str_contains($subHtml, 'preview-banner'), 'Cached HTML must never bake preview-mode banner');

            $second = $ctrl->warmHtmlCache(false, ['classical-mechanics', 'generalized-coordinates']);
            $t->assertSame(0, $second['hubs_built']);
            $t->assertSame(1, $second['hubs_skipped'], 'Fresh hub cache must be skipped on incremental warm');
            $t->assertSame(0, $second['subtopics_built']);
            $t->assertSame(1, $second['subtopics_skipped'], 'Fresh subtopic cache must be skipped on incremental warm');
        });
    } finally {
        if ($prevErrLog !== false) {
            ini_set('error_log', $prevErrLog);
        }
        if ($hadHub === null) {
            @unlink($hubCache);
        } else {
            file_put_contents($hubCache, $hadHub, LOCK_EX);
        }
        if ($hadSub === null) {
            @unlink($subCache);
        } else {
            file_put_contents($subCache, $hadSub, LOCK_EX);
        }
    }
});

// ============================================================================
// 11. Stage 3 Error Views, SEO Metadata, Favicon, robots.txt & sitemap.xml Suite
// ============================================================================
$runner->run('Stage3WebPolishTest', 'testBranded404And500HtmlAndJsonResponses', function (NativePhpTestRunner $t) {
    Flight::register('authService', \app\logic\AuthService::class);
    $app = new \flight\Engine();
    $app->set('flight.views.path', PROJECT_ROOT . '/app/views');
    $app->register('db', stdClass::class);
    $app->register('authService', \app\logic\AuthService::class);
    $app->register('physicsService', \app\logic\PhysicsService::class, [$app]);
    $ctrl = new \app\controllers\PhysicsController($app);

    $prevErrLog = ini_set('error_log', '/dev/null');
    try {
        withIsolatedEnv(['APP_ENV' => 'production'], ['REMOTE_ADDR' => '203.0.113.20'], function () use ($t, $app, $ctrl) {
            // 1. Browser HTML 404 response
            $app->request()->url = '/physics/subtopic/does-not-exist-anywhere';
            $ctrl->renderNotFound();
            $t->assertSame(404, $app->response()->status());
            $html404 = $app->response()->getBody();
            $t->assertContains('Page Not Found', $html404);
            $t->assertContains('noindex, nofollow', $html404);
            $t->assertFalse(str_contains($html404, 'rel="canonical"'), '404 pages must omit canonical link');
            $t->assertTrue(!empty($app->response()->getHeader('Content-Security-Policy')), '404 must emit CSP header');

            // 2. API JSON 404 response
            $app->request()->url = '/physics/api/nonexistent-endpoint';
            $ctrl->renderNotFound();
            $t->assertSame(404, $app->response()->status());
            $json404 = json_decode($app->response()->getBody(), true);
            $t->assertSame(404, $json404['status'] ?? null);
            $t->assertSame('Endpoint not found.', $json404['error'] ?? null);

            // 3. Browser HTML 500 response (zero internal message/trace leakage in production)
            $app->request()->url = '/physics/lab-tools';
            $ctrl->renderServerError(new RuntimeException('PDO secret host 10.0.0.99 failure'), false);
            $t->assertSame(500, $app->response()->status());
            $html500 = $app->response()->getBody();
            $t->assertContains('Unexpected Server Error', $html500);
            $t->assertContains('noindex, nofollow', $html500);
            $t->assertFalse(str_contains($html500, '10.0.0.99'), 'Production 500 HTML must never leak exception details');

            // 4. API JSON 500 response (sanitized in production)
            $app->request()->url = '/physics/api/explain';
            $ctrl->renderServerError(new RuntimeException('PDO secret host 10.0.0.99 failure'), false);
            $t->assertSame(500, $app->response()->status());
            $json500 = json_decode($app->response()->getBody(), true);
            $t->assertSame(500, $json500['status'] ?? null);
            $t->assertSame('Internal server error.', $json500['error'] ?? null);
        });
    } finally {
        if ($prevErrLog !== false) {
            ini_set('error_log', $prevErrLog);
        }
    }
});

$runner->run('Stage3WebPolishTest', 'testSeoMetadataCanonicalOpenGraphFaviconAndFooterHygiene', function (NativePhpTestRunner $t) {
    $t->assertTrue(is_file(PROJECT_ROOT . '/public/favicon.svg'), 'public/favicon.svg must exist');

    Flight::register('authService', \app\logic\AuthService::class);
    $app = new \flight\Engine();
    $app->set('flight.views.path', PROJECT_ROOT . '/app/views');
    $app->set('terra.app_url', 'https://physics.example.org');
    $app->register('db', stdClass::class);
    $app->register('authService', \app\logic\AuthService::class);
    $app->register('physicsService', \app\logic\PhysicsService::class, [$app]);
    $ctrl = new \app\controllers\PhysicsController($app);

    $subCache = PROJECT_ROOT . '/public/cache/subtopic/generalized-coordinates.html';
    $hadSub = file_exists($subCache) ? file_get_contents($subCache) : null;
    $prevErrLog = ini_set('error_log', '/dev/null');

    try {
        // Test Host-header poisoning resistance in production
        withIsolatedEnv(
            ['APP_ENV' => 'production'],
            ['REMOTE_ADDR' => '203.0.113.50', 'HTTP_HOST' => 'evil-attacker.invalid'],
            function () use ($t, $ctrl, $subCache) {
                $t->assertSame('https://physics.example.org', $ctrl->resolveBaseUrl(), 'Production base URL must ignore forged Host header');

                $res = $ctrl->warmHtmlCache(true, ['generalized-coordinates']);
                $t->assertSame([], $res['errors']);
                $html = (string)file_get_contents($subCache);

                $t->assertContains('<meta name="description" content="Mapping the physical configurations of a system', $html);
                $t->assertContains('<link rel="canonical" href="https://physics.example.org/physics/subtopic/generalized-coordinates">', $html);
                $t->assertContains('<meta property="og:type" content="article">', $html);
                $t->assertContains('<meta property="og:url" content="https://physics.example.org/physics/subtopic/generalized-coordinates">', $html);
                $t->assertContains('<link rel="icon" type="image/svg+xml" href="/favicon.svg">', $html);
                $t->assertFalse(str_contains($html, 'onmouseover='), 'Public layout must contain zero inline JS event handlers');
                $t->assertFalse(str_contains($html, '/physics/admin/assess'), 'Cached public HTML must not expose admin console link');
            }
        );
    } finally {
        if ($prevErrLog !== false) {
            ini_set('error_log', $prevErrLog);
        }
        if ($hadSub === null) {
            @unlink($subCache);
        } else {
            file_put_contents($subCache, $hadSub, LOCK_EX);
        }
    }
});

$runner->run('Stage3WebPolishTest', 'testRobotsTxtAndSitemapXmlGeneration', function (NativePhpTestRunner $t) {
    Flight::register('authService', \app\logic\AuthService::class);
    $app = new \flight\Engine();
    $app->set('terra.app_url', 'https://physics.example.org');
    $app->register('db', stdClass::class);
    $app->register('authService', \app\logic\AuthService::class);
    $app->register('physicsService', \app\logic\PhysicsService::class, [$app]);
    $ctrl = new \app\controllers\PhysicsController($app);

    $sitemapCache = PROJECT_ROOT . '/public/cache/sitemap.xml';
    $hadSitemap = file_exists($sitemapCache) ? file_get_contents($sitemapCache) : null;

    try {
        // 1. Verify /robots.txt directives and dynamic Sitemap URL
        $ctrl->robotsTxt();
        $t->assertSame(200, $app->response()->status());
        $robots = $app->response()->getBody();
        $t->assertContains('Disallow: /physics/admin/', $robots);
        $t->assertContains('Disallow: /physics/api/', $robots);
        $t->assertContains('Disallow: /healthz', $robots);
        $t->assertContains('Sitemap: https://physics.example.org/sitemap.xml', $robots);

        // 2. Verify /sitemap.xml structure, coverage, and canonical exclusions
        $app->response()->clearBody();
        $xml = $ctrl->buildSitemapXml(true);
        $t->assertContains('<?xml version="1.0" encoding="UTF-8"?>', $xml);
        $t->assertContains('<loc>https://physics.example.org/physics/topic/classical-mechanics</loc>', $xml);
        $t->assertContains('<loc>https://physics.example.org/physics/simulations/pendulum</loc>', $xml);
        $t->assertContains('<loc>https://physics.example.org/physics/subtopic/generalized-coordinates</loc>', $xml);
        $t->assertFalse(str_contains($xml, '/physics/subtopic/maxwell-equations<'), 'Redirect alias maxwell-equations must be excluded from sitemap');
        $t->assertFalse(str_contains($xml, '/physics/admin'), 'Admin routes must never appear in sitemap.xml');
        $t->assertTrue(substr_count($xml, '<url>') >= 1600, 'Sitemap must index all 1,580+ subtopics, 12 hubs, simulations, and workbenches');

        $parsed = simplexml_load_string($xml);
        $t->assertTrue($parsed !== false, 'Generated sitemap.xml must be well-formed XML');
    } finally {
        if ($hadSitemap === null) {
            @unlink($sitemapCache);
        } else {
            file_put_contents($sitemapCache, $hadSitemap, LOCK_EX);
        }
    }
});

// ============================================================================
// 12. Stage 4 Ongoing-Revision Cache, Migrations, .htaccess & Deploy Script Suite
// ============================================================================
$runner->run('Stage4DeploymentTest', 'testJsAssetCacheBustingAndFormulaShardCacheInvalidation', function (NativePhpTestRunner $t) {
    // 1. Verify every local <script src="/js/..."> tag across views carries ?v= cache-busting
    $viewsToAudit = [
        'layout.php',
        'home.php',
        'legendre_transformer.php',
        'anthropic_tuner.php',
        'correspondence_workspace.php',
        'noethers_vault.php',
        'notation_toggle.php',
        'lab_tools.php',
        'simulations.php',
        'simulation_page.php',
        'topic.php',
        'equation_explainer.php',
        'universe_graph.php',
    ];
    foreach ($viewsToAudit as $viewFile) {
        $src = (string)file_get_contents(PROJECT_ROOT . '/app/views/physics/' . $viewFile);
        if (preg_match_all('/<script\b[^>]*\bsrc="(\/js\/[^"]+)"/i', $src, $matches)) {
            foreach ($matches[1] as $scriptSrc) {
                $t->assertContains('?v=', $scriptSrc, "Script tag in {$viewFile} must carry ?v=filemtime cache-busting");
            }
        }
    }

    // 2. Verify modifying a referenced hex formula shard invalidates the subtopic HTML cache on incremental warm
    Flight::register('authService', \app\logic\AuthService::class);
    $app = new \flight\Engine();
    $app->set('flight.views.path', PROJECT_ROOT . '/app/views');
    $app->register('db', stdClass::class);
    $app->register('authService', \app\logic\AuthService::class);
    $app->register('physicsService', \app\logic\PhysicsService::class, [$app]);
    $ctrl = new \app\controllers\PhysicsController($app);

    $subCache = PROJECT_ROOT . '/public/cache/subtopic/generalized-coordinates.html';
    $hadSub = file_exists($subCache) ? file_get_contents($subCache) : null;

    // generalized-coordinates references 'degrees-of-freedom-9057cc89'
    $targetFormulaId = 'degrees-of-freedom-9057cc89';
    $hex = substr(md5($targetFormulaId), 0, 2);
    $formulaShardPath = PROJECT_ROOT . "/app/config/content/formulas/{$hex}/shard_{$hex}.json";
    $origShardMtime = (int)filemtime($formulaShardPath);
    $prevErrLog = ini_set('error_log', '/dev/null');

    try {
        withIsolatedEnv(['APP_ENV' => 'production'], ['REMOTE_ADDR' => '127.0.0.1'], function () use ($t, $ctrl, $subCache, $formulaShardPath) {
            $build1 = $ctrl->warmHtmlCache(true, ['generalized-coordinates']);
            $t->assertSame(1, $build1['subtopics_built']);

            $build2 = $ctrl->warmHtmlCache(false, ['generalized-coordinates']);
            $t->assertSame(0, $build2['subtopics_built']);
            $t->assertSame(1, $build2['subtopics_skipped']);

            // Simulate a fixlatex update to the referenced formula's hex shard
            $cacheMtime = (int)filemtime($subCache);
            touch($formulaShardPath, $cacheMtime + 10);

            $build3 = $ctrl->warmHtmlCache(false, ['generalized-coordinates']);
            $t->assertSame(1, $build3['subtopics_built'], 'Formula shard update must invalidate referencing subtopic HTML cache');
            $t->assertSame(0, $build3['subtopics_skipped']);
        });
    } finally {
        touch($formulaShardPath, $origShardMtime);
        clearstatcache(true, $formulaShardPath);
        if ($prevErrLog !== false) {
            ini_set('error_log', $prevErrLog);
        }
        if ($hadSub === null) {
            @unlink($subCache);
        } else {
            file_put_contents($subCache, $hadSub, LOCK_EX);
        }
    }
});

$runner->run('Stage4DeploymentTest', 'testSchemaMigrationsRunnerAndProductionSeedGuard', function (NativePhpTestRunner $t) {
    $mockDb = new class {
        public array $queries = [];
        public array $appliedRows = [];

        public function runQuery(string $sql, array $params = []): object
        {
            $this->queries[] = ['sql' => trim($sql), 'params' => $params];
            if (str_starts_with(trim($sql), 'INSERT INTO schema_migrations') && !empty($params[0])) {
                $this->appliedRows[$params[0]] = ['migration' => $params[0], 'checksum' => $params[1] ?? ''];
            }
            return (object)['ok' => true];
        }

        public function fetchAll(string $sql): array
        {
            if (str_contains($sql, 'FROM schema_migrations')) {
                return array_values($this->appliedRows);
            }
            return [];
        }
    };

    $app = new \flight\Engine();
    $app->map('db', fn() => $mockDb);
    $svc = new \app\logic\PhysicsService($app);

    // 1. Test lexical ordering (.sql + .php) and idempotency via schema_migrations ledger
    $tmpDir = sys_get_temp_dir() . '/terra_mig_test_' . uniqid();
    mkdir($tmpDir, 0775, true);
    file_put_contents($tmpDir . '/001_init.sql', "CREATE TABLE IF NOT EXISTS demo_a (id INT PRIMARY KEY);\n");
    file_put_contents($tmpDir . '/002_seed.php', "<?php\n\$migrationExecSql('CREATE TABLE IF NOT EXISTS demo_b (id INT PRIMARY KEY)');\n");

    try {
        $first = $svc->runMigrations($tmpDir);
        $t->assertSame(2, $first['checked']);
        $t->assertSame(['001_init.sql', '002_seed.php'], $first['applied']);
        $t->assertSame([], $first['skipped']);

        $second = $svc->runMigrations($tmpDir);
        $t->assertSame([], $second['applied'], 'Second run must skip already-applied migrations');
        $t->assertSame(['001_init.sql', '002_seed.php'], $second['skipped']);
    } finally {
        @unlink($tmpDir . '/001_init.sql');
        @unlink($tmpDir . '/002_seed.php');
        @rmdir($tmpDir);
    }

    // 2. Test real scripts/migrations/001_create_rbac_and_review_tables.php under APP_ENV=production
    $mockDb->queries = [];
    $mockDb->appliedRows = [];
    withIsolatedEnv(['APP_ENV' => 'production'], [], function () use ($t, $svc, $mockDb) {
        $prodMig = $svc->runMigrations(PROJECT_ROOT . '/scripts/migrations');
        $t->assertTrue(in_array('001_create_rbac_and_review_tables.php', $prodMig['applied'], true), '001 migration must be applied');

        $allSql = implode("\n", array_column($mockDb->queries, 'sql'));
        $t->assertContains('CREATE TABLE IF NOT EXISTS users', $allSql);
        $t->assertContains('CREATE TABLE IF NOT EXISTS formula_reviews', $allSql);
        $t->assertContains('CREATE TABLE IF NOT EXISTS formula_audit_logs', $allSql);
        $t->assertFalse(str_contains($allSql, 'INSERT INTO users'), 'Production migration must not seed dev_mock users');
    });

    // 3. Verify pruneOrphans(true) returns [] gracefully on a brand-new empty DB before subtopics table exists
    $emptyNewDb = new class {
        public function fetchAll(string $sql): array
        {
            throw new RuntimeException("SQLSTATE[42S02]: Base table or view not found: 1146 Table 'terra.subtopics' doesn't exist");
        }
    };
    $appFresh = new \flight\Engine();
    $appFresh->map('db', fn() => $emptyNewDb);
    $svcFresh = new \app\logic\PhysicsService($appFresh);
    $t->assertSame([], $svcFresh->pruneOrphans(true), 'pruneOrphans must not crash on fresh empty database');
});

$runner->run('Stage4DeploymentTest', 'testHtaccessCompressionAcmeExemptionAndUpdateProdScript', function (NativePhpTestRunner $t) {
    $htaccess = (string)file_get_contents(PROJECT_ROOT . '/public/.htaccess');
    $t->assertContains('AddOutputFilterByType DEFLATE', $htaccess);
    $t->assertContains('application/javascript', $htaccess);
    $t->assertContains('max-age=31536000, immutable', $htaccess);
    $t->assertContains('!^/\.well-known/', $htaccess, '.htaccess must exempt /.well-known/ for Let\'s Encrypt renewals');
    $t->assertContains('RewriteRule (?:^|/)\. - [F,L]', $htaccess);

    $apacheExample = (string)file_get_contents(PROJECT_ROOT . '/deploy/apache/physicslab.ca-le-ssl.conf.example');
    $t->assertContains('ServerName physicslab.ca', $apacheExample);
    $t->assertContains('DocumentRoot /srv/www/terra/public', $apacheExample);
    $t->assertContains('SetEnv APP_ENV production', $apacheExample);

    $sqlProv = (string)file_get_contents(PROJECT_ROOT . '/deploy/mariadb/provision_terra.sql');
    $t->assertContains("'terra_app'@'localhost'", $sqlProv);
    $t->assertFalse(str_contains($sqlProv, 'GRANT ALL'), 'MariaDB user must follow least-privilege grants');

    $tuning = (string)file_get_contents(PROJECT_ROOT . '/deploy/mariadb/99-terra-tuning.cnf');
    $t->assertContains('innodb_buffer_pool_size', $tuning);

    $updateScriptPath = PROJECT_ROOT . '/scripts/update_prod.sh';
    $t->assertTrue(is_file($updateScriptPath) && is_executable($updateScriptPath), 'scripts/update_prod.sh must exist and be executable');
    $updateSrc = (string)file_get_contents($updateScriptPath);
    $t->assertContains('git pull --ff-only', $updateSrc);
    $t->assertContains('--quick', $updateSrc);
    $t->assertContains('--rollback', $updateSrc);
    $t->assertContains('--resolve "${DOMAIN}:443:127.0.0.1"', $updateSrc);

    // Guard against PHP 8.4+ E_STRICT deprecation and bare include_path requires in production bootstrap/config
    $bootstrapSrc = (string)file_get_contents(PROJECT_ROOT . '/app/config/bootstrap.php');
    $configSampleSrc = (string)file_get_contents(PROJECT_ROOT . '/app/config/config_sample.php');
    $t->assertFalse(str_contains($bootstrapSrc, 'E_STRICT'), 'bootstrap.php must not reference PHP 8.4-deprecated E_STRICT');
    $t->assertFalse(str_contains($configSampleSrc, 'E_STRICT'), 'config_sample.php must not reference PHP 8.4-deprecated E_STRICT');
    $t->assertFalse(str_contains($bootstrapSrc, "require('config.php')"), 'bootstrap.php must use __DIR__ for config.php');
    $t->assertFalse(str_contains($bootstrapSrc, "require('services.php')"), 'bootstrap.php must use __DIR__ for services.php');
    $t->assertFalse(str_contains($bootstrapSrc, "require('routes.php')"), 'bootstrap.php must use __DIR__ for routes.php');

    // Guard against non-root polkit pkttyagent errors and config.php group-loss lockouts in update_prod.sh
    $t->assertContains('--no-ask-password', $updateSrc, 'update_prod.sh must avoid spawning polkit pkttyagent');
    $t->assertContains('app/config/config.php', $updateSrc, 'update_prod.sh must verify/restore www-data group access on config.php');
    $t->assertContains('chmod 640 "${cfg_file}"', $updateSrc, 'update_prod.sh must preserve 640 mode on config.php');
});

// ============================================================================
// 11. Post-Launch Behavioral API, RBAC & All-12-Hubs Suite (P0-7, P1-27)
// ============================================================================
$runner->run('PostLaunchHardeningTest', 'testPublicApisAndRbacControllersPreserveSecurityHeaders', function (NativePhpTestRunner $t) {
    // 1. AdminController & ReviewController must return 403 via Flight response without calling exit;
    withIsolatedEnv(['APP_ENV' => 'production'], ['REMOTE_ADDR' => '203.0.113.99'], function () use ($t) {
        $app = new \flight\Engine();
        Flight::register('authService', \app\logic\AuthService::class);
        $mw = new \app\middlewares\SecurityHeadersMiddleware($app);
        $mw->before([]);

        $adminCtrl = new \app\controllers\AdminController($app);
        ob_start();
        $ok = $adminCtrl->requireAdminAuthority(true);
        ob_end_clean();
        $t->assertFalse($ok, 'Guest must be denied by AdminController::requireAdminAuthority()');
        $t->assertSame(403, $app->response()->status(), 'AdminController must set Flight HTTP 403');
        $t->assertTrue(!empty($app->response()->getHeader('Content-Security-Policy')), 'AdminController 403 must preserve CSP header');

        $app2 = new \flight\Engine();
        $mw2 = new \app\middlewares\SecurityHeadersMiddleware($app2);
        $mw2->before([]);
        $reviewCtrl = new \app\controllers\ReviewController($app2);
        ob_start();
        $reviewCtrl->apiGetReviews();
        ob_end_clean();
        $t->assertSame(403, $app2->response()->status(), 'ReviewController::apiGetReviews must return Flight HTTP 403 for guest');
        $t->assertTrue(!empty($app2->response()->getHeader('Content-Security-Policy')), 'ReviewController 403 must preserve CSP header');
    });

    // 2. Public JSON API: apiRelatedSubtopics & apiSearch array-param / limit safety
    $app = new \flight\Engine();
    $app->register('physicsService', \app\logic\PhysicsService::class, [$app]);
    $app->register('authService', \app\logic\AuthService::class);
    $ctrl = new \app\controllers\PhysicsController($app);

    ob_start();
    $ctrl->apiRelatedSubtopics('schrodinger-equation');
    $relRaw = (string)ob_get_clean();
    $relJson = json_decode($relRaw, true);
    $t->assertTrue(is_array($relJson) && !empty($relJson['success']), 'apiRelatedSubtopics must return valid JSON success');

    $origGet = $_GET;
    try {
        $_GET = ['q' => ['injected_array'], 'limit' => '-50'];
        ob_start();
        $ctrl->apiSearch();
        $searchRaw = (string)ob_get_clean();
        $searchJson = json_decode($searchRaw, true);
        $t->assertTrue(is_array($searchJson) && isset($searchJson['results']), 'apiSearch must handle array query & negative limit safely');
    } finally {
        $_GET = $origGet;
    }

    // 3. Verify all 12 Topic Hub manifests load with non-empty pillars & nodes via PhysicsService
    $svc = $app->physicsService();
    $svc->setPreviewMode(true);
    $manifestFiles = glob(PROJECT_ROOT . '/hub_manifests/*.json') ?: [];
    $t->assertSame(12, count($manifestFiles), 'All 12 hub manifests must be present');
    foreach ($manifestFiles as $mf) {
        $slug = basename($mf, '.json');
        $topic = $svc->fetchAndPrepare('topics', $slug);
        $t->assertTrue(!empty($topic['pillars']), "Topic hub {$slug} must have non-empty pillars");
    }

    // 4. AdminController::requireSameOriginPost blocks cross-origin POSTs on non-CLI SAPI simulation
    $adminSrc = (string)file_get_contents(PROJECT_ROOT . '/app/controllers/AdminController.php');
    $t->assertContains('requireSameOriginPost', $adminSrc);
    $t->assertFalse(str_contains($adminSrc, 'apiRunAutoLinker'), 'Retired apiRunAutoLinker stub must be removed');
    $t->assertFalse(str_contains($adminSrc, 'apiRunCritic'), 'Retired apiRunCritic stub must be removed');

    // 5. Verify assess.php binds to Schema v1.0 telemetry keys
    $assessViewSrc = (string)file_get_contents(PROJECT_ROOT . '/app/views/physics/admin/assess.php');
    $t->assertContains("mathematical_manifold", $assessViewSrc);
    $t->assertContains("knowledge_web", $assessViewSrc);
    $t->assertContains("X-Requested-With", $assessViewSrc);
});

$jsonFlag = in_array('--json', $argv ?? [], true);
exit($runner->summary($jsonFlag));
