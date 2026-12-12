<?php

namespace app\logic;

/**
 * LatexSanitizer
 *
 * Dedicated service for LaTeX equation & prose sanitization, AST-level
 * algebraic canonicalization, commutative term normalization, and
 * fallback explanation synthesis.
 */
class LatexSanitizer
{
    /**
     * Sanitizes a raw equation string against HTML tags and formatting leaks.
     */
    public function sanitizeEquation(string $eq): string
    {
        $eq = preg_replace('/<(?:strong|b)>(.*?)<\/(?:strong|b)>/i', '\\mathbf{$1}', $eq);
        $eq = preg_replace('/<(?:em|i)>(.*?)<\/(?:em|i)>/i', '\\mathit{$1}', $eq);
        $eq = strip_tags($eq);
        return trim($eq);
    }

    /**
     * Sanitizes all formula prose fields against control character collisions,
     * normalizes inline math delimiters to canonical $ ... $ form, and strips
     * mechanical LLM boilerplate ("interpreted as follows:"), raw Markdown
     * bold (**...**), and raw Markdown bullet lists (\n* ...).
     */
    public function sanitizeProseFields(array $data): array
    {
        $proseFields = [
            'conceptual_definition',
            'intuitive_summary',
            'interpretation',
            'symmetry_origin',
            'limits_and_boundary',
            'description'
        ];

        foreach ($proseFields as $field) {
            if (!empty($data[$field]) && is_string($data[$field])) {
                $val = $data[$field];
                $val = str_replace(["\x08ar{", "\x08\\bar{", "ar{"], '\bar{', $val);
                $val = str_replace(["\x08eta", "\x08"], ['\beta', ''], $val);
                $val = str_replace(["\x0crac", "\x0c"], ['\frac', ''], $val);
                $val = preg_replace('/[\x00-\x08\x0b\x0c\x0e-\x1f]/', '', $val);

                // Clean double backslashes before standard LaTeX macros
                $val = preg_replace('/\\\\\\\\(mathcal|mathbf|oint|iint|frac|dot|ddot|vec|hat|bar|nabla|partial|sum|int|text|sigma|tau|mu|nu|rho|lambda)/', '\\\\$1', $val);

                // Clean stray escaped dollars
                $val = str_replace(['\\$', '\\ $'], '$', $val);

                // Canonicalize inline bracket delimiters \( ... \) to standard $ ... $
                $val = preg_replace('/\\\\\((.*?)\\\\\)/s', '$$1$', $val);

                // Fix misplaced equals or fraction delimiters
                $val = preg_replace('/=\$\s*\\\\frac/', '= \\frac', $val);
                $val = preg_replace('/is\$\s*\\\\frac/', 'is \\frac', $val);

                // Convert literal '\n' before numbered lists or bullet items to actual newlines
                $val = preg_replace('/\\\\n(?=\s*(?:\d+\.|\*|-))/u', "\n", $val);

                // Mask math blocks before prose artifact cleanup
                $mathBlocks = [];
                $masked = preg_replace_callback(
                    '/(\$\$[\s\S]*?\$\$|\\\\\[[\s\S]*?\\\\\]|(?<!\\\\)\$(?:[^$\\\\]|\\\\.)+?\$)/u',
                    function ($m) use (&$mathBlocks) {
                        $idx = count($mathBlocks);
                        $mathBlocks[] = $m[0];
                        return "__MATH_{$idx}__";
                    },
                    $val
                );

                // Strip raw Markdown bold **...** outside math blocks
                if (str_contains($masked, '**')) {
                    $masked = preg_replace('/\*\*([^*\n]+)\*\*/u', '$1', $masked);
                    $masked = str_replace('**', '', $masked);
                }

                // Strip mechanical "interpreted as follows:" boilerplate
                if (stripos($masked, 'interpreted as follows') !== false) {
                    $masked = preg_replace(
                        '/(?:^(?:(?:Mathematically|Physically|Specifically|Here),\s+)?(?:the|this|it)\s+(?:(?:\w+\s+){0,3})?(?:formula|equation|relation|expression|identity|statement|term|law|condition|form)?\s*(?:__MATH_\d+__\s*)?(?:is|can\s+be|may\s+be)\s+interpreted\s+as\s+follows\s*:\s*)|(?:(?:,\s*|\s+)(?:which\s+)?(?:is|can\s+be)\s+interpreted\s+as\s+follows\s*:\s*)|(?:interpreted\s+as\s+follows\s*:\s*)/iu',
                        ' ',
                        $masked
                    );
                    $masked = ltrim($masked, " \t\n\r\0\x0B.,;:");
                }

                // Convert raw Markdown bullet lists (\n* ... or ^* ...) into continuous prose sentences
                if (preg_match('/(?:^|\n)\s*[\*-]\s+/u', $masked)) {
                    $lines = explode("\n", $masked);
                    $parts = [];
                    foreach ($lines as $line) {
                        $s = trim($line);
                        if ($s === '') {
                            continue;
                        }
                        if (preg_match('/^[\*-]\s+(.*)$/u', $s, $bm)) {
                            $item = trim($bm[1]);
                            if ($item !== '' && !in_array( substr($item, -1), ['.', '!', '?'], true)) {
                                $item .= '.';
                            }
                            $parts[] = $item;
                        } else {
                            if (str_ends_with($s, ':')) {
                                $s = rtrim(substr($s, 0, -1)) . '.';
                            } elseif (!in_array(substr($s, -1), ['.', '!', '?'], true)) {
                                $s .= '.';
                            }
                            $parts[] = $s;
                        }
                    }
                    $masked = implode(' ', $parts);
                }

                $masked = trim(preg_replace('/ {2,}/', ' ', $masked));
                if ($masked !== '' && ctype_lower($masked[0])) {
                    $masked = strtoupper($masked[0]) . substr($masked, 1);
                }

                // Unmask math blocks
                $val = preg_replace_callback('/__MATH_(\d+)__/', function ($m) use ($mathBlocks) {
                    return $mathBlocks[(int)$m[1]] ?? $m[0];
                }, $masked);

                $data[$field] = trim($val);
            }
        }

        return $data;
    }

    /**
     * Repairs ASCII control-character collisions inside LaTeX math segments where
     * JSON unescaping turned \nu, \neq, \nabla, \rangle, \rho, \tau, \times, \theta, \beta, \frac, \alpha
     * into literal newline/CR/tab/BS/FF/BEL characters.
     */
    public function repairControlCharLatex(string $txt): string
    {
        if ($txt === '' || !preg_match('/[\x07\x08\x09\x0a\x0b\x0c\x0d]/', $txt)) {
            return $txt;
        }
        $replacements = [
            "\x07lpha" => '\\alpha',
            "\x07pprox" => '\\approx',
            "\x08eta" => '\\beta',
            "\x08ar{" => '\\bar{',
            "\x08egin{" => '\\begin{',
            "\x0crac{" => '\\frac{',
            "\x0corall" => '\\forall',
            "\tau" => '\\tau',
            "\theta" => '\\theta',
            "\times" => '\\times',
            "\tilde" => '\\tilde',
            "\tanh" => '\\tanh',
            "\text{" => '\\text{',
            "\r" . "angle" => '\\rangle',
            "\r" . "ightarrow" => '\\rightarrow',
            "\r" . "ight" => '\\right',
            "\r" . "ho" => '\\rho',
            "\n" . "abla" => '\\nabla',
            "\n" . "eq" => '\\neq',
            "\n" . "otin" => '\\notin',
            "\n" . "atural" => '\\natural',
        ];
        $txt = strtr($txt, $replacements);
        // Handle short macros (\nu, \ne, \to, \tan, \top) only when not followed by ASCII letters
        $txt = preg_replace('/\x0au(?![a-zA-Z])/', '\\\\nu', $txt) ?? $txt;
        $txt = preg_replace('/\x0ae(?![a-zA-Z])/', '\\\\ne', $txt) ?? $txt;
        $txt = preg_replace('/\x09o(?![a-zA-Z])/', '\\\\to', $txt) ?? $txt;
        $txt = preg_replace('/\x09an(?![a-zA-Z])/', '\\\\tan', $txt) ?? $txt;
        $txt = preg_replace('/\x09op(?![a-zA-Z])/', '\\\\top', $txt) ?? $txt;
        return $txt;
    }

    /**
     * Sanitizes malformed TeX escape sequences in formula prose fields on read.
     */
    public function sanitizeFormulaText(array $formula): array
    {
        $fields = ['interpretation', 'limits_and_boundary', 'symmetry_origin', 'conceptual_definition', 'intuitive_summary', 'description'];
        foreach ($fields as $field) {
            if (!empty($formula[$field]) && is_string($formula[$field])) {
                $txt = $this->repairControlCharLatex($formula[$field]);
                $txt = str_replace('\\backslash)', ')', $txt);
                $txt = str_replace('\\backslash', '\\', $txt);
                $formula[$field] = $txt;
            }
        }
        return $formula;
    }

    /**
     * Canonicalizes LaTeX mathematical strings to AST-level algebraic signatures.
     */
    public function canonicalizeLatex(string $latex): string
    {
        if (empty($latex)) {
            return '';
        }
        $clean = preg_replace('/\\\\par\b/', ' ', $latex);
        $clean = preg_replace('/\\\\left|\\\\right/', '', $clean);
        $clean = preg_replace('/\\\\quad|\\\\qquad|\\\\,/', ' ', $clean);
        $clean = preg_replace('/\\\\varepsilon(?![a-zA-Z])/', '\\epsilon', $clean);
        $clean = preg_replace('/\\\\vartheta(?![a-zA-Z])/', '\\theta', $clean);
        $clean = preg_replace('/\\\\varphi(?![a-zA-Z])/', '\\phi', $clean);
        $clean = preg_replace('/\\\\varrho(?![a-zA-Z])/', '\\rho', $clean);
        $clean = preg_replace('/\\\\varpi(?![a-zA-Z])/', '\\pi', $clean);
        $clean = preg_replace('/\\\\varsigma(?![a-zA-Z])/', '\\sigma', $clean);

        // Strip visual styling commands
        $clean = preg_replace('/\\\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline)\\{([^}]+)\\}/', '$2', $clean);
        $clean = preg_replace('/\\\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline)\s*(\\\\[a-zA-Z]+|[a-zA-Z0-9])/', '$2', $clean);
        $hasHtml = true;
        while ($hasHtml) {
            $next = preg_replace('/\\\\(cssId|class|style|href)\\{[^{}]*\\}\\{((?:[^{}]|\\{[^{}]*\\})*)\\}/', '$2', $clean);
            if ($next === $clean) {
                $hasHtml = false;
            } else {
                $clean = $next;
            }
        }
        $clean = preg_replace('/\\\\(cssId|class|style|href)\b/', '', $clean);

        // Canonicalize fractions
        $hasFraction = true;
        while ($hasFraction) {
            $next = preg_replace('/\\\\(?:d|t)?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/', '($1)/($2)', $clean);
            if ($next === $clean) {
                $hasFraction = false;
            } else {
                $clean = $next;
            }
        }

        // Canonicalize vector operators
        $clean = preg_replace('/\\\\nabla\s*\\\\times/', 'curl', $clean);
        $clean = preg_replace('/\\\\nabla\s*\\\\cdot/', 'div', $clean);
        $clean = preg_replace('/\\\\nabla\^2/', 'laplacian', $clean);
        $clean = preg_replace('/\\\\nabla/', 'grad', $clean);

        // Canonicalize limits: \to 0 -> =0
        $clean = preg_replace('/\\\\to\s*0/', '=0', $clean);
        $clean = preg_replace('/\\\\rightarrow\s*0/', '=0', $clean);

        // Strip whitespace and commas
        $clean = preg_replace('/\s+/', '', $clean);
        $clean = str_replace(',', '', $clean);
        return strtolower($clean);
    }

    /**
     * Normalizes LaTeX mathematical strings to ignore white spaces, styles, and braces.
     */
    public function normalizeLatex(string $latex): string
    {
        $normalized = $latex;
        $normalized = preg_replace('/\\\\varepsilon(?![a-zA-Z])/', '\\epsilon', $normalized);
        $normalized = preg_replace('/\\\\vartheta(?![a-zA-Z])/', '\\theta', $normalized);
        $normalized = preg_replace('/\\\\varphi(?![a-zA-Z])/', '\\phi', $normalized);
        $normalized = preg_replace('/\\\\varrho(?![a-zA-Z])/', '\\rho', $normalized);
        $normalized = preg_replace('/\\\\varpi(?![a-zA-Z])/', '\\pi', $normalized);
        $normalized = preg_replace('/\\\\varsigma(?![a-zA-Z])/', '\\sigma', $normalized);
        // Strip delimiters
        $normalized = preg_replace('/^\\\\\\(/', '', $normalized);
        $normalized = preg_replace('/\\\\\\)$/', '', $normalized);
        $normalized = preg_replace('/^\\\\\\[/', '', $normalized);
        $normalized = preg_replace('/\\\\\\]$/', '', $normalized);
        $normalized = preg_replace('/^\$\$/', '', $normalized);
        $normalized = preg_replace('/\$\$$/', '', $normalized);
        $normalized = preg_replace('/^\$/', '', $normalized);
        $normalized = preg_replace('/\$$/', '', $normalized);

        // Strip visual styling commands like \vec, \mathbf, \hat, \mathrm, \cssId
        $normalized = preg_replace('/\\\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline)\\{([^}]+)\\}/', '$2', $normalized);
        $normalized = preg_replace('/\\\\(mathbf|mathsf|mathrm|text|boldsymbol|mathcal|vec|hat|bar|tilde|dot|ddot|underline)\s*(\\\\[a-zA-Z]+|[a-zA-Z0-9])/', '$2', $normalized);

        // Strip MathJax HTML extension wraps (\class, \cssId, \style, \href) to compare only pure math
        $hasHtml = true;
        while ($hasHtml) {
            $next = preg_replace('/\\\\(cssId|class|style|href)\\{[^{}]*\\}\\{((?:[^{}]|\\{[^{}]*\\})*)\\}/', '$2', $normalized);
            if ($next === $normalized) {
                $hasHtml = false;
            } else {
                $normalized = $next;
            }
        }
        $normalized = preg_replace('/\\\\(cssId|class|style|href)\b/', '', $normalized);

        // Canonicalize LaTeX fraction commands: \frac{A}{B} -> A/B
        $hasFraction = true;
        while ($hasFraction) {
            $next = preg_replace('/\\\\(?:d|t)?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/', '$1/$2', $normalized);
            if ($next === $normalized) {
                $hasFraction = false;
            } else {
                $normalized = $next;
            }
        }

        // Flatten braced subscripts for comparison: e.g. _{ext} -> _ext, _{GUT} -> _gut
        $normalized = preg_replace('/_\{([^}]+)\}/', '_$1', $normalized);

        // Strip whitespaces, backslashes, and braces
        $normalized = preg_replace('/[^a-zA-Z0-9_\\^\\-=+\\/*()\\[\\]<>\.,;?]/', '', $normalized);
        $normalized = strtolower($normalized);

        // Normalize algebraic structure (commutative sorting of products and sums)
        return $this->normalizeAlgebraicStructure($normalized);
    }

    /**
     * Generates ordered, collision-guarded secondary LaTeX lookup candidates for
     * PhysicsService::searchFormulaByLatex() when exact primary normalization misses.
     *
     * Primary index keys in formulas_latex_index.json remain completely untouched.
     *
     * @return array<int, array{latex: string, allow_flip: bool, require_equation_type: bool}>
     */
    public function buildSecondaryLatexCandidates(string $latex): array
    {
        $clean = $this->stripOuterAndTrailingAnnotations($latex);
        if ($clean === '') {
            return [];
        }

        $candidates = [];
        $seen = [];
        $push = static function (string $expr, bool $allowFlip = true, bool $requireEqType = false) use (&$candidates, &$seen): void {
            $expr = trim($expr);
            if ($expr === '') {
                return;
            }
            $key = $expr . '|' . ($allowFlip ? '1' : '0') . '|' . ($requireEqType ? '1' : '0');
            if (!isset($seen[$key])) {
                $seen[$key] = true;
                $candidates[] = [
                    'latex' => $expr,
                    'allow_flip' => $allowFlip,
                    'require_equation_type' => $requireEqType,
                ];
            }
        };

        // Pass A: Cleaned trailing prose punctuation/notes + symmetric RHS = LHS equality flip
        $push($clean, true, false);

        // Pass B: Exact definitional operators (\equiv, :=, \triangleq, \doteq) -> =
        $defMapped = $this->mapExactDefinitionalOperators($clean);
        if ($defMapped !== $clean) {
            $push($defMapped, true, false);
        }

        // Pass C: Non-zero, non-numeric asymptotic/approximate relations (\approx, \simeq) -> =
        $approxMapped = $this->mapCompoundApproximateOperators($defMapped);
        if ($approxMapped !== $defMapped) {
            $push($approxMapped, true, false);
        }

        $base = $approxMapped;

        // Pass D: Guarded spacetime/phase-space coordinate argument stripping (e.g. \psi(x) -> \psi)
        $coordStripped = $this->stripCoordinateArguments($base);
        if ($coordStripped !== $base && !$this->isSingleBareSymbolZero($coordStripped)) {
            $push($coordStripped, true, false);
        }

        // Pass E: Field/wavefunction bilinear norm equivalence (\psi^\dagger \psi, \psi^* \psi -> |\psi|^2)
        foreach ([$base, $coordStripped] as $src) {
            $bilinear = $this->mapWavefunctionBilinearNorms($src);
            if ($bilinear !== $src && !$this->isSingleBareSymbolZero($bilinear)) {
                $push($bilinear, true, false);
            }
        }

        // Pass F: Part 4A structural notation variants (\mathbb{I} <-> I/1, \sum_i <-> \sum, (cdt)^2 -> c^2dt^2, X/(2m) -> \frac{X}{2m}, \partial_t <-> \frac{\partial}{\partial t}, dummy indices)
        foreach ($this->buildPart4ANotationVariants($coordStripped !== $base ? $coordStripped : $base) as $variant) {
            if (!$this->isSingleBareSymbolZero($variant)) {
                $push($variant, true, false);
            }
        }

        // Pass G: Compound chained equalities (A = B = C)
        $chainSource = ($coordStripped !== $base && !$this->isSingleBareSymbolZero($coordStripped))
            ? $coordStripped
            : $base;
        if (substr_count($chainSource, '=') >= 2) {
            $parts = array_values(array_filter(
                array_map('trim', explode('=', $chainSource)),
                static fn(string $p): bool => $p !== ''
            ));
            $partCount = count($parts);
            if ($partCount >= 3 && $partCount <= 4) {
                $pairs = [
                    [$parts[0], $parts[1]],
                    [$parts[0], $parts[$partCount - 1]],
                    [$parts[1], $parts[2]],
                ];
                foreach ($pairs as [$lhs, $rhs]) {
                    if (!$this->isCompoundMathSide($lhs) && !$this->isCompoundMathSide($rhs)) {
                        continue;
                    }
                    $subEq = $lhs . ' = ' . $rhs;
                    if ($this->isSingleBareSymbolZero($subEq)) {
                        continue;
                    }
                    $push($subEq, true, true);
                }
            }
        }

        return $candidates;
    }

    /**
     * Checks whether a single-variable equality flip (e.g. t = t_0 -> T_0 = t) preserves
     * root ASCII symbol case, preventing lowercase/uppercase cross-domain collisions while
     * allowing genuine flips (n = m <-> m = n, m_g = m_i <-> m_i = m_g, H = E <-> E = H).
     */
    public function isSafeFlippedMatch(string $candidateLatex, string $matchedEquation): bool
    {
        if (substr_count($candidateLatex, '=') !== 1 || substr_count($matchedEquation, '=') !== 1) {
            return true;
        }
        [$cL, $cR] = array_map('trim', explode('=', $candidateLatex, 2));
        if ($this->isCompoundMathSide($cL) || $this->isCompoundMathSide($cR)) {
            return true;
        }
        $extractAsciiRoots = static function (string $expr): array {
            $stripped = preg_replace('/\\\\[a-zA-Z]+/', ' ', $expr) ?? $expr;
            $stripped = preg_replace('/_\{[^{}]*\}|_[a-zA-Z0-9]+|\^\{[^{}]*\}|\^[a-zA-Z0-9]+/', ' ', $stripped) ?? $stripped;
            if (preg_match_all('/[a-zA-Z]/', $stripped, $m)) {
                $roots = array_unique($m[0]);
                sort($roots);
                return $roots;
            }
            return [];
        };
        $candRoots = $extractAsciiRoots($candidateLatex);
        $matchRoots = $extractAsciiRoots($matchedEquation);
        if (empty($candRoots) || empty($matchRoots)) {
            return true;
        }
        return $candRoots === $matchRoots;
    }

    private function stripOuterAndTrailingAnnotations(string $latex): string
    {
        $s = trim($latex);
        $s = preg_replace('/^\\\\\(|\\\\\)$|^\\\\\[|\\\\\]$|^\$\$|\$\$$|^\$|\$$/', '', $s) ?? $s;
        $s = trim($s);
        $s = rtrim($s, " \t\n\r,.;:");
        $s = preg_replace('/(?:\\\\quad|\\\\qquad|\s+)*\(\s*\\\\(?:text|mathrm)\{[^{}]*\}\s*\)\s*$/', '', $s) ?? $s;
        return trim($s);
    }

    private function mapExactDefinitionalOperators(string $s): string
    {
        $s = preg_replace(
            '/\\\\(?:equiv|triangleq|doteq|stackrel\{\\\\text\{def\}\}\{=\}|overset\{\\\\text\{def\}\}\{=\})(?![a-zA-Z])/',
            '=',
            $s
        ) ?? $s;
        return str_replace([':=', '=:'], '=', $s);
    }

    private function mapCompoundApproximateOperators(string $s): string
    {
        if (!preg_match('/\\\\(?:approx|simeq)(?![a-zA-Z])/', $s)) {
            return $s;
        }
        $replaced = preg_replace('/\\\\(?:approx|simeq)(?![a-zA-Z])/', '=', $s) ?? $s;
        if (substr_count($replaced, '=') !== 1) {
            return $s;
        }
        [$lhs, $rhs] = array_map('trim', explode('=', $replaced, 2));
        if ($lhs === '' || $rhs === '' || $lhs === '0' || $rhs === '0' || is_numeric($lhs) || is_numeric($rhs)) {
            return $s;
        }
        return $replaced;
    }

    private function stripCoordinateArguments(string $s): string
    {
        $coordAtom = '(?:\\\\(?:mathbf|vec|boldsymbol)\{[rxkpq]\}|[xyztkrspqa]|\\\\tau|\\\\omega|\\\\eta)(?:[\'012]|_[a-zA-Z0-9]+|\\^[a-zA-Z\\\\]+)?';
        $coordList = $coordAtom . '(?:\s*,\s*' . $coordAtom . ')*';
        $protectedOps = '(?<!\\\\sin)(?<!\\\\cos)(?<!\\\\tan)(?<!\\\\cot)(?<!\\\\sec)(?<!\\\\csc)'
            . '(?<!\\\\sinh)(?<!\\\\cosh)(?<!\\\\tanh)(?<!\\\\exp)(?<!\\\\ln)(?<!\\\\log)(?<!\\\\det)'
            . '(?<!\\\\dim)(?<!\\\\ker)(?<!\\\\lim)(?<!\\\\delta)(?<!\\\\Delta)(?<!\\\\Theta)(?<!\\\\Gamma)(?<!\\\\zeta)'
            . '(?<!\bsin)(?<!\bcos)(?<!\btan)(?<!\bexp)(?<!\bln)(?<!\blog)(?<!\bdet)(?<!\bTr)(?<!\btr)(?<!\bO)';
        $pattern = '/' . $protectedOps . '((?:\\\\[a-zA-Z]+|[a-zA-Z])(?:_(?:\{[^{}]+\}|[a-zA-Z0-9\\\\]+)|\\^(?:\{[^{}]+\}|[a-zA-Z0-9\\\\*+]+)|\')*)\(\s*' . $coordList . '\s*\)/';

        $prev = null;
        $curr = $s;
        while ($prev !== $curr) {
            $prev = $curr;
            $curr = preg_replace($pattern, '$1', $curr) ?? $curr;
        }
        return $curr;
    }

    /**
     * Generates surgical notation variants resolving existing canonical cards without duplicate shards.
     *
     * @return string[]
     */
    private function buildPart4ANotationVariants(string $s): array
    {
        $out = [];
        $work = $s;

        // 1. Unwrap \mathbb{X} -> X (e.g. \hat{\mathbb{I}} -> \hat{I} -> I)
        $bb = preg_replace('/\\\\mathbb\{([A-Za-z0-9]+)\}/', '$1', $work) ?? $work;
        if ($bb !== $work) {
            $out[] = $bb;
            $work = $bb;
        }

        // 2. Operator identity equivalence: S^\dagger S = 1 <-> S^\dagger S = I, P_L + P_R = I <-> P_L + P_R = 1, 1 \pm \gamma^5 <-> I \pm \gamma^5
        if (preg_match('/\^\s*\{?\\\\dagger\}?\s*[A-Za-z\\\\]+\s*=\s*1$/', $work)) {
            $out[] = preg_replace('/=\s*1$/', '= I', $work) ?? $work;
        }
        if (preg_match('/^P_L\s*\+\s*P_R\s*=\s*I$/', $work)) {
            $out[] = 'P_L + P_R = 1';
        }
        if (str_contains($work, '\\gamma^5') || str_contains($raw = $s, '\\gamma^5')) {
            $g5 = preg_replace('/\(\s*1\s*([+\-])\s*\\\\gamma\^5\s*\)/', '(\\mathbb{I} $1 \\gamma^5)', $work) ?? $work;
            if ($g5 !== $work) {
                $out[] = $g5;
            }
            $g5Bare = preg_replace('/\(\s*1\s*([+\-])\s*\\\\gamma\^5\s*\)/', '(I $1 \\gamma^5)', $work) ?? $work;
            if ($g5Bare !== $work) {
                $out[] = $g5Bare;
            }
        }

        // 2b. Commuted prefactor on parenthesized half-integer oscillator quantum number (n + 1/2)\hbar\omega -> \hbar\omega(n + 1/2)
        if (preg_match('/\(\s*([A-Za-z0-9_]+)\s*([+\-])\s*(?:\\\\frac\{1\}\{2\}|1\/2)\s*\)\s*(\\\\hbar\s*\\\\omega(?:_[a-zA-Z0-9]+)?)/', $work)) {
            $out[] = preg_replace(
                '/\(\s*([A-Za-z0-9_]+)\s*([+\-])\s*(?:\\\\frac\{1\}\{2\}|1\/2)\s*\)\s*(\\\\hbar\s*\\\\omega(?:_[a-zA-Z0-9]+)?)/',
                '$3 ($1 $2 1/2)',
                $work
            ) ?? $work;
        }

        // 2c. Feynman slash macro equivalence: \slashed{D} <-> \not{D}
        if (str_contains($work, '\\slashed{')) {
            $out[] = preg_replace('/\\\\slashed\{([^{}]+)\}/', '\\not{$1}', $work) ?? $work;
        } elseif (str_contains($work, '\\not{')) {
            $out[] = preg_replace('/\\\\not\{([^{}]+)\}/', '\\slashed{$1}', $work) ?? $work;
        }

        // 3. Strip summation index/limit bounds (\sum_{i=1}^n, \sum_i -> \sum) and domain-only integral subscripts (\int_S, \int_V -> \int)
        if (str_contains($work, '\\sum')) {
            $sumBare = preg_replace('/\\\\sum(?:_(?:\{[^{}]*\}|[a-zA-Z0-9]+))?(?:\^(?:\{[^{}]*\}|[a-zA-Z0-9\\\\]+))?/', '\\sum ', $work) ?? $work;
            if ($sumBare !== $work) {
                $out[] = trim($sumBare);
            }
        }
        if (str_contains($work, '\\int_')) {
            $intBare = preg_replace('/\\\\int_(?:\{[A-Za-z\\\\]+\}|[A-Za-z])(?![\^_])/', '\\int ', $work) ?? $work;
            if ($intBare !== $work) {
                $out[] = trim($intBare);
            }
        }

        // 4. Squared relativistic time differential (c dt)^2 -> c^2 dt^2
        if (preg_match('/\(\s*c\s*dt\s*\)\s*\^\s*2/', $work)) {
            $out[] = preg_replace('/\(\s*c\s*dt\s*\)\s*\^\s*2/', 'c^2 dt^2', $work) ?? $work;
        }

        // 5. Parenthesized inline denominators X/(Ym) -> \frac{X}{Ym} and simple scalar X/3 -> \frac{1}{3} X
        if (str_contains($work, '/')) {
            $fracParen = preg_replace('/((?:\\\\(?:hat|vec|mathbf)\{[^{}]+\}|\\\\[a-zA-Z]+|[A-Za-z0-9_]+)(?:\^(?:\{[^{}]+\}|[0-9a-zA-Z]+))?)\s*\/\s*\(\s*([0-9A-Za-z\\\\_^\s]+)\s*\)/', '\\frac{$1}{$2}', $work) ?? $work;
            if ($fracParen !== $work) {
                $out[] = $fracParen;
                // Also bare non-fraction form X / Ym (matches \lambda = \hbar / mc)
                $out[] = preg_replace('/((?:\\\\[a-zA-Z]+|[A-Za-z0-9_]+)(?:\^[0-9]+)?)\s*\/\s*\(\s*([0-9A-Za-z\\\\_^\s]+)\s*\)/', '$1 / $2', $work) ?? $work;
            }
            if (preg_match('/^([A-Za-z]+)\s*=\s*([A-Za-z]+)\s*\/\s*([2-9])$/', $work, $m)) {
                $out[] = "{$m[1]} = \\frac{1}{{$m[3]}} {$m[2]}";
            }
        }

        // 6. Shorthand partial_t <-> \frac{\partial}{\partial t} and von Neumann total-derivative notation
        if (str_contains($work, '\\partial_t')) {
            $dtExpanded = preg_replace('/\\\\partial_t\s*(\\\\(?:hat|vec|mathbf)\{[^{}]+\}|\\\\[a-zA-Z]+|[A-Za-z])/', '\\frac{\\partial $1}{\\partial t}', $work) ?? $work;
            if ($dtExpanded !== $work) {
                $out[] = $dtExpanded;
            }
        }
        if (preg_match('/\\\\frac\{\s*d\s*(\\\\hat\{\\\\rho\}|\\\\rho)\s*\}\{\s*dt\s*\}/', $work)) {
            $out[] = preg_replace('/\\\\frac\{\s*d\s*(\\\\hat\{\\\\rho\}|\\\\rho)\s*\}\{\s*dt\s*\}/', '\\partial_t $1', $work) ?? $work;
        }

        // 7. Standard dummy-index & geometric-RHS aliases
        if (preg_match('/^\\\\nabla_\\\\(?:sigma|rho|nu|mu|beta|gamma)\s*g_\{?\\\\mu\\\\nu\}?\s*=\s*0$/', $work)) {
            $out[] = '\\nabla_\\alpha g_{\\mu\\nu} = 0';
        }
        if (preg_match('/^\\\\langle\s*m\s*\|\s*n\s*\\\\rangle\s*=\s*\\\\delta_\{?mn\}?$/', $work)) {
            $out[] = '\\langle n | m \\rangle = \\delta_{nm}';
        }
        if (preg_match('/^V\s*=\s*(?:\\\\frac\{4\}\{3\}|4\/3)\s*\\\\pi\s*r\^3$/', $work)) {
            $out[] = '\\frac{4}{3}\\pi r^3';
        }
        if (preg_match('/^p\s*=\s*(?:\\\\frac\{\\\\partial\s*S\}\{\\\\partial\s*q\}|\\\\partial\s*S\s*\/\s*\\\\partial\s*q)$/', $work)) {
            $out[] = 'p_i = \\partial S / \\partial q_i';
        }

        // 8. Exponential notation equivalence: e^{X} <-> \exp(X) and e^{-A / B} <-> e^{-\frac{A}{B}}
        if (str_contains($work, 'e^{')) {
            $expSlashToFrac = preg_replace(
                '/e\^\{\s*(-?)\s*([^{}\/]+?)\s*\/\s*([^{}\/]+?)\s*\}/',
                'e^{$1\\frac{$2}{$3}}',
                $work
            ) ?? $work;
            if ($expSlashToFrac !== $work) {
                $out[] = $expSlashToFrac;
            }
            $asExpFn = preg_replace('/e\^\{([^{}]+)\}/', '\\exp($1)', $expSlashToFrac) ?? $expSlashToFrac;
            if ($asExpFn !== $work) {
                $out[] = $asExpFn;
            }
        } elseif (str_contains($work, '\\exp')) {
            $expToE = preg_replace('/\\\\exp\s*(?:\\\\left)?\(\s*([^()]+?)\s*(?:\\\\right)?\)/', 'e^{$1}', $work) ?? $work;
            if ($expToE !== $work) {
                $out[] = $expToE;
            }
        }

        return array_values(array_unique($out));
    }

    /**
     * Returns true when $latex is a bare single symbol (optionally wrapped in vector/hat/dot/bar styles,
     * with no relational/binary operators, arguments, subscripts, or superscripts), such as `r`, `\mathbf{r}`,
     * `\hat{\mathbf{r}}`, `a`, `\mathbf{a}`, `p`, `q`, `\dot{q}`, or `\hbar`.
     */
    public function isStandaloneSingleSymbol(string $latex): bool
    {
        $s = trim($latex);
        if ($s === '') {
            return false;
        }
        $s = preg_replace('/^(?:\\\\\[|\\\\\(|\$\$|\$)|(?:\\\\\]|\\\\\)|\$\$|\$)$/', '', $s) ?? $s;
        $s = trim($s);
        $prev = null;
        while ($prev !== $s) {
            $prev = $s;
            $s = preg_replace('/\\\\(?:mathbf|vec|hat|bar|dot|ddot|tilde|boldsymbol|mathrm|mathsf|mathcal|mathbb)\{\s*([^{}]+?)\s*\}/', '$1', $s) ?? $s;
        }
        return (bool)preg_match('/^(?:[a-zA-Z]|\\\\[a-zA-Z]+)$/', trim($s));
    }

    private function mapWavefunctionBilinearNorms(string $s): string
    {
        // Restrict X^\dagger X / X^* X -> |X|^2 to state/field symbols (excluding unitary/identity operators U, S, I, M)
        return preg_replace_callback(
            '/(\\\\[a-zA-Z]+|[a-zA-Z])\s*\^\s*(?:\{\s*(?:\\*|\\\\dagger|\\\\ast)\s*\}|\\*|\\\\dagger|\\\\ast)\s*\1(?![a-zA-Z0-9_])/',
            static function (array $m): string {
                $sym = $m[1];
                if (in_array($sym, ['U', 'S', 'I', 'M', 'A', 'B', 'H', 'T', 'V', '\\hat{U}', '\\hat{I}'], true)) {
                    return $m[0];
                }
                return '|' . $sym . '|^2';
            },
            $s
        ) ?? $s;
    }

    private function isSingleBareSymbolZero(string $s): bool
    {
        return (bool)preg_match(
            '/^(?:\\\\(?:mathbf|vec|hat|boldsymbol)\{[a-zA-Z\\\\]+\}|\\\\[a-zA-Z]+|[a-zA-Z])\s*=\s*(?:0|\\\\mathbf\{0\}|\\\\vec\{0\})$/',
            trim($s)
        );
    }

    private function isCompoundMathSide(string $side): bool
    {
        $compact = preg_replace('/\s+/', '', $side) ?? $side;
        if ($compact === '') {
            return false;
        }
        // Collapse style wrappers (\hat{U} -> U, \mathbf{F}_{new} -> F_{new})
        $compact = preg_replace('/\\\\(?:mathbf|vec|hat|bar|tilde|dot|ddot|mathcal|mathrm|boldsymbol)\{([^{}]+)\}/', '$1', $compact) ?? $compact;
        // Collapse a single identifier with optional subscript/prime into one token 'X'
        $tokenized = preg_replace('/(?:\\\\[a-zA-Z]+|[a-zA-Z0-9]+)(?:_(?:\{[^{}]*\}|[a-zA-Z0-9+\-]))?\'*/', 'X', $compact) ?? $compact;
        return $tokenized !== 'X';
    }

    private function sortTermFactors(string $term, array $multiSymbols): string
    {
        $temp = $term;
        $factors = [];

        // 1. Extract division blocks (e.g. /2)
        $pattern = '/\/(?:[0-9]+|dtau|dtheta|dphi|dchi|deta|domega|dlambda|dpsi|ds|dt|dx|dy|dz|dr|dp|dq|df|dg|dh|dk|epsilon|theta|phi|rho|pi|sigma|tau|int|oint|iint|iiint|partial|nabla|hbar|psi|lambda|omega|gamma|mu|nu|eta|delta|beta|alpha|chi|zeta|[a-zA-Z])/';
        $temp = preg_replace_callback($pattern, function ($matches) use (&$factors) {
            $factors[] = $matches[0];
            return '';
        }, $temp);

        // 2. Extract multi-character symbols (with optional exponents like ^2 or 2)
        foreach ($multiSymbols as $sym) {
            $regex = '/' . preg_quote($sym, '/') . '(?:_[a-zA-Z0-9]+)?(?:\^[0-9]+|[0-9]+)?/';
            $temp = preg_replace_callback($regex, function ($matches) use (&$factors) {
                $factors[] = $matches[0];
                return ' ';
            }, $temp);
        }

        // 3. Extract remaining single letters/variables with optional subscripts and exponents (e.g. e_gut, e^2, e2, c)
        $temp = preg_replace_callback('/[a-zA-Z](?:_[a-zA-Z0-9]+)?(?:\^[0-9]+|[0-9]+)?/', function ($matches) use (&$factors) {
            $factors[] = $matches[0];
            return ' ';
        }, $temp);

        // 4. Extract any remaining numbers
        $temp = preg_replace_callback('/[0-9]+/', function ($matches) use (&$factors) {
            $factors[] = $matches[0];
            return ' ';
        }, $temp);

        sort($factors);
        return implode('', $factors);
    }

    private function normalizeAlgebraicStructure(string $latex): string
    {
        $parts = explode('=', $latex);
        $normalizedParts = [];

        $multiSymbols = [
            'dtau', 'dtheta', 'dphi', 'dchi', 'deta', 'domega', 'dlambda', 'dpsi', 'ds', 'dt', 'dx', 'dy', 'dz', 'dr', 'dp', 'dq', 'df', 'dg', 'dh', 'dk',
            'epsilon', 'theta', 'phi', 'rho', 'pi', 'sigma', 'tau', 'int', 'oint', 'iint', 'iiint',
            'partial', 'nabla', 'hbar', 'psi', 'lambda', 'omega', 'gamma', 'mu', 'nu', 'eta', 'delta',
            'beta', 'alpha', 'chi', 'zeta'
        ];

        foreach ($parts as $part) {
            $tokens = preg_split('/([+\-])/', $part, -1, PREG_SPLIT_DELIM_CAPTURE | PREG_SPLIT_NO_EMPTY);

            $currentSign = '+';
            $terms = [];

            foreach ($tokens as $tok) {
                if ($tok === '+' || $tok === '-') {
                    $currentSign = $tok;
                } else {
                    $sortedTerm = $this->sortTermFactors($tok, $multiSymbols);
                    if (!empty($sortedTerm)) {
                        $terms[] = [
                            'sign' => $currentSign,
                            'term' => $sortedTerm
                        ];
                    }
                    $currentSign = '+';
                }
            }

            usort($terms, function ($a, $b) {
                return strcmp($a['term'], $b['term']);
            });

            $joined = '';
            foreach ($terms as $i => $t) {
                if ($i === 0) {
                    if ($t['sign'] === '-') {
                        $joined .= '-';
                    }
                    $joined .= $t['term'];
                } else {
                    $joined .= $t['sign'] . $t['term'];
                }
            }
            $normalizedParts[] = $joined;
        }

        return implode('=', $normalizedParts);
    }

    /**
     * Synthesizes a structured formula explanation dynamically from LaTeX AST parsing
     * when a formula is missing from pre-compiled JSON shards.
     *
     * Strictly derives every narrative claim from operators and structures actually
     * present in $latex (never hallucinating spatial gradients, curls, or denominators).
     */
    public function synthesizeFormulaExplanation(string $latex): array
    {
        if (empty($latex)) {
            return [];
        }

        $canonical = $this->canonicalizeLatex($latex);
        if (empty($canonical)) {
            return [];
        }

        $raw = trim($latex);
        $hasTimeDeriv = (bool)preg_match('/\\\\partial_?\{?t\}?|\\\\partial\s*t\b|\\\\frac\{\s*(?:d|\\\\partial)[^{}]*\}\{\s*(?:d|\\\\partial)\s*t|\\\\(?:dot|ddot)\b/', $raw);
        $hasCovariantDeriv = (bool)preg_match('/\\\\(?:partial|nabla|Box|square)\s*[\^_]?\s*\{?\\\\?(?:mu|nu|alpha|beta|rho|sigma|lambda)?/', $raw)
            && (bool)preg_match('/\\\\(?:Box|square)\b|\\\\(?:partial|nabla)\s*[\^_]\s*\{?\s*\\\\(?:mu|nu|alpha|beta|rho|sigma|lambda)/', $raw);
        $hasSpatialDeriv = (bool)preg_match('/\\\\nabla\b|\\\\Delta\s*(?![xpEtVTSQ]\b)|\\\\partial\s*[\^_]?\s*\{?[xyzr]\}?|\\\\frac\{\s*(?:d|\\\\partial)[^{}]*\}\{\s*(?:d|\\\\partial)\s*[xyzr]\b/', $raw);
        $hasAnyDeriv = $hasTimeDeriv || $hasCovariantDeriv || $hasSpatialDeriv || (bool)preg_match('/\\\\frac\{\s*(?:d|\\\\partial|\\\\delta)/', $raw);
        $hasIntegral = (bool)preg_match('/\\\\(?:int|oint|iint|iiint)\b/', $raw);
        $hasClosedIntegral = (bool)preg_match('/\\\\oint\b/', $raw);
        $hasSum = (bool)preg_match('/\\\\sum\b/', $raw);
        $hasTrace = (bool)preg_match('/(?:\\\\operatorname\{Tr\}|\\\\mathrm\{Tr\}|\\\\Tr|\bTr)\s*[\(\[\{\\\\]/', $raw);
        $hasBracket = (bool)preg_match('/^\s*\[[^\[\]]+,[^\[\]]+\]|^\s*\\\\\{[^{}]+,[^{}]+\\\\\}/', $raw);
        $hasBraKet = (bool)preg_match('/\\\\langle[\s\S]*?(?:\||\\\\mid)[\s\S]*?\\\\rangle/', $raw);
        $hasArrow = (bool)preg_match('/\\\\(?:to|rightarrow|mapsto|longrightarrow)\b/', $raw);
        $hasInequality = (bool)preg_match('/\\\\(?:le|leq|ge|geq|ll|gg|neq)\b|[<>]/', $raw) && !$hasBraKet && !$hasArrow;
        $hasPropto = (bool)preg_match('/\\\\(?:propto|sim)\b/', $raw);
        $hasEquality = (bool)preg_match('/(?<![<>!])=|\\\\(?:equiv|approx|simeq|cong|triangleq|doteq)\b|:=/', $raw);
        $hasFraction = (bool)preg_match('/\\\\frac\s*\{|\//', $raw);

        $title = "Custom Expression";
        $intro = "This mathematical expression specifies a structural combination of physical quantities.";
        $summary = "Evaluates the composite algebraic or operator form directly from its constituent symbols.";
        $interpretation = "Each factor and operator contributes according to the dimensional and algebraic conventions shown in the component breakdown.";
        $symmetry = "Transformational properties follow from the tensorial, spinorial, or scalar character of the constituent variables.";
        $limits = "Behavior at extremal regimes follows directly as individual parameters approach zero or asymptotic bounds.";

        // 1. Classical Mechanics & Force / Acceleration / Newton's Second Law
        if (
            strpos($canonical, 'f=ma') !== false
            || (strpos($canonical, 'f=') !== false && (
                strpos($canonical, 'd^2') !== false
                || strpos($canonical, 'dt^2') !== false
                || strpos($canonical, 'dv/dt') !== false
                || strpos($canonical, 'dp/dt') !== false
                || strpos($canonical, 'ddot') !== false
            ))
        ) {
            $title = "Newton's Second Law of Motion (Differential Form)";
            $intro = "Relates the net vector force acting on a particle to its mass and the second time derivative of position (acceleration).";
            $summary = 'The net vector force equals mass times instantaneous acceleration: $\mathbf{F} = m \frac{d^2 \mathbf{r}}{dt^2}$.';
            $interpretation = 'The differential operator $\frac{d^2 \mathbf{r}}{dt^2}$ represents the instantaneous acceleration vector $\mathbf{a}$. Multiplying by inertial mass $m$ determines the net force required to change the particle\'s state of motion.';
            $symmetry = "Galilean-invariant under constant velocity transformations; invariant under 3D spatial rotations and translations.";
            $limits = 'Valid for constant-mass particles at non-relativistic speeds ($v \ll c$) in inertial reference frames.';
        }
        // 2. Electromagnetism & Vector Calculus Curl / Divergence
        elseif (strpos($canonical, 'curl') !== false || strpos($canonical, 'div') !== false) {
            if ((strpos($canonical, 'curle=0') !== false || strpos($canonical, 'curl=0') !== false) || (strpos($canonical, 'curle') !== false && strpos($canonical, 'curlb') !== false)) {
                $title = "Static Limits of Maxwell's Equations";
                $intro = "The steady-state or static limits of Maxwell's equations govern electromagnetic phenomena when charge distributions and currents are non-varying in time.";
                $summary = "Under static conditions where fields do not change over time, the electric field is irrotational (curl-free), while magnetic fields are generated purely by steady electric current density.";
                $interpretation = 'In the static limit, the induced electric field from changing magnetic fields vanishes ($\nabla \times \mathbf{E} = 0$), allowing the electric field to be represented as the gradient of a scalar electrostatic potential ($\mathbf{E} = -\nabla V$). Simultaneously, the displacement current term vanishes, causing the curl of the magnetic field to depend exclusively on static current density ($\nabla \times \mathbf{B} = \mu_0 \mathbf{J}$).';
                $symmetry = 'Originates from time-translation invariance ($\partial / \partial t = 0$) and local gauge symmetry under steady current distributions.';
                $limits = "Valid in non-radiating, low-frequency, or zero-frequency steady-state electrodynamics where inductive and displacement currents are negligible.";
            } elseif (strpos($canonical, 'curle') !== false) {
                $title = "Faraday's Law of Induction / Electric Field Curl";
                $intro = "Defines the curl of the electric field, relating rotational electric field circulation to changing magnetic fields.";
                $summary = "Changing magnetic flux generates an induced circulation in the surrounding electric field.";
                $interpretation = 'The curl operator ($\nabla \times \mathbf{E}$) measures the local vorticity or circulation of the electric field lines per unit area.';
                $symmetry = "Lorentz-covariant under relativistic transformations; invariant under spatial rotations.";
                $limits = 'In the static limit ($\partial \mathbf{B}/\partial t = 0$), the curl vanishes, reducing the field to electrostatic conservative form.';
            } elseif (strpos($canonical, 'curlb') !== false) {
                $title = "Ampère-Maxwell Law / Magnetic Field Curl";
                $intro = "Relates the spatial circulation of the magnetic field to electric current density and displacement currents.";
                $summary = "Magnetic field lines curl around moving electric charges and time-varying electric fields.";
                $interpretation = 'The circulation of $\mathbf{B}$ around a closed loop is driven by the net current and displacement flux enclosed by that loop.';
                $symmetry = "Preserves gauge symmetry under electromagnetic gauge transformations.";
                $limits = 'In vacuum with zero current density ($\mathbf{J}=0$, $\partial \mathbf{E}/\partial t = 0$), the curl vanishes.';
            } elseif (strpos($canonical, 'div') !== false) {
                $title = "Custom Expression — Vector Divergence Relation";
                $intro = "Quantifies the local divergence of a vector field, relating net outward flux per unit volume to local source density or conservation rates.";
                $summary = "Measures whether an infinitesimal neighborhood acts as a net source, sink, or solenoidal conduit for field lines.";
                $interpretation = "Positive divergence indicates net outward flux sourced locally, negative divergence indicates net inward convergence into a sink, and vanishing divergence characterizes a solenoidal (source-free) vector field.";
                $symmetry = 'Scalar invariant under three-dimensional spatial rotations $SO(3)$ and translations; connected to boundary surface flux via the Gauss–Ostrogradsky divergence theorem.';
                $limits = "In source-free domains where local charge, mass, or current generation vanishes, the divergence reduces to zero (or balances the negative time rate of density change in continuity laws).";
            } else {
                $title = "Custom Expression — Vector Curl Relation";
                $intro = "Evaluates the local rotational circulation or vorticity density of a three-dimensional vector field.";
                $summary = "Measures the infinitesimal line integral per unit area around a local axis.";
                $interpretation = "Non-zero curl signifies local rotational shear or vortex circulation, whereas an identically vanishing curl on a simply connected domain implies the vector field is conservative and expressible as a scalar gradient.";
                $symmetry = 'Transforms as an axial vector (pseudovector) under spatial rotations $SO(3)$ and parity inversion; linked to closed-loop circulation via Kelvin–Stokes\' theorem.';
                $limits = "In irrotational regimes where rotational sources vanish, the curl approaches zero and closed-contour line integrals vanish.";
            }
        }
        // 3. Second Variation of Action / Stability (strictly lowercase \delta^2, never uppercase \Delta^2 band gaps!)
        elseif (
            strpos($latex, '\\delta^2') !== false
            || strpos(strtolower($latex), 'bounded') !== false
        ) {
            $isField = (strpos(strtolower($latex), 'field') !== false || strpos($canonical, 'phi') !== false || strpos($canonical, 'psi') !== false);
            $title = $isField ? 'Second Variation of Action in Field Theory ($\delta^2 S_{\text{field}}$)' : 'Second Variation of Action / Entropy Stability ($\delta^2 S_{\text{bounded}}$)';
            $intro = $isField
                ? 'The second variation of action in field theory, denoted as $\delta^2 S_{\text{field}}[\phi]$, represents the second-order functional derivative operator $\frac{\delta^2 S}{\delta \phi(x) \delta \phi(y)}$ acting on field perturbations $\delta \phi(x)$. It governs the local stability of classical vacuum states, soliton solutions, and cosmological background fields.'
                : 'Represents the second-order variation of action or thermodynamic entropy ($\delta^2 S$), used to establish local stability, convexity of thermodynamic potentials, and bounded oscillation modes in physical systems.';
            $summary = $isField
                ? 'The second variation of field action determines whether small field perturbations oscillate harmonically around a stable vacuum or grow exponentially due to tachyonic instability.'
                : 'A bounded second variation ($\delta^2 S \le 0$ or $|\delta^2 S| < \infty$) guarantees that small fluctuations around an equilibrium path or thermodynamic state remain stable and bounded over time.';
            $interpretation = $isField
                ? 'While setting the first variation to zero ($\delta S[\phi] = 0$) yields the classical field equations of motion (e.g., Klein-Gordon, Maxwell, or Einstein field equations), the second variation $\delta^2 S_{\text{field}}$ defines the fluctuation Hessian operator. A positive-definite second variation ($\delta^2 S_{\text{field}} > 0$) guarantees vacuum stability, whereas a negative eigenvalue ($\delta^2 S_{\text{field}} < 0$) signals a tachyonic mode leading to spontaneous symmetry breaking or vacuum decay. In quantum field theory, $\delta^2 S_{\text{field}}$ forms the inverse propagator kernel $\mathcal{D}^{-1}(x,y)$ for path-integral 1-loop quantum corrections.'
                : 'While the first variation ($\delta S = 0$) identifies stationary solutions (equations of motion or equilibrium states), the second variation ($\delta^2 S$) dictates system stability. A bounded or negative-definite second variation ensures that perturbation energies remain localized without exponential growth.';
            $symmetry = $isField
                ? 'Stemming from Hamilton\'s Principle of Stationary Action extended to continuous field degrees of freedom ($S[\phi] = \int \mathcal{L}(\phi, \partial_\mu \phi) \, d^4x$), the second variation operator preserves Poincaré spacetime invariance and gauge symmetries of the field Lagrangian.'
                : 'Derived from Hamilton\'s Principle of Least Action and the Second Law of Thermodynamics under variational field transformations.';
            $limits = $isField
                ? 'In the weak-field or linear perturbation regime ($\delta \phi \to 0$), higher-order functional derivatives $\mathcal{O}(\delta \phi^3)$ are negligible, reducing field dynamics to linear wave propagation. Under infinite spatial boundaries, field perturbations $\delta \phi(x)$ are required to satisfy square-integrable asymptotic fall-off conditions ($\delta \phi \to 0$ as $|x| \to \infty$).'
                : 'In the linear perturbation limit ($\delta S \to 0$), higher-order non-linear terms are negligible, reducing the variation to harmonic stability analysis.';
        }
        // 4. Commutator / Anticommutator / Lie or Poisson Bracket Algebra
        elseif ($hasBracket) {
            $isAnti = str_starts_with(ltrim($raw), '\\{');
            $title = $isAnti ? "Custom Expression — Anticommutator / Bracket Relation" : "Custom Expression — Commutator Relation";
            $intro = $isAnti
                ? "Specifies an anticommutator or canonical bracket relation governing fermionic degrees of freedom, Clifford algebras, or phase-space observables."
                : "Specifies a commutator or Lie bracket relation quantifying operator non-commutativity and infinitesimal symmetry generation.";
            $summary = $isAnti
                ? "Determines symmetric operator pairing or canonical phase-space evolution between two quantities."
                : "Measures the order-dependence of two operations: vanishing when observables are simultaneously measurable or symmetries commute.";
            $interpretation = $isAnti
                ? 'In $\\{A, B\\}$, fermionic operators satisfy $\\{A, B\\} = AB + BA$ (enforcing Pauli exclusion), while in classical Hamiltonian mechanics Poisson brackets govern time evolution and canonical conjugacy.'
                : 'In $[A, B] = AB - BA$, a non-zero right-hand side encodes quantum incompatibility (Robertson–Schrödinger uncertainty) or the structure constants of an underlying Lie algebra.';
            $symmetry = "Preserved under unitary similarity transformations on Hilbert space or canonical symplectomorphisms on phase space; obeys bilinearity and Jacobi-type algebraic identities.";
            $limits = 'When the bracket vanishes, the paired quantities commute (or anticommute), recovering compatible classical observables in the $\hbar \to 0$ correspondence limit.';
        }
        // 5. Dirac Bra-Ket Inner Product / Matrix Element / Expectation Value
        elseif ($hasBraKet) {
            $title = "Custom Expression — Bra-Ket Inner Product";
            $intro = "Evaluates a Dirac bra-ket inner product, transition amplitude, or operator matrix element on a complex Hilbert space.";
            $summary = "Projects a quantum state vector onto a dual bra state (or across an intervening operator) to extract a complex probability amplitude or observable expectation value.";
            $interpretation = "Sesquilinear pairing between dual bra and ket vectors yields a complex scalar whose squared modulus determines physical transition or measurement probabilities, or whose diagonal evaluation yields an observable expectation value.";
            $symmetry = "Invariant under simultaneous unitary transformations $|\psi\\rangle \\to \\hat{U}|\psi\\rangle$ of states and operators ($\\hat{O} \\to \\hat{U}\\hat{O}\\hat{U}^\\dagger$) on Hilbert space.";
            $limits = "Vanishes identically for mutually orthogonal eigenstates; evaluates to unity (or a Dirac/Kronecker delta distribution) for normalized basis states.";
        }
        // 6. Transformation Rule or Asymptotic Limit Mapping (\to / \mapsto)
        elseif ($hasArrow) {
            $title = $hasEquality ? "Custom Expression — Transformation Mapping" : "Custom Expression — Asymptotic Limit Mapping";
            $intro = $hasEquality
                ? "Defines how a physical field, state vector, or coordinate transforms under a symmetry, gauge, or frame mapping."
                : "Expresses the directional mapping or asymptotic limiting behavior of a physical quantity as a control parameter approaches a regime boundary.";
            $summary = $hasEquality
                ? "Maps an initial variable or field configuration to its transformed counterpart."
                : "Tracks the target value or asymptotic form approached along the specified limit.";
            $interpretation = $hasEquality
                ? "Specifies the explicit transformation law relating unprimed and primed quantities; physical observables remain invariant when compensating gauge or metric transformations are applied simultaneously."
                : "Identifies the limiting value, fixed point, or effective behavior emerging when secondary scales become negligible.";
            $symmetry = "Encodes action of a continuous or discrete transformation group (or renormalization/asymptotic scaling flow) on the state space.";
            $limits = "Reduces to the identity mapping when the transformation parameter vanishes, returning the untransformed quantity.";
        }
        // 7. Integral / Flux / Functional Accumulation
        elseif ($hasIntegral) {
            $title = $hasClosedIntegral ? "Custom Expression — Closed-Contour Integral" : "Custom Expression — Integral Relation";
            $intro = $hasClosedIntegral
                ? "Evaluates the net circulation or flux of an integrand around a closed contour or across a closed boundary surface."
                : "Accumulates a local density, kernel, or differential form continuously across an integration domain.";
            $summary = $hasClosedIntegral
                ? "Integrates around a closed manifold boundary to measure enclosed topological or physical sources."
                : "Sums infinitesimal contributions over space, time, momentum, or configuration coordinates.";
            $interpretation = "Combines the integrand with the differential measure element specified in the expression; by generalized Stokes' theorem, boundary integrals connect directly to interior derivatives where smooth.";
            $symmetry = "Invariant under smooth reparameterizations of the integration variable when the Jacobian measure factor is included.";
            $limits = "Approaches zero as the integration domain shrinks to zero measure (unless integrating across a singular Dirac delta source), and converges on unbounded domains only when the integrand decays sufficiently rapidly.";
        }
        // 8. Discrete Summation or Operator Trace
        elseif ($hasTrace || $hasSum) {
            $title = $hasTrace ? "Custom Expression — Operator Trace" : "Custom Expression — Discrete Summation";
            $intro = $hasTrace
                ? "Evaluates a basis-independent operator trace summing diagonal matrix elements across a state space or internal index space."
                : "Aggregates indexed terms over a discrete set of modes, particles, coordinates, or quantum states.";
            $summary = $hasTrace
                ? "Produces a scalar invariant independent of the orthonormal basis chosen."
                : "Sums individual indexed contributions into a composite physical quantity.";
            $interpretation = $hasTrace
                ? 'Because the trace satisfies cyclic invariance $\operatorname{Tr}(AB) = \operatorname{Tr}(BA)$, the resulting scalar depends solely on the eigenvalue spectrum of the enclosed operator product.'
                : "Each indexed summand contributes additively over the specified index range; in continuum limits, discrete mode sums transition to integrals weighted by the density of states.";
            $symmetry = $hasTrace
                ? 'Strictly invariant under unitary or similarity basis transformations $M \to U M U^{-1}$ via cyclic trace symmetry.'
                : "Symmetric under relabeling of dummy summation indices across the index set.";
            $limits = $hasTrace
                ? 'For rank-one pure projectors, the trace of any power equals unity, whereas maximally mixed $d$-dimensional ensembles scale inversely with dimension $d$.'
                : 'Reduces to a single dominant term when one mode or ground state carries all spectral weight, and requires summand decay for infinite-series convergence.';
        }
        // 9. Inequality / Regime Bound (prioritized over derivatives when primary relation is an inequality, e.g. \Delta x \Delta p \ge \hbar/2 or dS/dt \ge 0)
        elseif ($hasInequality && !$hasEquality) {
            $title = "Custom Expression — Inequality Bound";
            $intro = "Establishes an inequality constraint, stability criterion, or asymptotic regime condition between physical quantities.";
            $summary = "Separates kinematically, thermodynamically, or quantum-mechanically admissible states from forbidden regimes, or defines an approximation domain.";
            $interpretation = "Requires the compared expressions to satisfy the stated ordering; equality typically marks a critical threshold, ground-state saturation, or causal boundary.";
            $symmetry = "Preserved under positive rescalings and coordinate transformations that keep both compared scalars invariant.";
            $limits = "Saturation (replacing the inequality by equality) defines the extremal boundary state separating distinct physical regimes.";
        }
        // 10. Differential Evolution / Field Equations (only mention derivatives actually present!)
        elseif ($hasAnyDeriv) {
            if ($hasCovariantDeriv) {
                $title = "Custom Expression — Covariant Differential Relation";
                $intro = "Relates spacetime derivatives of tensor, spinor, or scalar fields across a Lorentzian or Riemannian manifold.";
                $summary = "Couples four-dimensional spacetime rates of variation to mass, curvature, or source terms.";
                $interpretation = "Contracted spacetime derivative operators govern causal wave propagation, local conservation laws, or field equations of motion in relativistic convention.";
                $symmetry = "Manifestly covariant under Lorentz transformations (or general coordinate diffeomorphisms when formulated with covariant derivatives).";
                $limits = "In the static, spatially homogeneous limit where spacetime derivatives vanish, reduces to local algebraic equilibrium constraints.";
            } elseif ($hasTimeDeriv && $hasSpatialDeriv) {
                $title = "Custom Expression — Spatiotemporal Evolution Equation";
                $intro = "Couples temporal rates of change with spatial derivatives to govern wave propagation, transport, or diffusive dynamics.";
                $summary = "Links time evolution directly to spatial variation and local interaction terms.";
                $interpretation = "Temporal derivative terms track instantaneous local evolution while spatial derivative operators encode flux, dispersion, or curvature across space.";
                $symmetry = "Form-invariant under time translations and spatial coordinate symmetries respected by the coefficients.";
                $limits = 'In steady-state regimes ($\partial_t \to 0$) reduces to a purely spatial boundary-value equation; for spatially uniform states ($\nabla \to 0$) reduces to an ordinary time-evolution equation.';
            } elseif ($hasTimeDeriv) {
                $title = "Custom Expression — Time-Evolution Equation";
                $intro = "Governs the instantaneous rate of change of a physical state, coordinate, or observable with respect to time.";
                $summary = "Relates a first- or higher-order time derivative to the driving dynamical terms in the expression.";
                $interpretation = "Quantifies how rapidly the differentiated variable evolves in time as a function of the instantaneous state and coupling parameters.";
                $symmetry = "Autonomous form is invariant under shifts of the time origin when explicit time dependence is absent.";
                $limits = "At stationary or equilibrium fixed points where the time derivative vanishes, reduces to a time-independent algebraic balance.";
            } else {
                $title = "Custom Expression — Differential Relation";
                $intro = "Relates derivatives or variations of a physical quantity with respect to spatial, phase-space, or functional coordinates.";
                $summary = "Connects local rates of change across configuration or coordinate variables.";
                $interpretation = "Evaluates the sensitivity, gradient, or variational response of the differentiated quantity with respect to its independent variable.";
                $symmetry = "Transforms covariantly under smooth coordinate reparameterizations according to the chain rule.";
                $limits = "Vanishes at stationary extrema or regions where the differentiated quantity is spatially/parametrically uniform.";
            }
        }
        // 11. Scaling / Proportionality Law
        elseif ($hasPropto) {
            $title = "Custom Expression — Scaling / Proportionality Relation";
            $intro = "Expresses the functional scaling or power-law dependence between physical quantities while suppressing constant prefactors.";
            $summary = "Highlights how one observable grows or decays as a function of the controlling variables.";
            $interpretation = "Captures the dominant dimensional or asymptotic exponent governing the relation, independent of geometry- or unit-dependent numerical constants.";
            $symmetry = 'Reflects scale invariance or dimensional homogeneity (Buckingham $\Pi$ structure) across the participating variables.';
            $limits = "Holds within the scaling regime where competing sub-leading scales remain negligible; breaks down near cutoffs or saturation thresholds.";
        }
        // 12. Pure Algebraic / Constitutive / Definitional Identity (has =, \equiv, \approx, NO derivatives/integrals)
        elseif ($hasEquality) {
            $title = "Custom Expression — Algebraic Relation";
            $intro = "Establishes a direct algebraic or constitutive equality linking the participating physical quantities.";
            $summary = $hasFraction
                ? "Equates the target quantity to a ratio of coupled physical factors, scaling directly with numerator terms and inversely with denominator terms."
                : "Equates the left-hand and right-hand algebraic expressions locally at each point or state.";
            $interpretation = $hasFraction
                ? "Enforces exact dimensional and numerical balance across the equality, with numerator factors amplifying the expression and non-zero denominator factors scaling it inversely."
                : "Enforces exact dimensional and algebraic equality between the two sides without invoking differential operators, coupling the constituent symbols listed in the breakdown.";
            $symmetry = "Maintains dimensional homogeneity across both sides of the relation and respects the transformation character (scalar, vector, spinor, or tensor) of the equated quantities.";
            $limits = $hasFraction
                ? "Vanishes as multiplicative numerator factors approach zero, and becomes singular if denominator factors approach zero outside a compensated limit."
                : "Vanishes linearly or nonlinearly when any uncompensated multiplicative factor on the right-hand side approaches zero.";
        }

        return [
            'id' => 'synthesized-' . substr(md5($latex), 0, 8),
            'title' => $title,
            'equation' => $latex,
            'conceptual_definition' => $intro,
            'intuitive_summary' => $summary,
            'interpretation' => $interpretation,
            'symmetry_origin' => $symmetry,
            'limits_and_boundary' => $limits,
            'unit_system' => 'SI',
            'status' => 'synthesized-ast'
        ];
    }
}
