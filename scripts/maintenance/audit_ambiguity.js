/**
 * 🪐 Physics Lab - Formula Variable & Modifier Zero-Ambiguity Integrity Auditor
 *
 * Executes the live Equation Explainer tokenizer & breakdown pipeline
 * (`ExplainerTokenizer.extractAllMathTokens`, `detectDomainFromLatex`, `resolveContextualModifier`,
 * and `EquationExplainer.renderElementsBreakdown`) across all 256 nested formula shards (15,600+ equations):
 * 1. Hard-fails (exit 1) if 0 formulas load, if any `semantic_variables` key contains
 *    corrupted non-ASCII / control characters, or if tokenizer evaluation throws.
 * 2. Enforces strict Base Variable zero-ambiguity (hard-failing if any multi-domain symbol
 *    lacks an explicit `semantic_variables` override, a `getDynamicOverrides` rule, or a
 *    domain-matched dictionary definition).
 * 3. Enforces strict Modifier zero-ambiguity across all rendered modifier rows:
 *    - Zero raw `"X Modifier"` fallbacks (`raw_modifier_fallback`)
 *    - Zero `"X Subscript Qualifier"` tautologies (`tautological_subscript_qualifier`)
 *    - Zero hedged `"A / B"` slash labels (`slash_hedged_modifier_label`)
 *    - Zero subscript-only `_T` misclassified as superscript operations (`subscript_misclassified_as_superscript_op`)
 *    - Zero false Boltzmann `B` labels outside `k_B` / Boltzmann contexts (`false_boltzmann_subscript`)
 *    - Zero non-particle `0` / `+` / `-` charge labels (`non_particle_charge_label`)
 *    - Zero `physicsDictionary` modifier leaks onto Base Variables (`dictionary_modifier_leak`)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

function auditModifierRow(latex, sym, info, tok) {
    const violations = [];
    if (!info || info.type !== 'modifier') return violations;
    const name = info.name || '';
    const positions = tok && Array.isArray(tok.positions) ? tok.positions : [];
    const isSubOnly = positions.length === 1 && positions[0] === 'sub';

    if (info.source === 'fallback') {
        violations.push({ rule: 'raw_modifier_fallback', sym, name });
    }
    if (/Subscript Qualifier$/i.test(name)) {
        violations.push({ rule: 'tautological_subscript_qualifier', sym, name });
    }
    if (name.includes('/')) {
        violations.push({ rule: 'slash_hedged_modifier_label', sym, name });
    }
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName === sym || trimmedName === `\\(${sym}\\)`) {
        violations.push({ rule: 'raw_symbol_echo_modifier', sym, name });
    } else if (trimmedName.split(/\s+/).length === 1) {
        violations.push({ rule: 'single_word_vague_modifier_label', sym, name });
    }
    if (isSubOnly && /Matrix Transpose|Hermitian Adjoint|Complex Conjugate|Primed Reference Frame/i.test(name)) {
        violations.push({ rule: 'subscript_misclassified_as_superscript_op', sym, name });
    }
    if (
        sym === 'B' &&
        /Boltzmann/i.test(name) &&
        !/(?<![a-zA-Z\\])k_(?:B(?![a-z])|\{B\}|\{\\(?:text|mathrm)\{B\}\})/.test(latex) &&
        !/Boltzmann/i.test(latex)
    ) {
        violations.push({ rule: 'false_boltzmann_subscript', sym, name });
    }
    if (['0', '+', '-'].includes(sym) && /Electric Charge|Neutral Charge|Electrically Neutral State/i.test(name)) {
        if (
            !/\\pi|K\^|K_|Z\^0|W\^|\\mu\^|\\tau\^|e\^|H\^|\[\s*(?:K|Na|Cl|Ca)|\\text\{He\}|\\mathrm\{He\}|p\s*\\to|B_s|n\^0|D\^0|B\^0/.test(
                latex
            )
        ) {
            violations.push({ rule: 'non_particle_charge_label', sym, name });
        }
    }
    if (!tok && sym !== '\\odot' && info.source !== 'database') {
        violations.push({ rule: 'dictionary_modifier_leak', sym, name, source: info.source });
    }
    return violations;
}

function auditOperatorRow(latex, sym, info) {
    const violations = [];
    if (!info || info.type !== 'operator') return violations;
    const name = String(info.name || '').trim();
    const plainForSlash = name
        .replace(/\\\([\s\S]*?\\\)/g, 'X')
        .replace(/\$[^$]*\$/g, 'X')
        .replace(/\([^()]*\)/g, '')
        .trim();
    const plainForWords = name.replace(/\\\([\s\S]*?\\\)/g, 'X').replace(/\$[^$]*\$/g, 'X').trim();
    const hasWordSlash = /[A-Za-z\s]\/[A-Za-z\s]/.test(plainForSlash) && !/[0-9]\/[0-9]/.test(plainForSlash);

    if (info.source === 'fallback' || name === 'Differential / Fractional Operator') {
        violations.push({ rule: 'raw_operator_fallback', sym, name });
    }
    if (hasWordSlash) {
        violations.push({ rule: 'slash_hedged_operator_label', sym, name });
    }
    if (!name || name === sym || name === `\\(${sym}\\)`) {
        violations.push({ rule: 'raw_symbol_echo_operator', sym, name });
    } else if (plainForWords.split(/\s+/).filter(Boolean).length <= 1) {
        violations.push({ rule: 'single_word_vague_operator_label', sym, name });
    }
    return violations;
}

if (require.main !== module) {
    module.exports = { auditModifierRow, auditOperatorRow };
} else {
    const advisoryMode = process.argv.includes('--advisory');
    const strictDictionary = !advisoryMode;
    const rootDir = path.resolve(__dirname, '../..');

    function makeEl(tag = 'div') {
        const attrs = {};
        const children = [];
        let _innerHTML = '';
        const el = {
            tagName: tag.toUpperCase(),
            className: '',
            style: {},
            children,
            parentNode: null,
            get innerHTML() {
                return children.length > 0 ? children.map(c => c.outerHTML).join('') : _innerHTML;
            },
            set innerHTML(v) {
                _innerHTML = String(v ?? '');
                children.length = 0;
            },
            get outerHTML() {
                const cls = el.className ? ` class="${el.className}"` : '';
                const d = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
                return `<${tag}${cls}${d}>${el.innerHTML}</${tag}>`;
            },
            setAttribute(k, v) {
                attrs[k] = String(v);
            },
            getAttribute(k) {
                return attrs[k] ?? null;
            },
            appendChild(c) {
                c.parentNode = el;
                children.push(c);
                return c;
            },
            querySelector() {
                return null;
            },
            querySelectorAll() {
                return [];
            },
            addEventListener() {},
        };
        return el;
    }

    // Mock minimal browser globals for ExplainerDictionary / ExplainerTokenizer / EquationExplainer
    const context = {
        window: { PHYSICS_CONSTANTS: {} },
        document: {
            readyState: 'loading',
            referrer: '',
            addEventListener: () => {},
            createElement: makeEl,
            getElementById: () => null,
            querySelector: () => null,
            querySelectorAll: () => [],
        },
        localStorage: { length: 0, key: () => null, getItem: () => null, setItem: () => {}, removeItem: () => {} },
        console,
        URLSearchParams,
        URL,
        setTimeout: () => {},
        clearTimeout: () => {},
    };
    context.window.document = context.document;
    context.window.localStorage = context.localStorage;
    context.global = context;
    vm.createContext(context);

    const sourceScripts = [
        'public/js/math_prose_formatter.js',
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
    if (
        !EquationExplainer ||
        typeof EquationExplainer.extractAllMathTokens !== 'function' ||
        typeof EquationExplainer.renderElementsBreakdown !== 'function'
    ) {
        console.error('Error: EquationExplainer pipeline unavailable after VM initialization.');
        process.exit(1);
    }

    EquationExplainer.symbolsList = makeEl('div');
    EquationExplainer.operatorsList = makeEl('div');
    EquationExplainer.modifiersList = makeEl('div');
    EquationExplainer.triggerTypeset = () => {};
    EquationExplainer.userCustomizations = {};
    const origRenderVariableRow = EquationExplainer.renderVariableRow.bind(EquationExplainer);

    // Enforce zero slash-hedged names anywhere in ExplainerDictionary
    const dictToAudit = context.ExplainerDictionary || EquationExplainer;
    const dictionarySlashLeaks = [];
    for (const [k, v] of Object.entries(dictToAudit.variableDictionary || {})) {
        if (v && v.name && v.name.includes('/')) dictionarySlashLeaks.push(`variableDictionary[${k}]: ${v.name}`);
        for (const [ck, cv] of Object.entries((v && v.contexts) || {})) {
            if (cv && cv.name && cv.name.includes('/')) dictionarySlashLeaks.push(`variableDictionary[${k}].contexts[${ck}]: ${cv.name}`);
        }
    }
    for (const [k, v] of Object.entries(dictToAudit.modifierGlossary || {})) {
        if (v && v.name && v.name.includes('/')) dictionarySlashLeaks.push(`modifierGlossary[${k}]: ${v.name}`);
    }
    for (const [k, v] of Object.entries(dictToAudit.physicsDictionary || {})) {
        if (v && v.name && v.name.includes('/')) dictionarySlashLeaks.push(`physicsDictionary[${k}]: ${v.name}`);
        for (const alt of (v && v.alternatives) || []) {
            if (alt && alt.name && alt.name.includes('/')) {
                dictionarySlashLeaks.push(`physicsDictionary[${k}].alternatives[${alt.domain}]: ${alt.name}`);
            }
        }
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
    const UMBRELLA_CATEGORIES = new Set(['theoretical-physics', 'philosophy-of-physics', 'mathematical-methods']);

    const decodeHtmlEntities = str =>
        str
            .replace(/&quot;/g, '"')
            .replace(/&#039;|&apos;/g, "'")
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&');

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

    console.log(`🔍 Loaded ${totalFormulas} sharded equations. Running Base Variable & Modifier zero-ambiguity audit...`);

    const hardErrors = [...dictionarySlashLeaks.map(s => `Slash-hedged dictionary name: ${s}`)];
    const fallbackCandidates = [];
    const modifierViolations = [];
    const operatorViolations = [];
    let totalModifierRowsAudited = 0;
    let totalOperatorRowsAudited = 0;
    let modifierButtonLeaks = 0;
    let operatorButtonLeaks = 0;
    let duplicateOverrideButtons = 0;
    const PURE_OPERATOR_GUARD_SYMS = new Set([
        '\\Box', '\\square', '\\nabla^2', 'D_\\mu', 'D^\\mu', '\\partial_\\mu', '\\partial^\\mu',
        '\\nabla^\\mu', '\\partial', '\\int', '\\oint', '\\iint', '\\iiint',
        '\\sum', '\\prod', '\\lim', '\\Tr', '\\det', '\\ln', '\\log', '\\exp'
    ]);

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
        const formulaModIssues = [];
        const formulaOpIssues = [];
        const modTokMap = {};
        let hasModifierCandidate = false;

        for (const tok of tokens) {
            if (tok.type === 'modifier') {
                modTokMap[tok.symbol] = tok;
                hasModifierCandidate = true;
                continue;
            }
            if (tok.symbol === '\\odot') {
                hasModifierCandidate = true;
            }
            if (tok.type === 'integration_boundary' || tok.type === 'differential_operator') {
                continue;
            }
            const symbol = tok.symbol;
            const dictEntry = (EquationExplainer.physicsDictionary || {})[symbol];
            if (symbol !== '\\odot' && dictEntry) {
                if (
                    dictEntry.type === 'modifier' ||
                    (Array.isArray(dictEntry.alternatives) && dictEntry.alternatives.some(a => a.type === 'modifier'))
                ) {
                    formulaModIssues.push({ rule: 'dictionary_modifier_leak', sym: symbol, name: dictEntry.name });
                }
            }
            if (!symbol || normalizedSemantic[symbol] || dynOverrides[symbol]) continue;

            if (dictEntry && Array.isArray(dictEntry.alternatives) && dictEntry.alternatives.length > 0) {
                const hasMatchingDomain =
                    dictEntry.domain === domain || dictEntry.alternatives.some(alt => alt.domain === domain);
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

        try {
            EquationExplainer.symbolsList = makeEl('div');
            EquationExplainer.operatorsList = makeEl('div');
            EquationExplainer.modifiersList = makeEl('div');
            EquationExplainer.activeDomain = '';
            EquationExplainer.formulaDomain = domain;
            EquationExplainer.isUmbrellaCategory = UMBRELLA_CATEGORIES.has(formula.category || '');
            EquationExplainer.proseVariableHints = {};
            EquationExplainer.renderVariableRow = (sym, info) => {
                if (info && info.type === 'modifier') {
                    totalModifierRowsAudited++;
                    const rowIssues = auditModifierRow(latex, sym, info, modTokMap[sym]);
                    if (rowIssues.length > 0) {
                        formulaModIssues.push(...rowIssues);
                    }
                } else if (info && info.type === 'operator') {
                    totalOperatorRowsAudited++;
                    const opIssues = auditOperatorRow(latex, sym, info);
                    if (opIssues.length > 0) {
                        formulaOpIssues.push(...opIssues);
                    }
                }
                return origRenderVariableRow(sym, info);
            };
            EquationExplainer.renderElementsBreakdown(latex, normalizedSemantic);
            EquationExplainer.renderVariableRow = origRenderVariableRow;

            for (const rowEl of EquationExplainer.modifiersList.children) {
                if (rowEl.innerHTML.includes('alt-disambig-btn')) {
                    modifierButtonLeaks++;
                    formulaModIssues.push({
                        rule: 'modifier_override_button_leak',
                        sym: rowEl.getAttribute('data-symbol'),
                    });
                }
                const unitSpan = rowEl.innerHTML.match(/<span class="var-unit-lbl"[^>]*style="([^"]*)"/);
                if (unitSpan && !unitSpan[1].includes('display: none')) {
                    formulaModIssues.push({
                        rule: 'modifier_unit_pill_leak',
                        sym: rowEl.getAttribute('data-symbol'),
                    });
                }
            }
            for (const rowEl of EquationExplainer.operatorsList.children) {
                if (rowEl.innerHTML.includes('alt-disambig-btn')) {
                    operatorButtonLeaks++;
                    formulaModIssues.push({
                        rule: 'operator_override_button_leak',
                        sym: rowEl.getAttribute('data-symbol'),
                    });
                }
                const opUnitMatch = rowEl.innerHTML.match(/<span class="var-unit-lbl"[^>]*style="([^"]*)"[^>]*>([\s\S]*?)<\/span>/);
                if (
                    opUnitMatch &&
                    !opUnitMatch[1].includes('display: none') &&
                    /^(?:logic|geometry|measure|varies|operator|modifier|dimensionless|context[\s\-]dependent)$/i.test(opUnitMatch[2].trim())
                ) {
                    formulaOpIssues.push({
                        rule: 'operator_meta_unit_pill_leak',
                        sym: rowEl.getAttribute('data-symbol'),
                        unit: opUnitMatch[2].trim(),
                    });
                }
            }
            for (const rowEl of EquationExplainer.symbolsList.children) {
                const bSym = rowEl.getAttribute('data-symbol');
                const bName = ((rowEl.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim();
                if (bName === bSym || bName === `\\(${bSym}\\)`) {
                    formulaOpIssues.push({
                        rule: 'raw_symbol_echo_base_variable',
                        sym: bSym,
                        name: bName,
                    });
                }
                if (PURE_OPERATOR_GUARD_SYMS.has(bSym) || (bSym === '\\nabla' && !/Temperature Gradient|Adiabatic Gradient/i.test(bName))) {
                    formulaOpIssues.push({
                        rule: 'pure_operator_leaked_to_base',
                        sym: bSym,
                        name: bName,
                    });
                }
                if (rowEl.innerHTML.includes('alt-disambig-btn') || rowEl.innerHTML.includes('disambiguation-box')) {
                    duplicateOverrideButtons++;
                    formulaModIssues.push({
                        rule: 'inline_override_pill_leak',
                        sym: bSym,
                    });
                }
            }

            // Also audit 0ms Instant (unmatched / zero semantic_variables) mode across ALL 3 sections so live-edited URLs never regress!
            EquationExplainer.symbolsList = makeEl('div');
            EquationExplainer.operatorsList = makeEl('div');
            EquationExplainer.modifiersList = makeEl('div');
            EquationExplainer.activeDomain = '';
            EquationExplainer.formulaDomain = '';
            EquationExplainer.isUmbrellaCategory = false;
            EquationExplainer.proseVariableHints = {};
            EquationExplainer.currentLatex = latex;
            const instTokens = EquationExplainer.extractAllMathTokens(latex, {});
            const instModMap = {};
            for (const it of instTokens) {
                if (it.type === 'modifier') instModMap[it.symbol] = it;
            }
            EquationExplainer.renderVariableRow = (sym, info) => {
                if (info && info.type === 'modifier') {
                    const instIssues = auditModifierRow(latex, sym, info, instModMap[sym]);
                    for (const iss of instIssues) {
                        formulaModIssues.push({ ...iss, mode: 'instant' });
                    }
                } else if (info && info.type === 'operator') {
                    const instOpIssues = auditOperatorRow(latex, sym, info);
                    for (const iss of instOpIssues) {
                        formulaOpIssues.push({ ...iss, mode: 'instant' });
                    }
                }
                return origRenderVariableRow(sym, info);
            };
            EquationExplainer.renderElementsBreakdown(latex, {});
            EquationExplainer.renderVariableRow = origRenderVariableRow;
            for (const instOpEl of EquationExplainer.operatorsList.children) {
                const iu = instOpEl.innerHTML.match(/<span class="var-unit-lbl"[^>]*style="([^"]*)"[^>]*>([\s\S]*?)<\/span>/);
                if (
                    iu &&
                    !iu[1].includes('display: none') &&
                    /^(?:logic|geometry|measure|varies|operator|modifier|dimensionless|context[\s\-]dependent)$/i.test(iu[2].trim())
                ) {
                    formulaOpIssues.push({
                        rule: 'operator_meta_unit_pill_leak',
                        sym: instOpEl.getAttribute('data-symbol'),
                        unit: iu[2].trim(),
                        mode: 'instant',
                    });
                }
            }
            for (const instBaseEl of EquationExplainer.symbolsList.children) {
                const ibSym = instBaseEl.getAttribute('data-symbol');
                const ibName = ((instBaseEl.innerHTML.match(/class="var-name-lbl"[^>]*>([\s\S]*?)<\/span>/) || [])[1] || '').trim();
                const ibPlain = ibName.replace(/\\\([\s\S]*?\\\)/g, 'X').replace(/\$[^$]*\$/g, 'X').replace(/\([^()]*\)/g, '').trim();
                if (ibName === ibSym || ibName === `\\(${ibSym}\\)`) {
                    formulaOpIssues.push({ rule: 'raw_symbol_echo_base_variable', sym: ibSym, name: ibName, mode: 'instant' });
                }
                if (/[A-Za-z\s]\/[A-Za-z\s]/.test(ibPlain) && !/[0-9]\/[0-9]/.test(ibPlain)) {
                    formulaOpIssues.push({ rule: 'slash_hedged_base_variable_label', sym: ibSym, name: ibName, mode: 'instant' });
                }
                if (instBaseEl.innerHTML.includes('alt-disambig-btn') || instBaseEl.innerHTML.includes('disambiguation-box')) {
                    formulaModIssues.push({ rule: 'inline_override_pill_leak', sym: ibSym, mode: 'instant' });
                }
                if (PURE_OPERATOR_GUARD_SYMS.has(ibSym) || ibSym === '\\nabla') {
                    formulaOpIssues.push({ rule: 'pure_operator_leaked_to_base', sym: ibSym, name: ibName, mode: 'instant' });
                }
            }
        } catch (err) {
            EquationExplainer.renderVariableRow = origRenderVariableRow;
            hardErrors.push(`[${slug}] renderElementsBreakdown exception: ${err.message}`);
        }

        if (formulaModIssues.length > 0) {
            modifierViolations.push({
                slug,
                category: formula.category || 'unclassified',
                latex,
                violations: formulaModIssues,
            });
        }
        if (formulaOpIssues.length > 0) {
            operatorViolations.push({
                slug,
                category: formula.category || 'unclassified',
                latex,
                violations: formulaOpIssues,
            });
        }
    }

    // Export audit report idempotently
    const dataDir = path.join(rootDir, 'lib/data');
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
    const reportPath = path.join(dataDir, 'ambiguous_fallback_candidates.json');
    const payload = {
        total_audited: totalFormulas,
        total_operator_rows_audited: totalOperatorRowsAudited,
        total_modifier_rows_audited: totalModifierRowsAudited,
        hard_errors_count: hardErrors.length,
        fallback_candidates_count: fallbackCandidates.length,
        modifier_violations_count: modifierViolations.length,
        operator_violations_count: operatorViolations.length,
        modifier_button_leaks_count: modifierButtonLeaks,
        operator_button_leaks_count: operatorButtonLeaks,
        duplicate_override_buttons_count: duplicateOverrideButtons,
        sample_candidates: fallbackCandidates.slice(0, 50),
        sample_modifier_violations: modifierViolations.slice(0, 50),
        sample_operator_violations: operatorViolations.slice(0, 50),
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
            `\n❌ STRICT ZERO-AMBIGUITY VIOLATION: ${fallbackCandidates.length} formulas rely on unmatched Base Variable domain fallback (see lib/data/ambiguous_fallback_candidates.json).`
        );
        process.exit(1);
    }

    if (strictDictionary && modifierViolations.length > 0) {
        console.log(
            `\n❌ STRICT MODIFIER ZERO-AMBIGUITY VIOLATION: ${modifierViolations.length} formulas contain ambiguous, fallback, or misclassified modifiers (see lib/data/ambiguous_fallback_candidates.json).`
        );
        for (const mv of modifierViolations.slice(0, 10)) {
            console.log(`  - [${mv.slug}] ${JSON.stringify(mv.violations)} in: ${mv.latex.slice(0, 80)}`);
        }
        process.exit(1);
    }

    if (strictDictionary && operatorViolations.length > 0) {
        console.log(
            `\n❌ STRICT OPERATOR / 3-SECTION ZERO-AMBIGUITY VIOLATION: ${operatorViolations.length} formulas contain ambiguous, fallback, echo, or misrouted operators (see lib/data/ambiguous_fallback_candidates.json).`
        );
        for (const ov of operatorViolations.slice(0, 10)) {
            console.log(`  - [${ov.slug}] ${JSON.stringify(ov.violations)} in: ${ov.latex.slice(0, 80)}`);
        }
        process.exit(1);
    }

    console.log(
        `✅ SHIELD SECURE: Audited ${totalFormulas} sharded formulas, ${totalOperatorRowsAudited} operator rows & ${totalModifierRowsAudited} modifier rows (0 corrupted keys, 0 crashes, ${fallbackCandidates.length} ambiguous base variables, ${modifierViolations.length} modifier violations, ${operatorViolations.length} operator violations).`
    );
    process.exit(0);
}
