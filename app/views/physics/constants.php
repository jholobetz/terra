<article class="constants-ledger-page" style="--accent-color: var(--accent-default, #64ffda);">
    <header class="cl-header">
        <div class="cl-header-left">
            <h1>Fundamental Physical Constants</h1>
            <p class="cl-tagline">NIST CODATA 2022 recommended values governing physical law, from quantum action to relativistic spacetime.</p>
        </div>
        <div class="cl-header-actions">
            <a href="/physics/symbols" class="cl-action-btn">Symbols Lexicon</a>
            <a href="/physics/lab-tools" class="cl-action-btn cl-action-primary">Lab Tools</a>
        </div>
    </header>

    <div class="cl-toolbar">
        <div class="cl-search-wrap">
            <svg class="cl-search-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input type="text" id="constants-filter" class="cl-search-input" placeholder="Filter by quantity, symbol, unit, or description..." autocomplete="off" />
            <button type="button" id="constants-filter-clear" class="cl-search-clear" aria-label="Clear filter" style="display: none;">&times;</button>
        </div>
        <span id="constants-count-label" class="cl-count-label">
            Showing <?= count($constants) ?> of <?= count($constants) ?> constants
        </span>
    </div>

    <div class="cl-table-wrap">
        <table class="constants-ledger">
            <thead>
                <tr>
                    <th scope="col" class="col-symbol">Symbol</th>
                    <th scope="col" class="col-name">Quantity</th>
                    <th scope="col" class="col-value">CODATA 2022 Value &amp; Unit</th>
                    <th scope="col" class="col-desc">Physical Significance</th>
                    <th scope="col" class="col-copy">Copy</th>
                </tr>
            </thead>
            <tbody id="constants-tbody">
                <?php foreach ($constants as $slug => $c):
                    $valStr = (string) ($c['value'] ?? '');
                    $unitStr = (string) ($c['unit'] ?? '');
                    $copyPayload = trim($valStr . ($unitStr !== '' ? ' ' . $unitStr : ''));
                    $searchHaystack = strtolower(trim(
                        ($c['name'] ?? '') . ' ' . ($c['symbol'] ?? '') . ' ' . $valStr . ' ' . $unitStr . ' ' . ($c['description'] ?? '') . ' ' . $slug
                    ));
                ?>
                    <tr class="cl-row" id="<?= htmlspecialchars($slug) ?>" data-search="<?= htmlspecialchars($searchHaystack) ?>">
                        <td class="col-symbol" data-label="Symbol">
                            <span class="cl-symbol-math">\( <?= $c['symbol'] ?> \)</span>
                        </td>
                        <td class="col-name" data-label="Quantity">
                            <span class="cl-qty-name"><?= htmlspecialchars($c['name']) ?></span>
                        </td>
                        <td class="col-value" data-label="Value &amp; Unit">
                            <span class="cl-val-num"><?= htmlspecialchars($valStr !== '' ? $valStr : 'Pending calibration') ?></span>
                            <?php if ($unitStr !== ''): ?>
                                <span class="cl-val-unit"><?= htmlspecialchars($unitStr) ?></span>
                            <?php endif; ?>
                        </td>
                        <td class="col-desc" data-label="Significance">
                            <?= htmlspecialchars($c['description'] ?? '') ?>
                        </td>
                        <td class="col-copy" data-label="Copy">
                            <?php if ($copyPayload !== ''): ?>
                                <button type="button" class="cl-copy-btn" data-copy="<?= htmlspecialchars($copyPayload) ?>" title="Copy value and unit">Copy</button>
                            <?php endif; ?>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
        <div id="constants-empty" class="cl-empty-state" style="display: none;">
            No constants match your filter.
        </div>
    </div>
</article>

<style>
.constants-ledger-page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 8px 0 48px;
    font-family: 'Space Grotesk', sans-serif;
}

.cl-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 14px;
    padding-bottom: 14px;
    margin-bottom: 18px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.cl-header-left h1 {
    margin: 0 0 4px 0;
    font-size: 1.7rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #ffffff;
}

.cl-tagline {
    margin: 0;
    font-size: 0.88rem;
    color: var(--text-muted, #94a3b8);
    max-width: 680px;
    line-height: 1.4;
}

.cl-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

.cl-action-btn {
    display: inline-flex;
    align-items: center;
    padding: 7px 12px;
    background: rgba(15, 23, 42, 0.75);
    border: 1px solid rgba(255, 255, 255, 0.14);
    color: #cbd5e1;
    border-radius: 8px;
    text-decoration: none;
    font-size: 0.78rem;
    font-weight: 600;
    transition: all 0.15s ease;
}

.cl-action-btn:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #ffffff;
}

.cl-action-primary {
    background: rgba(100, 255, 218, 0.12);
    border-color: rgba(100, 255, 218, 0.4);
    color: #64ffda;
    font-weight: 700;
}

.cl-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 14px;
}

.cl-search-wrap {
    position: relative;
    flex: 1;
    min-width: 240px;
    max-width: 440px;
}

.cl-search-icon {
    position: absolute;
    left: 12px;
    top: 50%;
    transform: translateY(-50%);
    width: 15px;
    height: 15px;
    fill: #64748b;
    pointer-events: none;
}

.cl-search-input {
    width: 100%;
    box-sizing: border-box;
    padding: 8px 32px 8px 34px;
    background: rgba(15, 23, 42, 0.65);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 8px;
    color: #f8fafc;
    font-family: inherit;
    font-size: 0.84rem;
    outline: none;
    transition: border-color 0.15s ease;
}

.cl-search-input:focus {
    border-color: rgba(100, 255, 218, 0.5);
}

.cl-search-clear {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: #94a3b8;
    font-size: 1.1rem;
    cursor: pointer;
    padding: 2px 6px;
}

.cl-search-clear:hover {
    color: #ffffff;
}

.cl-count-label {
    font-size: 0.78rem;
    color: #94a3b8;
    font-variant-numeric: tabular-nums;
}

.cl-table-wrap {
    width: 100%;
    overflow-x: auto;
}

.constants-ledger {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
}

.constants-ledger thead th {
    padding: 10px 12px;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: #94a3b8;
    border-bottom: 1px solid rgba(255, 255, 255, 0.14);
    white-space: nowrap;
}

.constants-ledger tbody tr.cl-row {
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    transition: background 0.15s ease;
}

.constants-ledger tbody tr.cl-row:hover {
    background: rgba(100, 255, 218, 0.035);
}

.constants-ledger tbody tr.cl-row:target {
    background: rgba(100, 255, 218, 0.08);
    box-shadow: inset 3px 0 0 #64ffda;
}

.constants-ledger td {
    padding: 13px 12px;
    vertical-align: middle;
}

.constants-ledger .col-symbol {
    width: 78px;
    text-align: center;
}

.cl-symbol-math {
    color: #64ffda;
    font-size: 1.08rem;
    font-weight: 600;
    white-space: nowrap;
}

.constants-ledger .col-name {
    width: 220px;
}

.cl-qty-name {
    color: #f8fafc;
    font-size: 0.9rem;
    font-weight: 600;
}

.constants-ledger .col-value {
    width: 265px;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.cl-val-num {
    color: #ffd700;
    font-size: 0.86rem;
    font-weight: 600;
}

.cl-val-unit {
    display: inline-block;
    margin-left: 6px;
    color: #94a3b8;
    font-size: 0.78rem;
}

.constants-ledger .col-desc {
    color: #cbd5e1;
    font-size: 0.84rem;
    line-height: 1.48;
}

.constants-ledger .col-copy {
    width: 68px;
    text-align: right;
}

.cl-copy-btn {
    padding: 4px 9px;
    background: transparent;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 6px;
    color: #94a3b8;
    font-family: inherit;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
}

.cl-copy-btn:hover {
    border-color: rgba(100, 255, 218, 0.45);
    color: #ffffff;
    background: rgba(100, 255, 218, 0.08);
}

.cl-copy-btn.is-copied {
    border-color: #34d399;
    color: #34d399;
    background: rgba(16, 185, 129, 0.12);
}

.cl-empty-state {
    padding: 32px 12px;
    text-align: center;
    color: #94a3b8;
    font-size: 0.88rem;
}

@media (max-width: 820px) {
    .constants-ledger thead {
        display: none;
    }
    .constants-ledger,
    .constants-ledger tbody,
    .constants-ledger tr,
    .constants-ledger td {
        display: block;
        width: 100%;
        box-sizing: border-box;
    }
    .constants-ledger tbody tr.cl-row {
        padding: 12px 4px;
    }
    .constants-ledger td {
        padding: 3px 4px;
        text-align: left !important;
        white-space: normal;
    }
    .constants-ledger .col-symbol,
    .constants-ledger .col-name,
    .constants-ledger .col-value,
    .constants-ledger .col-copy {
        width: auto;
    }
}
</style>

<script nonce="<?= $nonce ?>">
document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('constants-filter');
    const clearBtn = document.getElementById('constants-filter-clear');
    const countLabel = document.getElementById('constants-count-label');
    const emptyEl = document.getElementById('constants-empty');
    const rows = Array.from(document.querySelectorAll('#constants-tbody .cl-row'));
    const total = rows.length;

    function applyFilter() {
        const q = (input ? input.value : '').toLowerCase().trim();
        if (clearBtn) clearBtn.style.display = q ? 'block' : 'none';
        let visible = 0;
        rows.forEach(row => {
            const hay = row.getAttribute('data-search') || '';
            const match = !q || hay.includes(q);
            row.style.display = match ? '' : 'none';
            if (match) visible++;
        });
        if (countLabel) {
            countLabel.textContent = `Showing ${visible} of ${total} constants`;
        }
        if (emptyEl) {
            emptyEl.style.display = visible === 0 ? 'block' : 'none';
        }
    }

    if (input) input.addEventListener('input', applyFilter);
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            input.value = '';
            applyFilter();
            input.focus();
        });
    }

    document.querySelectorAll('.cl-copy-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const val = btn.getAttribute('data-copy') || '';
            if (!val) return;
            try {
                await navigator.clipboard.writeText(val);
                btn.textContent = '✓';
                btn.classList.add('is-copied');
                setTimeout(() => {
                    btn.textContent = 'Copy';
                    btn.classList.remove('is-copied');
                }, 1200);
            } catch (e) {}
        });
    });
});
</script>
