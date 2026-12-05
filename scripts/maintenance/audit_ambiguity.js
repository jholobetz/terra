/**
 * 🪐 Physics Lab - Formula Variable Ambiguity & Tokenizer Integrity Auditor
 *
 * Executes the live Equation Explainer tokenizer (`ExplainerTokenizer.extractAllMathTokens`
 * and `detectDomainFromLatex`) across all 256 nested formula shards (15,500+ equations):
 * 1. Hard-fails (exit 1) if 0 formulas load, if any `semantic_variables` key contains
 *    corrupted non-ASCII / control characters, or if tokenizer evaluation throws.
 * 2. Enforces strict zero-ambiguity by default (hard-failing with exit 1 if any multi-domain
 *    symbol lacks an explicit `semantic_variables` override, a `getDynamicOverrides` rule,
 *    or a domain-matched dictionary definition; pass `--advisory` to log without failing).
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const advisoryMode = process.argv.includes('--advisory');
const strictDictionary = !advisoryMode;
const rootDir = path.resolve(__dirname, '../..');

// Mock minimal browser globals for ExplainerDictionary / ExplainerTokenizer / EquationExplainer
const context = {
    window: { PHYSICS_CONSTANTS: {} },
    document: {
        readyState: 'loading',
        addEventListener: () => {},
        getElementById: () => null,
    },
    localStorage: { getItem: () => null },
    console,
    URLSearchParams,
};
context.global = context;
vm.createContext(context);

const sourceScripts = [
    'public/js/explainer_dictionary.js',
    'public/js/explainer_tokenizer.js',
    'public/js/equation_explainer.js',
];

try {
    for (const rel of sourceScripts) {
        const fullPath = path.join(rootDir, rel);
        const code = fs.readFileSync(fullPath, 'utf8');
        vm.runInContext(code, context, { filename: rel });
    }
    vm.runInContext(
        'Object.assign(EquationExplainer, ExplainerDictionary, ExplainerTokenizer); this.EquationExplainer = EquationExplainer;',
        context
    );
} catch (err) {
    console.error('Error: Failed to load EquationExplainer modules in VM context:', err);
    process.exit(1);
}

const EquationExplainer = context.EquationExplainer;
if (!EquationExplainer || typeof EquationExplainer.extractAllMathTokens !== 'function') {
    console.error('Error: EquationExplainer.extractAllMathTokens unavailable after VM initialization.');
    process.exit(1);
}

const CATEGORY_TO_DOMAIN = {
    'classical-mechanics': 'classical_mechanics',
    'thermodynamics-statistical-mechanics': 'thermodynamics',
    'electromagnetism': 'electromagnetism',
    'quantum-physics': 'quantum_mechanics',
    'standard-model': 'quantum_mechanics',
    'relativity': 'relativity',
    'astrophysics': 'astrophysics',
    'fluids-nonlinear': 'fluid_dynamics',
    'condensed-matter': 'condensed_matter',
    'mathematical-methods': 'mathematics',
    'philosophy-of-physics': 'philosophy_of_physics',
    'theoretical-physics': 'classical_mechanics',
};

function decodeHtmlEntities(str) {
    return str
        .replace(/&quot;/g, '"')
        .replace(/&#039;|&apos;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

// Recursively load all 256 nested formula shards
const formulasDir = path.join(rootDir, 'app/config/content/formulas');
const formulaRegistry = {};

try {
    if (fs.existsSync(formulasDir)) {
        for (const entry of fs.readdirSync(formulasDir).sort()) {
            const fullEntry = path.join(formulasDir, entry);
            const stat = fs.statSync(fullEntry);
            if (stat.isDirectory()) {
                for (const subFile of fs.readdirSync(fullEntry).sort()) {
                    if (subFile.startsWith('shard_') && subFile.endsWith('.json')) {
                        Object.assign(
                            formulaRegistry,
                            JSON.parse(fs.readFileSync(path.join(fullEntry, subFile), 'utf8'))
                        );
                    }
                }
            } else if (entry.startsWith('shard_') && entry.endsWith('.json')) {
                Object.assign(formulaRegistry, JSON.parse(fs.readFileSync(fullEntry, 'utf8')));
            }
        }
    }
} catch (err) {
    console.error('Error: Failed to load sharded formula database:', err);
    process.exit(1);
}

const totalFormulas = Object.keys(formulaRegistry).length;
if (totalFormulas === 0) {
    console.error('❌ Error: Loaded 0 formulas from app/config/content/formulas — aborting ambiguity audit.');
    process.exit(1);
}

console.log(`🔍 Loaded ${totalFormulas} sharded equations. Running tokenizer & ambiguity audit...`);

const hardErrors = [];
const fallbackCandidates = [];

for (const [slug, formula] of Object.entries(formulaRegistry)) {
    if (!formula || typeof formula !== 'object') continue;
    let latex = formula.equation || formula.formula_latex || '';
    if (latex.startsWith('<svg')) {
        const m = latex.match(/data-tex="([^"]+)"/i);
        latex = m ? decodeHtmlEntities(m[1]) : '';
    }
    if (!latex) continue;

    const semanticVars = formula.semantic_variables || {};
    const normalizedSemantic = {};
    for (const [key, val] of Object.entries(semanticVars)) {
        for (let i = 0; i < key.length; i++) {
            const code = key.charCodeAt(i);
            if (code < 32 || code > 127) {
                hardErrors.push(
                    `[${slug}] Corrupted non-ASCII or control char in semantic_variables key: ${JSON.stringify(key)}`
                );
                break;
            }
        }
        const cleanKey = key
            .trim()
            .replace(/^\\\(/, '')
            .replace(/\\\)$/, '')
            .replace(/^\\\[/, '')
            .replace(/\\\]$/, '')
            .replace(/^\$\$/, '')
            .replace(/\$\$$/, '')
            .replace(/^\$/, '')
            .replace(/\$$/, '')
            .trim();
        normalizedSemantic[cleanKey] = val;
    }

    let domain;
    let dynOverrides;
    let tokens;
    try {
        domain =
            CATEGORY_TO_DOMAIN[formula.category] ||
            EquationExplainer.detectDomainFromLatex(latex) ||
            'classical_mechanics';
        EquationExplainer.activeDomain = domain;
        EquationExplainer.currentLatex = latex;
        dynOverrides = EquationExplainer.getDynamicOverrides(latex) || {};
        tokens = EquationExplainer.extractAllMathTokens(latex, normalizedSemantic);
    } catch (err) {
        hardErrors.push(`[${slug}] Tokenizer runtime exception: ${err.message}`);
        continue;
    }

    const ambiguousSymbols = [];
    for (const tok of tokens) {
        if (
            tok.type === 'integration_boundary' ||
            tok.type === 'differential_operator' ||
            tok.type === 'modifier'
        ) {
            continue;
        }
        const symbol = tok.symbol;
        if (!symbol || normalizedSemantic[symbol] || dynOverrides[symbol]) continue;

        const dictEntry = (EquationExplainer.physicsDictionary || {})[symbol];
        if (dictEntry && Array.isArray(dictEntry.alternatives) && dictEntry.alternatives.length > 0) {
            const hasMatchingDomain =
                dictEntry.domain === domain ||
                dictEntry.alternatives.some(alt => alt.domain === domain);
            if (!hasMatchingDomain) {
                ambiguousSymbols.push({
                    symbol,
                    defaultName: dictEntry.name,
                    alternatives: dictEntry.alternatives.map(alt => `${alt.name} (${alt.domain})`),
                });
            }
        }
    }

    if (ambiguousSymbols.length > 0) {
        fallbackCandidates.push({
            slug,
            title: formula.title || slug,
            category: formula.category || 'unclassified',
            resolvedDomain: domain,
            latex,
            ambiguousSymbols,
        });
    }
}

// Export fallback candidates report idempotently
const dataDir = path.join(rootDir, 'lib/data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}
const reportPath = path.join(dataDir, 'ambiguous_fallback_candidates.json');
const payload = {
    total_audited: totalFormulas,
    hard_errors_count: hardErrors.length,
    fallback_candidates_count: fallbackCandidates.length,
    sample_candidates: fallbackCandidates.slice(0, 50),
};
let shouldWrite = true;
if (fs.existsSync(reportPath)) {
    try {
        const existing = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
        if (JSON.stringify(existing) === JSON.stringify(payload)) {
            shouldWrite = false;
        }
    } catch (_) {}
}
if (shouldWrite) {
    fs.writeFileSync(reportPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

if (hardErrors.length > 0) {
    console.log(`\n❌ TOKENIZER / SEMANTIC KEY ERRORS (${hardErrors.length}):`);
    for (const err of hardErrors.slice(0, 15)) {
        console.log(`  - ${err}`);
    }
    process.exit(1);
}

if (strictDictionary && fallbackCandidates.length > 0) {
    console.log(
        `\n❌ STRICT ZERO-AMBIGUITY VIOLATION: ${fallbackCandidates.length} formulas rely on unmatched default domain fallback (see lib/data/ambiguous_fallback_candidates.json).`
    );
    process.exit(1);
}

console.log(
    `✅ SHIELD SECURE: Audited ${totalFormulas} sharded formulas (0 corrupted keys, 0 tokenizer crashes, ${fallbackCandidates.length} ambiguous fallbacks).`
);
process.exit(0);
