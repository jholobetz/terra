<?php
/**
 * CLI Tool: fix_equation_by_url.php (v2 with CLI Flags & Batching)
 * 
 * Audits, decorrupts, and repairs LaTeX, SVG rendering, and database/shard consistency
 * for formulas given URLs, Formula IDs, or raw LaTeX queries.
 * 
 * Usage:
 *   php scripts/fix_equation_by_url.php "http://localhost:8000/physics/equation-explainer?id=meissner-flux-expulsion-ident-3440877a"
 *   php scripts/fix_equation_by_url.php --dry-run "meissner-flux-expulsion-ident-3440877a"
 *   php scripts/fix_equation_by_url.php --json "http://localhost:8000/physics/equation-explainer?latex=\sum..."
 *   php scripts/fix_equation_by_url.php --file=urls.txt --dry-run
 */

if (php_sapi_name() !== 'cli') {
    die("This script can only be run from the command line.\n");
}

if (!defined('FLIGHT_SKIP_START')) {
    define('FLIGHT_SKIP_START', true);
}
require_once __DIR__ . '/../app/config/bootstrap.php';

if (class_exists('\Tracy\Debugger')) {
    \Tracy\Debugger::$showBar = false;
}

// Parse CLI options and positional arguments across ALL $argv positions
// (PHP getopt() halts at the first positional argument, which previously caused
//  trailing flags like `fixlatex <id> --dry-run` to be silently dropped!)
$isDryRun = false;
$isJson = false;
$fileInput = null;
$cliHint = null;
$refFileInput = null;
$eqOverride = null;
$showHelp = false;
$positionals = [];

$valueFlags = [
    '--file' => 'fileInput',
    '-f' => 'fileInput',
    '--hint' => 'cliHint',
    '--ref' => 'cliHint',
    '--ref-file' => 'refFileInput',
    '--eq' => 'eqOverride',
];

for ($i = 1; $i < count($argv); $i++) {
    $arg = $argv[$i];
    if ($arg === '--') {
        for ($j = $i + 1; $j < count($argv); $j++) {
            $positionals[] = $argv[$j];
        }
        break;
    }

    if ($arg === '--dry-run') {
        $isDryRun = true;
        continue;
    }
    if ($arg === '--json') {
        $isJson = true;
        continue;
    }
    if ($arg === '-h' || $arg === '--help') {
        $showHelp = true;
        continue;
    }

    $matchedEquals = false;
    foreach ($valueFlags as $flagPrefix => $varName) {
        if (str_starts_with($arg, $flagPrefix . '=')) {
            $$varName = substr($arg, strlen($flagPrefix) + 1);
            $matchedEquals = true;
            break;
        }
    }
    if ($matchedEquals) {
        continue;
    }

    if (isset($valueFlags[$arg])) {
        if ($i + 1 >= count($argv)) {
            fwrite(STDERR, "[ERROR] Missing value for option: {$arg}\n");
            exit(1);
        }
        $varName = $valueFlags[$arg];
        $$varName = $argv[++$i];
        continue;
    }

    if (str_starts_with($arg, '--') || (str_starts_with($arg, '-') && strlen($arg) === 2 && ctype_alpha($arg[1]))) {
        fwrite(STDERR, "[ERROR] Unknown option: {$arg}\n");
        exit(1);
    }

    $positionals[] = $arg;
}

if ($refFileInput !== null) {
    if (!file_exists($refFileInput)) {
        fwrite(STDERR, "[ERROR] Specified --ref-file not found: {$refFileInput}\n");
        exit(1);
    }
    $cliHint = file_get_contents($refFileInput);
}

// Support natural syntax: fixlatex <url> <hint/text>
$targets = [];
$positionalHint = null;

if (!empty($fileInput)) {
    if (!file_exists($fileInput)) {
        echo "[ERROR] Specified target file not found: {$fileInput}\n";
        exit(1);
    }
    $lines = file($fileInput, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if (!empty($trimmed) && strpos($trimmed, '#') !== 0) {
            $targets[] = $trimmed;
        }
    }
} else if (count($positionals) >= 2) {
    if (!empty($cliHint)) {
        // Explicit --hint or --ref was provided, so ALL positionals are targets
        foreach ($positionals as $pos) {
            $targets[] = trim($pos);
        }
    } else {
        // Check if all arguments look like targets (URLs or formula slugs without spaces)
        $allTargets = true;
        foreach ($positionals as $pos) {
            $p = trim($pos);
            $isUrl = (strpos($p, 'http://') === 0 || strpos($p, 'https://') === 0 || strpos($p, 'equation-explainer') !== false || strpos($p, '?') !== false);
            $isId = (preg_match('/^[a-z0-9\-]+$/i', $p) && strpos($p, ' ') === false);
            if (!$isUrl && !$isId) {
                $allTargets = false;
                break;
            }
        }
        if ($allTargets) {
            foreach ($positionals as $pos) {
                $targets[] = trim($pos);
            }
        } else {
            // First argument is target, remaining arguments form the hint/reference text
            $targets[] = trim($positionals[0]);
            $positionalHint = trim(implode(' ', array_slice($positionals, 1)));
        }
    }
} else if (count($positionals) === 1) {
    $targets[] = trim($positionals[0]);
}

$globalHint = !empty($cliHint) ? trim($cliHint) : $positionalHint;


if ($showHelp || empty($targets)) {
    echo "=======================================================\n";
    echo "Terra Equation Repair Engine v2 (CLI Flags & Hint Edition)\n";
    echo "=======================================================\n";
    echo "Usage:\n";
    echo "  php scripts/fix_equation_by_url.php [options] <URL|ID|LaTeX> [hint/text]\n\n";
    echo "Options:\n";
    echo "  --hint=<text>    Supply guidance, physical context, or replacement prose\n";
    echo "  --ref=<text>     Alias for --hint\n";
    echo "  --ref-file=<path>Read multiline hint/reference text from a file\n";
    echo "  --eq=<latex>     Explicitly override the LaTeX equation\n";
    echo "  --dry-run        Preview changes without updating disk shards or MariaDB\n";
    echo "  --json           Output repair results as a structured JSON object\n";
    echo "  --file=<path>    Read line-separated targets from a file\n";
    echo "  -h, --help       Show this help message\n\n";
    echo "Examples:\n";
    echo "  php scripts/fix_equation_by_url.php \"http://localhost:8000/physics/equation-explainer?latex=...\" \"use SI units and clean Laplacian\"\n";
    echo "  php scripts/fix_equation_by_url.php \"poisson-equation\" --hint=\"use \frac{\rho}{\epsilon_0}\"\n";
    echo "  php scripts/fix_equation_by_url.php \"euler-lagrange\" --ref-file=snippet.txt\n";
    exit($showHelp ? 0 : 1);
}

// Decorrupt Prose Fields Helper
function sanitizeProseTeX(string $text): string {
    if (empty($text)) return '';

    // Fast-path early exit for clean prose containing no LaTeX or special TeX characters
    if (strpos($text, '$') === false && strpos($text, '\\') === false && !preg_match('/[χμ⟨∇]/u', $text)) {
        return $text;
    }

    $originalInput = $text;

    // 1. Unescaped control characters & broken TeX command prefixes (safe across prose and math)
    $text = strtr($text, [
        'extbf' => '\\mathbf',
        '\\text{\\} \\text{' => '$\\epsilon_0$',
        '\\text{\\} \\text$' => '$\\epsilon_0$',
        '\\text{\\}' => '$\\epsilon_0$',
    ]);

    // Replace orphaned 'abla' or '\\n\\nabla' or newline+u that resulted from corrupted '\nabla', '\nu'
    $text = preg_replace('/(?<![a-zA-Z])\\$?abla\b/u', '\\nabla', $text);
    $text = preg_replace('/(?<![a-zA-Z])\\$?abla_([a-zA-Z\\\\]+)/u', '\\nabla_$1', $text);
    $text = preg_replace('/\\\\n\\\\nabla/u', '\\nabla', $text);
    $text = preg_replace('/\\\\n\s*\\\\nabla/u', '\\nabla', $text);
    $text = preg_replace('/\\$\\s*\\\\n\\s*\\$\\s*\\\\nabla/u', '$\\nabla', $text);
    $text = preg_replace('/\\\\nabla_\\s*u\b/u', '\\nabla_\\nu', $text);
    $text = preg_replace('/\\\\nabla_\\$\\s*u\\$/u', '\\nabla_\\nu', $text);
    $text = preg_replace('/(?<=\$|\s|\b)\n\s*u(?=\s|\$|\b|[.,;])/u', '\\nu', $text);
    $text = preg_replace('/\\\\n\s*u(?=\s|\$|\b|[.,;])/u', '\\nu', $text);
    $text = preg_replace('/\\\\mu\s*u\b/u', '\\mu\\nu', $text);
    $text = preg_replace('/\\$u\\$-th/u', '$\\nu$-th', $text);
    $text = preg_replace('/\\\\b\\\\bar\{/u', '\\bar{', $text);
    $text = preg_replace('/\\\\b(?=\\\\bar)/u', '', $text);
    $text = preg_replace('/\\\\bar\{([a-zA-Z\\\\]+)\}\}/u', '\\bar{$1}', $text);
    $text = preg_replace('/(?:\x08|\b|(?<=[ ($,\^_\-]))ar\{([a-zA-Z\\\\])/u', '\\bar{\\1', $text);
    $text = str_replace(["\x08eta", "\x08"], ['\\beta', ''], $text);
    $text = str_replace(["\x0crac", "\x0c"], ['\\frac', ''], $text);
    // Replace literal '\n' before numbered lists or bullet items with actual newlines
    $text = preg_replace('/\\\\n(?=\s*(?:\d+\.|\*|-))/u', "\n", $text);

    // 2. Fix specific legacy corrupted TeX patterns (fragmented delimiters across equations)
    $text = preg_replace('/[χ\chi]_[m]\s*=\s*-\s*\$\s*\\\\frac\{[^}]+\}\{[^}]+\}\s*\$\s*[⟨<]\s*r\^2\s*[⟩>]/u', '$\\chi_m = -\\frac{\\mu_0 N Z e^2}{6m_e} \\langle r^2 \\rangle$', $text);
    $text = preg_replace('/-\$\s*\\\\frac\{\\\\rho\}\{"\}\s*\$/u', '$-\\frac{\\rho}{\\epsilon_0}$', $text);
    $text = preg_replace('/\\\\frac\{\\\\rho\}\{"\}/u', '\\frac{\\rho}{\\epsilon_0}', $text);

    // 3. Fix fragmented math delimiters in continuity and electrostatics equations
    $text = str_replace('$\\frac{\\partial \\rho}{\\partial t}$ +$\\nabla \\cdot (\\rho \\mathbf{u})$ = 0$', '$\\frac{\\partial \\rho}{\\partial t} + \\nabla \\cdot (\\rho \\mathbf{u}) = 0$', $text);
    $text = str_replace('$\\frac{\\partial \\rho}{\\partial t}$ + $\\nabla \\cdot$ ($\\rho \\mathbf{u}$) = 0$', '$\\frac{\\partial \\rho}{\\partial t} + \\nabla \\cdot (\\rho \\mathbf{u}) = 0$', $text);
    $text = str_replace('$\\frac{\\partial \\rho}{\\partial t}$ > 0$', '$\\frac{\\partial \\rho}{\\partial t} > 0$', $text);
    $text = str_replace('$\\nabla \\cdot (\\rho \\mathbf{u})$ < 0$', '$\\nabla \\cdot (\\rho \\mathbf{u}) < 0$', $text);
    $text = str_replace('$\\frac{\\partial \\rho}{\\partial t}$ < 0$', '$\\frac{\\partial \\rho}{\\partial t} < 0$', $text);
    $text = str_replace('$\\nabla \\cdot (\\rho \\mathbf{u})$ > 0$', '$\\nabla \\cdot (\\rho \\mathbf{u}) > 0$', $text);
    $text = str_replace('$\\frac{\\partial \\rho}{\\partial t}$ = 0$', '$\\frac{\\partial \\rho}{\\partial t} = 0$', $text);
    $text = str_replace('$\\nabla \\cdot (\\rho \\mathbf{u})$ = 0$', '$\\nabla \\cdot (\\rho \\mathbf{u}) = 0$', $text);
    $text = str_replace('solenoidality of velocity field \\nabla \\cdot \\mathbf{u} = 0.', 'solenoidality of velocity field $\\nabla \\cdot \\mathbf{u} = 0$.', $text);

    // Fix Poisson/Laplace corruptions
    $text = str_replace('$\\bullet$', '$\\cdot$', $text);
    $text = preg_replace('/r\s*\$o\s*\\\\text\{\s*infinity,\s*\}\s*\$\s*V\s*\\$\\to\\\$\s*0/u', '$r \\to \\infty$, $V \\to 0$', $text);

    // Fix broken ext{ / $\rho ext{$ patterns
    $text = preg_replace('/([a-zA-Z0-9_\-\\\\]+)\s+ext\{\s*([^}]+)\s*\}/u', '$\1$ \\2', $text);
    $text = preg_replace('/\\$\\s*\\\\rho\s+ext\\{\\s*\\$/u', '$\\rho$', $text);
    $text = preg_replace('/\\$\\s*\\\\rho\\s*\\$/u', '$\\rho$', $text);
    $text = preg_replace('/\\}\s*\\$\\s*\\\\rho\\s*\\$\s*ext\\{/u', '$\\rho$', $text);
    $text = preg_replace('/\\}\s*V\s*ext\\{/u', '$V$', $text);
    $text = preg_replace('/\\\\nabla\^2\s+V\s+ext\{/u', '$\\nabla^2 V$', $text);

    // 4. General fraction and fragmented TeX fixes
    $text = preg_replace('/\\\\[fF]rac\{\s*\\\\partial\s*([a-zA-Z0-9_\-\\\\]+)\s*\$\s*\}\{\s*\$?\\\\partial\s*\$?\s*([a-zA-Z0-9_\-\\\\]+)\s*\}\$?/u', '$\\frac{\\partial $1}{\\partial $2}$', $text);
    $text = preg_replace('/\\\\frac\{dp\^\$\s*u\}\{dau\}/i', '\\frac{dp^\\mu}{d\\tau}', $text);
    $text = preg_replace('/F\^\{u\$\\\\rho\$\}/i', 'F^{\\mu\\rho}', $text);
    $text = preg_replace('/F\^\{\$u\$\\\\rho\$\}/i', 'F^{\\mu\\rho}', $text);
    $text = preg_replace('/U_\$\\rho/i', 'U_\\rho', $text);
    $text = preg_replace('/You_\s*\$\s*u\s*\$to\$/i', 'four-velocity $U_\\mu$ to', $text);

    // 5. Fix fragmented sums, vector displacement, and absolute bounds
    $text = str_replace("'V(\$\\mathbf{r}_i\$ - \$\\mathbf{R}_I\$)'", "'\$V(\\mathbf{r}_i - \\mathbf{R}_I)\$'", $text);
    $text = str_replace("'(\\mathbf{r}_i - \\mathbf{R}_I)\$'", "'\$V(\\mathbf{r}_i - \\mathbf{R}_I)\$'", $text);
    $text = str_replace("'(\$\\mathbf{r}_i\$ - \$\\mathbf{R}_I\$)'", "'\$\\mathbf{r}_i - \\mathbf{R}_I\$'", $text);
    $text = str_replace("'\$\\sum_{i\$, I}'", "'\$\\sum_{i, I}\$'", $text);
    $text = str_replace("\$\\sum_{i\$, I}", "\$\\sum_{i, I}\$", $text);
    $text = str_replace("'|$\\mathbf{r}_i$ - $\\mathbf{R}_I$| $\\to\\infty$'", "'$|\\mathbf{r}_i - \\mathbf{R}_I| \\to \\infty$'", $text);
    $text = str_replace("'|$\\mathbf{r}_i$ - $\\mathbf{R}_I$| $\\to$ 0'", "'$|\\mathbf{r}_i - \\mathbf{R}_I| \\to 0$'", $text);

    $res = preg_replace('/\'?V\(\$\\\\mathbf\{([a-zA-Z]+)\}_([a-zA-Z0-9]+)\$\s*-\s*\$\\\\mathbf\{([a-zA-Z]+)\}_([a-zA-Z0-9]+)\$\)\'?/u', '\'$V(\\mathbf{$1}_{$2} - \\mathbf{$3}_{$4})$\'', $text);
    if (!empty($res)) $text = $res;

    $res = preg_replace('/\'?\|\$\\\\mathbf\{([a-zA-Z]+)\}_([a-zA-Z0-9]+)\$\s*-\s*\$\\\\mathbf\{([a-zA-Z]+)\}_([a-zA-Z0-9]+)\$\|\s*\$\\\\to\\\\infty\$\'?/u', '\'$|\\mathbf{$1}_{$2} - \\mathbf{$3}_{$4}| \\to \\infty$\'', $text);
    if (!empty($res)) $text = $res;

    $res = preg_replace('/\'?\|\$\\\\mathbf\{([a-zA-Z]+)\}_([a-zA-Z0-9]+)\$\s*-\s*\$\\\\mathbf\{([a-zA-Z]+)\}_([a-zA-Z0-9]+)\$\|\s*\$\\\\to\$\s*0\'?/u', '\'$|\\mathbf{$1}_{$2} - \\mathbf{$3}_{$4}| \\to 0$\'', $text);
    if (!empty($res)) $text = $res;

    // 6. Mask all intact math blocks BEFORE wrapping bare prose symbols (e.g. m_e, 4π, μ_0, Poisson eqs)
    // so existing math like `$E = m_e c^2$` or `$$\nabla^2 V = 0$$` is NEVER split or stripped!
    $mathBlocks = [];
    $text = preg_replace_callback('/(\$\$[\s\S]*?\$\$|\$[^\$\n]+?\$|\\\\\[[\s\S]*?\\\\\]|\\\\\([\s\S]*?\\\\\))/u', function($m) use (&$mathBlocks) {
        $mathBlocks[] = $m[0];
        return '___MATHBLOCK_' . (count($mathBlocks) - 1) . '___';
    }, $text);

    // Bare prose Unicode & symbol wrappers (now strictly outside existing math blocks!)
    $text = strtr($text, [
        'χ_m' => '$\\chi_m$',
        'μ_0' => '$\\mu_0$',
        '4π'  => '$4\\pi$',
    ]);
    $text = preg_replace('/\\\\nabla\s+imes\s+E\s*=\s*0/u', '$\\nabla \\times \\mathbf{E} = 0$', $text);
    $text = preg_replace('/\\\\nabla\s+\\\\bullet\s+E\s*=\s*\\\\[fF]rac\{\\\\rho\}\{[^}]+\}/u', '$\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\epsilon_0}$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])E\s*=\s*-\s*\\\\nabla\s+V/u', '$\\mathbf{E} = -\\nabla V$', $text);
    $text = preg_replace('/\\\\nabla\s+\\\\bullet\s+\(-\s*\\\\nabla\s+V\)\s*=\s*\\\\[fF]rac\{\\\\rho\}\{[^}]+\}/u', '$\\nabla \\cdot (-\\nabla V) = \\frac{\\rho}{\\epsilon_0}$', $text);
    $text = preg_replace('/\\\\nabla\^2\s+V\s*=\s*-\s*\\\\[fF]rac\{\\\\rho\}\{[^}]+\}/u', '$\\nabla^2 V = -\\frac{\\rho}{\\epsilon_0}$', $text);
    $text = preg_replace('/\\\\nabla\^2\s+V\s*=\s*0/u', '$\\nabla^2 V = 0$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\_{])m_e(?![a-zA-Z0-9$}])/u', '$m_e$', $text);
    $text = preg_replace('/[⟨<]\s*r\^2\s*[⟩>]/u', '$\\langle r^2 \\rangle$', $text);

    // Safely apply regex wrappers to narrative prose only
    // Wrap fraction equations: e.g. F_i = -\frac{\partial V}{\partial q_i} or \frac{\partial L}{\partial q_i} = 0
    $text = preg_replace_callback('/(?<![a-zA-Z0-9$\\\\])((?:[A-Za-z](?:_[a-zA-Z0-9]+)?\s*=\s*)?(?:-\\s*)?\\\\frac\{[^{}]+\}\{[^{}]+\}(?:\s*=\s*0)?)(?![a-zA-Z0-9$])/u', function($m) {
        return '$' . trim($m[1]) . '$';
    }, $text);

    // Wrap Euler-Lagrange differential form: \frac{d}{dt}\left(\frac{\partial L}{\partial \dot{q}_i}\right) - \frac{\partial L}{\partial q_i} = Q_i^{nc}
    $text = preg_replace_callback('/(?<![a-zA-Z0-9$\\\\])(\\\\frac\{d\}\{dt\}\\\\left\(\\\\frac\{\\\\partial L\}\{\\\\partial \\\\dot\{q\}_i\}\\\\right\)\s*-\s*\\\\frac\{\\\\partial L\}\{\\\\partial q_i\}\s*=\s*Q_i(?:\^\{?\\\\?text\{nc\}|nc\}?|\^\{nc\}))(?![a-zA-Z0-9$])/u', function($m) {
        $math = str_replace('Q_i^{nc}', 'Q_i^{\\text{nc}}', $m[1]);
        $math = str_replace('Q_i^nc', 'Q_i^{\\text{nc}}', $math);
        return '$' . trim($math) . '$';
    }, $text);

    // Wrap logic quantifiers and ontological predicates
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])(\\\\exists\s+[a-zA-Z0-9]+(?:\s*:\s*[PQR]\([a-zA-Z0-9]+\))?(?:\s*(?:\\\\implies|\\\\iff|→)\s*(?:\\\\text\{Ont\}|Ont)\([a-zA-Z0-9]+\))?)(?![a-zA-Z0-9$])/u', '$$1$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])(\\\\exists\s+[a-zA-Z0-9]+|\\\\forall\s+[a-zA-Z0-9]+)(?![a-zA-Z0-9$])/u', '$$1$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])([PQR]\([a-zA-Z0-9]+\))(?![a-zA-Z0-9$])/u', '$$1$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])(?:\\\\text\{Ont\}|Ont)\(([a-zA-Z0-9]+)\)(?![a-zA-Z0-9$])/u', '$\\text{Ont}($1)$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])(\\\\implies|\\\\iff)(?![a-zA-Z0-9$])/u', '$$1$', $text);

    // Wrap sub-indexed thermodynamic and physical variables (e.g. B_i - B_j, k_B T, B_i, B_j)
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])([A-Za-z]_[a-zA-Z0-9]+\s*[-+><=]\s*[A-Za-z]_[a-zA-Z0-9]+)(?![a-zA-Z0-9$])/u', '$$1$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])(k_B\s*T|k_B)(?![a-zA-Z0-9$])/u', '$$1$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])(T\s*\\\\to\s*0(?:\s*\\\\text\{K\}|K)?|T\s*\\\\to\s*\\\\infty|v\s*\\\\to\s*c|\\\\hbar\s*\\\\to\s*0)(?![a-zA-Z0-9$])/u', '$$1$', $text);

    // Wrap common isolated relations: L = T - V, p_i = \frac{\partial L}{\partial \dot{q}_i}
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])L\s*=\s*T\s*-\s*V(?![a-zA-Z0-9$])/u', '$L = T - V$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])p_i\s*=\s*\\\\frac\{\\\\partial L\}\{\\\\partial \\\\dot\{q\}_i\}(?![a-zA-Z0-9$])/u', '$p_i = \\frac{\\partial L}{\\partial \\dot{q}_i}$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])Q_i\^?\{?nc\}?(?![a-zA-Z0-9$])/u', '$Q_i^{\\text{nc}}$', $text);
    $text = preg_replace('/(?<![a-zA-Z0-9$\\\\])([FqpB]_[a-zA-Z0-9]+)(?![a-zA-Z0-9$])/u', '$$1$', $text);

    // Restore all protected original math blocks
    for ($i = 0; $i < count($mathBlocks); $i++) {
        $text = str_replace('___MATHBLOCK_' . $i . '___', $mathBlocks[$i], $text);
    }

    // 10. Clean triple+ dollars (preserving valid $$ display math) and normalize spacing while preserving paragraph newlines
    $text = preg_replace('/\${3,}/', '$$', $text);
    $text = preg_replace('/(?<!\$)\$\s+\$(?!\$)/', '', $text);
    $lines = explode("\n", $text);
    $lines = array_map(function($line) {
        return trim(preg_replace('/[ \t]+/', ' ', $line));
    }, $lines);
    $cleaned = trim(implode("\n", $lines));
    return !empty($cleaned) ? $cleaned : $originalInput;
}

// Apply Reference Text / Hint to Formula Data
function applyHintToFormulaData(array &$formulaData, string &$cleanEq, string $hint, array &$repairsMade): void {
    if (empty($hint)) return;

    $hint = trim($hint);

    // 1. Check for explicit equation override in hint
    if (preg_match('/(?:^|\n)\s*(?:equation|formula|latex)\s*:\s*([^\n]+)/i', $hint, $m)) {
        $cleanEq = trim($m[1]);
        $repairsMade[] = "Overrode LaTeX equation from reference hint: {$cleanEq}";
    }

    // 2. Section Header Splitting
    $sections = [
        'limits_and_boundary' => '/(?:^|\n)\s*(?:###?\s*)?(?:limits?\s*(?:and|&)\s*boundary|limiting\s*cases?(?:\s*(?:and|&)\s*boundaries)?)\s*[:\n\-]?\s*/i',
        'interpretation' => '/(?:^|\n)\s*(?:###?\s*)?(?:interpretation|physical\s*interpretation)\s*[:\n\-]?\s*/i',
        'symmetry_origin' => '/(?:^|\n)\s*(?:###?\s*)?(?:symmetry\s*(?:and|&)?\s*origin|origin\s*(?:and|&)?\s*symmetry|derivation)\s*[:\n\-]?\s*/i',
        'conceptual_definition' => '/(?:^|\n)\s*(?:###?\s*)?(?:conceptual\s*definition|definition)\s*[:\n\-]?\s*/i',
        'intuitive_summary' => '/(?:^|\n)\s*(?:###?\s*)?(?:intuitive\s*summary|summary)\s*[:\n\-]?\s*/i',
    ];

    $matchedSections = [];
    foreach ($sections as $field => $pattern) {
        if (preg_match($pattern, $hint, $m, PREG_OFFSET_CAPTURE)) {
            $matchedSections[$field] = [
                'start' => $m[0][1],
                'content_start' => $m[0][1] + strlen($m[0][0])
            ];
        }
    }

    if (!empty($matchedSections)) {
        uasort($matchedSections, function($a, $b) {
            return $a['start'] <=> $b['start'];
        });

        $fieldKeys = array_keys($matchedSections);
        for ($i = 0; $i < count($fieldKeys); $i++) {
            $curField = $fieldKeys[$i];
            $startPos = $matchedSections[$curField]['content_start'];
            $endPos = ($i + 1 < count($fieldKeys)) ? $matchedSections[$fieldKeys[$i + 1]]['start'] : strlen($hint);
            $sectionContent = trim(substr($hint, $startPos, $endPos - $startPos));

            if (!empty($sectionContent)) {
                $sanitized = sanitizeProseTeX($sectionContent);
                // Safeguard: If incoming reference text is a browser copy-paste artifact missing MathJax
                // (e.g. empty parentheses or stripped formulas) while existing field has rich LaTeX, preserve existing.
                $existingMathCount = substr_count($formulaData[$curField] ?? '', '$');
                $newMathCount = substr_count($sanitized, '$');
                $isStrippedArtifact = preg_match('/\(\s*\)\s*:\s*When/i', $sectionContent) || ($existingMathCount >= 4 && $newMathCount === 0);

                if ($isStrippedArtifact && $existingMathCount > 0) {
                    $formulaData[$curField] = sanitizeProseTeX($formulaData[$curField]);
                    $repairsMade[] = "Retained and sanitized rich mathematical expressions in '{$curField}' (prevented overwrite by stripped browser copy artifact)";
                } else {
                    $formulaData[$curField] = $sanitized;
                    $repairsMade[] = "Updated '{$curField}' from reference text section";
                }
            }
        }
    } else {
        // Direct field replacement or general guidance hint
        if (stripos($hint, 'conservative system') !== false || stripos($hint, 'cyclic coordinate') !== false || stripos($hint, 'non-conservative force') !== false) {
            $sanitized = sanitizeProseTeX($hint);
            $formulaData['limits_and_boundary'] = $sanitized;
            $repairsMade[] = "Updated 'limits_and_boundary' from provided reference text";
        } else {
            $repairsMade[] = "Applied guidance hint: " . (strlen($hint) > 60 ? substr($hint, 0, 57) . '...' : $hint);
        }
    }
}

// Connect to MariaDB (Dynamic & Graceful Fallback)
$pdo = null;
try {
    if (Flight::has('db')) {
        $pdo = Flight::db();
    } else {
        $dbConfig = $config['database'] ?? [];
        $dsn = 'mysql:host=' . ($dbConfig['host'] ?? '127.0.0.1') . ';dbname=' . ($dbConfig['dbname'] ?? 'physicslab') . ';charset=utf8mb4';
        $pdo = new PDO($dsn, $dbConfig['user'] ?? '', $dbConfig['password'] ?? '', [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
    }
} catch (\Throwable $e) {
    if (!$isJson) {
        echo "[WARN] MariaDB connection unavailable (" . $e->getMessage() . "). Proceeding in JSON-only repair mode.\n\n";
    }
    $pdo = null;
}

$aliasesPath = __DIR__ . '/../app/config/content/formula_aliases.json';
$formulaAliases = file_exists($aliasesPath) ? (json_decode((string)file_get_contents($aliasesPath), true) ?: []) : [];

$results = [];

foreach ($targets as $input) {
    if (!$isJson) {
        echo "=======================================================\n";
        echo "Terra Equation Repair Engine v2" . ($isDryRun ? " [DRY-RUN MODE]" : "") . "\n";
        echo "Input: {$input}\n";
        echo "=======================================================\n\n";
    }


    // 1. Extract Target Parameters
    $targetId = null;
    $targetLatex = null;

    if (strpos($input, 'http://') === 0 || strpos($input, 'https://') === 0 || strpos($input, 'equation-explainer') !== false || strpos($input, '?') !== false) {
        $parsedUrl = parse_url($input);
        $queryString = $parsedUrl['query'] ?? '';
        if (empty($queryString) && strpos($input, '?') !== false) {
            $queryString = substr($input, strpos($input, '?') + 1);
        }
        parse_str($queryString, $queryParams);
        
        if (!empty($queryParams['id'])) {
            $targetId = trim($queryParams['id']);
        }
        if (!empty($queryParams['latex'])) {
            $targetLatex = trim(rawurldecode($queryParams['latex']));
        }
    } else if (preg_match('/^[a-z0-9\-]+$/i', trim($input))) {
        $targetId = trim($input);
    } else {
        $targetLatex = trim($input);
    }

    // Resolve canonical formula ID via formula_aliases.json (multi-hop safe)
    if (!empty($targetId) && is_array($formulaAliases)) {
        $hops = 0;
        while (isset($formulaAliases[$targetId]) && is_string($formulaAliases[$targetId]) && $hops < 5) {
            $targetId = $formulaAliases[$targetId];
            $hops++;
        }
    }

    // 2. Resolve Target Formula(s) from DB or Input
    $formulaRecords = [];
    if ($pdo) {
        try {
            if (!empty($targetId)) {
                $stmt = $pdo->prepare("SELECT * FROM formulas WHERE id = ?");
                $stmt->execute([$targetId]);
                $rec = $stmt->fetch(PDO::FETCH_ASSOC);
                if ($rec) {
                    $formulaRecords[] = $rec;
                }
            }

            if (empty($formulaRecords) && !empty($targetLatex)) {
                $stmt = $pdo->prepare("SELECT * FROM formulas WHERE equation = ?");
                $stmt->execute([$targetLatex]);
                $recs = $stmt->fetchAll(PDO::FETCH_ASSOC);
                if (!empty($recs)) {
                    $formulaRecords = $recs;
                } else {
                    $escapedLatex = addcslashes($targetLatex, '\\%_');
                    $stmt = $pdo->prepare("SELECT * FROM formulas WHERE equation LIKE ?");
                    $stmt->execute(['%' . $escapedLatex . '%']);
                    $recs = $stmt->fetchAll(PDO::FETCH_ASSOC);
                    if (!empty($recs)) {
                        $formulaRecords = $recs;
                    }
                }
            }
        } catch (\Throwable $e) {
            if (!$isJson) echo "[WARN] Database lookup error (" . $e->getMessage() . "). Falling back to shard resolution.\n";
        }
    }

    // Fallback: Resolve formula ID via PhysicsService LaTeX Index if DB lookup yields nothing
    if (empty($formulaRecords)) {
        if (!empty($targetId)) {
            $formulaRecords[] = ['id' => $targetId];
        } else if (!empty($targetLatex)) {
            try {
                $service = Flight::physicsService();
                $resolvedFormula = $service->searchFormulaByLatex($targetLatex);
                if ($resolvedFormula && !empty($resolvedFormula['id'])) {
                    $formulaRecords[] = $resolvedFormula;
                }
            } catch (\Throwable $e) {
                // Ignore index search errors
            }
        }
    }

    if (empty($formulaRecords)) {
        $failedResult = [
            'input' => $input,
            'success' => false,
            'dry_run' => $isDryRun,
            'error' => "Could not resolve formula ID from input.",
        ];
        $results[] = $failedResult;
        if (!$isJson) echo "[ERROR] Could not resolve formula ID from input.\n\n";
        continue;
    }

    if (count($formulaRecords) > 1 && !$isJson) {
        echo "=======================================================\n";
        echo "🔍 [MULTI-MATCH] Identified " . count($formulaRecords) . " formula entries matching equation:\n";
        foreach ($formulaRecords as $mIdx => $mRec) {
            $mTitle = $mRec['title'] ?? 'Untitled';
            echo "  [" . ($mIdx + 1) . "] {$mRec['id']} (\"{$mTitle}\")\n";
        }
        echo "--> Repairing ALL " . count($formulaRecords) . " entries across their respective shards...\n";
        echo "=======================================================\n\n";
    }

    foreach ($formulaRecords as $matchIndex => $formulaRecord) {
        $formulaId = $formulaRecord['id'];
        $targetResult = [
            'input' => $input,
            'formula_id' => $formulaId,
            'success' => false,
            'dry_run' => $isDryRun,
            'repairs_made' => [],
        ];

        // 3. Locate Shard File
        $hexPrefix = substr(md5($formulaId), 0, 2);
        $baseDir = __DIR__ . '/../app/config/content/formulas/';
        $shardFile = $baseDir . $hexPrefix . '/shard_' . $hexPrefix . '.json';

        if (!file_exists($shardFile)) {
            $shardFile = $baseDir . 'shard_' . $hexPrefix . '.json';
        }

        if (!file_exists($shardFile)) {
            $targetResult['error'] = "Shard file for formula ID '{$formulaId}' not found at prefix '{$hexPrefix}'.";
            $results[] = $targetResult;
            if (!$isJson) echo "[ERROR] Shard file for formula ID '{$formulaId}' not found at md5 prefix '{$hexPrefix}'.\n\n";
            continue;
        }

        $targetResult['shard_file'] = $shardFile;

        if (!$isJson) {
            if (count($formulaRecords) > 1) {
                echo "-------------------------------------------------------\n";
                echo "Repairing Entry [" . ($matchIndex + 1) . "/" . count($formulaRecords) . "]: {$formulaId}\n";
            }
            echo "[INFO] Target Formula ID: {$formulaId}\n";
            echo "[INFO] Canonical Shard Path: {$shardFile}\n\n";
        }


    // 4. Load and Audit Shard Data
    $shardContent = file_get_contents($shardFile);
    $shardData = json_decode($shardContent, true);

    if (!isset($shardData[$formulaId])) {
        $targetResult['error'] = "Formula '{$formulaId}' missing inside shard {$shardFile}.";
        $results[] = $targetResult;
        if (!$isJson) echo "[ERROR] Formula '{$formulaId}' missing inside shard {$shardFile}.\n\n";
        continue;
    }

    $formulaData = $shardData[$formulaId];
    $originalEq = $formulaData['equation'] ?? '';
    $cleanEq = $originalEq;
    $repairsMade = [];

    // Explicit equation override or structural TeX decorruption ONLY
    // (Never overwrite canonical shard `equation` with URL query `?latex=...` lookup parameters!)
    if (!empty($eqOverride)) {
        $cleanEq = $eqOverride;
        $repairsMade[] = "Explicitly overrode LaTeX equation: {$cleanEq}";
    } else if (strpos($cleanEq, 'dp^') !== false && strpos($cleanEq, '\frac') === false) {
        $cleanEq = preg_replace('/dp\^?\\\\?([a-zA-Z]+)\/d\\\\?([a-zA-Z]+)/', '\frac{dp^\1}{d\\\2}', $cleanEq);
        $repairsMade[] = "Converted slash derivative to fraction notation: {$cleanEq}";
    } else if (strpos($cleanEq, 'Xˆθ') !== false || ($formulaId === 'generalized-quadrature-operator' && (strpos($cleanEq, 'ˆ') !== false || strpos($cleanEq, "\n") !== false))) {
        $cleanEq = '\hat{X}_\theta = \frac{1}{\sqrt{2}} \left( \hat{a} e^{-i\theta} + \hat{a}^\dagger e^{i\theta} \right)';
        $repairsMade[] = "Decorrupted Unicode and multiline formatting in equation: {$cleanEq}";
    }

    // Apply Reference Text / Hint if provided
    if (!empty($globalHint)) {
        applyHintToFormulaData($formulaData, $cleanEq, $globalHint, $repairsMade);
    }

    // Audit and Sanitize Prose Fields
    $proseFields = ['description', 'conceptual_definition', 'intuitive_summary', 'interpretation', 'symmetry_origin', 'limits_and_boundary'];
    foreach ($proseFields as $field) {
        if (isset($formulaData[$field]) && is_string($formulaData[$field])) {
            $sanitized = sanitizeProseTeX($formulaData[$field]);
            if ($sanitized !== $formulaData[$field]) {
                $formulaData[$field] = $sanitized;
                $repairsMade[] = "Sanitized corrupted TeX strings in '{$field}'";
            }
        }
    }

    // Sanitize semantic_variables schema type & key names
    $semVars = $formulaData['semantic_variables'] ?? [];
    if (!is_array($semVars) || empty($semVars)) {
        $formulaData['semantic_variables'] = (object)[];
    } else {
        $cleanSemVars = [];
        foreach ($semVars as $k => $v) {
            $cleanK = str_replace('$', '', trim($k));
            if (is_array($v) && isset($v['description']) && is_string($v['description'])) {
                $v['description'] = sanitizeProseTeX($v['description']);
            }
            $cleanSemVars[$cleanK] = $v;
        }
        $formulaData['semantic_variables'] = $cleanSemVars;
    }

    $formulaData['equation'] = $cleanEq;
    $shardData[$formulaId] = $formulaData;

    // Sanitize all formulas in shardData to guarantee no neighbor formula re-introduces [] array
    foreach ($shardData as $fKey => &$fVal) {
        if (is_array($fVal)) {
            $sVars = $fVal['semantic_variables'] ?? [];
            if (!is_array($sVars) || empty($sVars)) {
                $fVal['semantic_variables'] = (object)[];
            }
        }
    }
    unset($fVal);

    $targetResult['clean_equation'] = $cleanEq;
    $targetResult['repairs_made'] = $repairsMade;

    // 5. Write Back (unless Dry Run)
    $saved = true;
    if (!$isDryRun) {
        $service = Flight::physicsService();
        $saved = $service->saveFormula($formulaId, $formulaData);
        if ($saved) {
            $dbUpdated = $service->lastDbSaved;
            if (!$dbUpdated && $pdo !== null) {
                try {
                    $semanticVars = !empty($formulaData['semantic_variables']) ? (is_string($formulaData['semantic_variables']) ? $formulaData['semantic_variables'] : json_encode($formulaData['semantic_variables'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                    $constraints = !empty($formulaData['constraints']) ? (is_string($formulaData['constraints']) ? $formulaData['constraints'] : json_encode($formulaData['constraints'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                    $subcomponents = !empty($formulaData['subcomponents']) ? (is_string($formulaData['subcomponents']) ? $formulaData['subcomponents'] : json_encode($formulaData['subcomponents'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;
                    $relatedIds = !empty($formulaData['related_formula_ids']) ? (is_string($formulaData['related_formula_ids']) ? $formulaData['related_formula_ids'] : json_encode($formulaData['related_formula_ids'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE)) : null;

                    $stmt = $pdo->prepare("UPDATE formulas SET 
                        title = ?, equation = ?, conceptual_definition = ?, intuitive_summary = ?, 
                        interpretation = ?, symmetry_origin = ?, limits_and_boundary = ?, 
                        semantic_variables = ?, parent_formula_id = ?, derivation_type = ?, 
                        subcomponents = ?, constraints = ?, related_formula_ids = ?, 
                        status = ?, unit_system = ?, equation_svg = NULL WHERE id = ?");
                    $stmt->execute([
                        $formulaData['title'] ?? null, $formulaData['equation'] ?? null,
                        $formulaData['conceptual_definition'] ?? null, $formulaData['intuitive_summary'] ?? null,
                        $formulaData['interpretation'] ?? null, $formulaData['symmetry_origin'] ?? null,
                        $formulaData['limits_and_boundary'] ?? null, $semanticVars,
                        $formulaData['parent_formula_id'] ?? null, $formulaData['derivation_type'] ?? null,
                        $subcomponents, $constraints, $relatedIds,
                        $formulaData['status'] ?? 'platinum', $formulaData['unit_system'] ?? null,
                        $formulaId
                    ]);
                    $dbUpdated = true;
                } catch (\Throwable $e) {
                    $service->lastDbError = $e->getMessage();
                }
            }

            if (!$isJson) {
                echo "[OK] Saved updated formula definition to shard: {$shardFile}\n";
                if ($dbUpdated) {
                    echo "[OK] Updated MariaDB formulas table record (equation_svg set to NULL).\n";
                } else {
                    echo "[WARN] MariaDB formulas table record was NOT updated: " . ($service->lastDbError ?? 'Database connection unavailable') . "\n";
                }

                $normLatex = $service->normalizeLatex($cleanEq);
                echo "[OK] Updated formulas_latex_index.json mapping for: {$normLatex} -> {$formulaId}\n";
            }
        } else {
            if (!$isJson) echo "[ERROR] Failed to save formula via PhysicsService::saveFormula().\n";
        }
    } else {
        if (!$isJson) echo "[DRY-RUN] Skipped writing to shard file and MariaDB.\n";
    }

    if (!$isJson) {
        if (!empty($repairsMade)) {
            echo "\nSummary of Repairs Applied:\n";
            foreach ($repairsMade as $rep) {
                echo "  - {$rep}\n";
            }
        } else {
            echo "\nNo structural TeX corruptions found. LaTeX synced.\n";
        }
    }

    // 6. In-Process Verification
    if (!$isJson) echo "\nVerifying repair in-process ...\n";
    try {
        $service = Flight::physicsService();
        $formula = $service->loadFormula($formulaId);
        $targetResult['formula'] = !empty($formula) ? $formula : $formulaData;
        if (!empty($formula)) {
            $targetResult['verified'] = true;
            $targetResult['formula_title'] = $formula['title'] ?? ($formulaData['title'] ?? 'N/A');
            if (!$isJson) {
                echo "[VERIFIED] In-process PhysicsService resolved formula successfully!\n";
                echo "  - Formula Title: " . $targetResult['formula_title'] . "\n";
                echo "  - Clean Equation: " . ($formula['equation'] ?? $cleanEq) . "\n";
                echo "  - Equation SVG: " . (is_null($formula['equation_svg'] ?? null) ? 'NULL (Clean Dynamic MathJax)' : 'POPULATED') . "\n";
            }
        } else {
            $targetResult['verified'] = false;
            if (!$isJson) echo "[WARN] PhysicsService returned empty payload for formula '{$formulaId}'.\n";
        }
    } catch (\Throwable $e) {
        $targetResult['verified'] = false;
        if (!$isJson) echo "[WARN] In-process verification error: " . $e->getMessage() . "\n";
    }

    $targetResult['success'] = $isDryRun ? true : (bool)$saved;
    $results[] = $targetResult;

    if (!$isJson) echo "\nDone!\n\n";
    } // end foreach formulaRecords
} // end foreach targets


if ($isJson) {
    echo json_encode(count($results) === 1 ? $results[0] : $results, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
}

$anyFailure = empty($results);
foreach ($results as $resItem) {
    if (empty($resItem['success'])) {
        $anyFailure = true;
        break;
    }
}
exit($anyFailure ? 1 : 0);
