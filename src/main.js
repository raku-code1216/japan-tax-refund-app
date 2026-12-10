import {
  AIRPORTS,
  FAQS,
  GUIDE_PHASES,
  PLATFORMS,
  STORE_PRESETS,
} from './data/domain.js';
import {
  analyzeTripAlerts,
  calculateRefund,
  STATUS_ORDER,
  getReceiptNextStep,
  getReceiptStepDetail,
  resolveCashKiosk,
  stepReceiptStatus,
  summarizeTrip,
} from './calculator.js';
import { pick, t } from './i18n.js';
import { isSafeHttpUrl, parseReceiptText } from './receiptParser.js';
import {
  compressReceiptImage,
  detectQrFromCanvas,
  recognizeReceiptOcr,
} from './scanner.js';
import {
  createDefaultState,
  createDemoState,
  loadState,
  saveState,
  validateImportedPayload,
} from './store.js';

let state = loadState();
let ui = {
  receiptFormOpen: false,
  editingReceiptId: null,
  filterPlatform: 'all',
  filterStatus: 'all',
  customsLight: 'green',
  calcAmount: 55000,
  calcTaxRate: 0.1,
  calcPlatform: 'jtaxrefund',
  calcFeePct: 0,
  storeSearch: '',
  faqSearch: '',
  faqCategory: 'all',
  formDraft: null,
  scanStatus: null,
  lightboxPhoto: null,
  activeGuidePhase: 0,
  guideShowAll: false,
};

function escapeHtml(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fmtJpy(n) {
  return `¥${Math.round(Number(n) || 0).toLocaleString()}`;
}

function fmtHome(jpy) {
  const rate = Number(state.fxRate) || 0.051;
  const val = Math.round((Number(jpy) || 0) * rate);
  return (state.lang === 'zh' ? '約 HK$' : '≈ HK$') + val.toLocaleString();
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

function persistAndRender() {
  const res = saveState(state);
  if (!res.ok && res.quotaExceeded) {
    // Strip photo from the most recent receipt if storage is full so text data persists
    const withPhoto = state.receipts.find((r) => r.photoDataUrl);
    if (withPhoto) {
      withPhoto.photoDataUrl = '';
      saveState(state);
    }
    showToast(t(state.lang, 'storageQuotaWarn'));
  }
  render();
}

function getDefaultDraft() {
  return {
    storeName: '',
    platformId: 'jtaxrefund',
    purchaseDate: new Date().toISOString().slice(0, 10),
    amountIncl: 11000,
    taxRate: 0.1,
    storeFeePct: 0,
    payoutMethod: state.trip.preferredPayout === 'cash' ? 'cash_airport' : 'card',
    receiptNo: '',
    notes: '',
    photoDataUrl: '',
    photoSizeKB: 0,
    qrUrl: '',
  };
}

function renderChrome() {
  const lang = state.lang;
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';

  document.getElementById('brandTitle').textContent = t(lang, 'appTitle');
  document.getElementById('brandSubtitle').textContent = t(lang, 'appSubtitle');
  document.getElementById('mobileBrandTitle').textContent = t(lang, 'appTitle');
  document.getElementById('mobileAirportPill').textContent = `${state.trip.airportCode} • ${
    lang === 'zh' ? '2026/11 新制' : 'Nov 2026 Rules'
  }`;

  document.getElementById('btnLang').textContent = t(lang, 'langSwitch');
  document.getElementById('btnLangMobile').textContent = t(lang, 'langSwitch');
  document.getElementById('btnDemo').textContent = t(lang, 'demoBtn');
  document.getElementById('btnDemoMobile').textContent = lang === 'zh' ? '示範' : 'Demo';
  document.getElementById('btnExport').textContent = t(lang, 'exportBtn');
  document.getElementById('btnImportText').textContent = t(lang, 'importBtn');
  document.getElementById('btnReset').textContent = t(lang, 'resetBtn');
  document.getElementById('footerSourceText').textContent = t(lang, 'sourceFooter');
  document.getElementById('navReceiptCount').textContent = String(state.receipts.length);

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(lang, key);
  });

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    const isActive = btn.getAttribute('data-tab') === state.activeTab;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
}

function renderAlertsBlock(alerts) {
  const lang = state.lang;
  if (!alerts.length) {
    return `
      <div class="alert alert-success">
        <div class="alert-title">✅ ${escapeHtml(t(lang, 'noAlertsTitle'))}</div>
        <div class="alert-body">${escapeHtml(t(lang, 'noAlertsBody'))}</div>
      </div>
    `;
  }
  return alerts
    .map((a) => {
      const cls =
        a.severity === 'error' ? 'alert-error' : a.severity === 'warn' ? 'alert-warn' : 'alert-info';
      const icon = a.severity === 'error' ? '🚨' : a.severity === 'warn' ? '⚠️' : 'ℹ️';
      return `
        <div class="alert ${cls}">
          <div class="alert-title">${icon} ${escapeHtml(pick(lang, a.title))}</div>
          <div class="alert-body">${escapeHtml(pick(lang, a.body))}</div>
        </div>
      `;
    })
    .join('');
}

function renderDashboard() {
  const lang = state.lang;
  const summary = summarizeTrip(state.trip, state.receipts);
  const alerts = analyzeTripAlerts(state.trip, state.receipts);
  const airport = AIRPORTS[state.trip.airportCode] || AIRPORTS.NRT;
  const progressPct =
    summary.eligibleCount > 0 ? Math.round((summary.customsClearedOrDone / summary.eligibleCount) * 100) : 0;

  const platformCounts = Object.values(PLATFORMS).map((p) => {
    const list = state.receipts.filter((r) => r.platformId === p.id);
    const estNet = list.reduce((acc, r) => {
      const c = calculateRefund({
        amountIncl: r.amountIncl,
        taxRate: r.taxRate,
        platformId: r.platformId,
        storeFeePct: r.storeFeePct,
        payoutMethod: r.payoutMethod,
        airportCode: state.trip.airportCode,
      });
      return acc + (c.eligible ? c.netRefund : 0);
    }, 0);
    return { platform: p, count: list.length, estNet };
  });

  const airportOptions = Object.values(AIRPORTS)
    .map(
      (a) =>
        `<option value="${a.code}" ${a.code === state.trip.airportCode ? 'selected' : ''}>${escapeHtml(
          pick(lang, a.name)
        )}</option>`
    )
    .join('');

  const cards = [
    {
      id: 'jcb',
      label: lang === 'zh' ? 'JCB (Global Blue 首選)' : 'JCB (Best for Global Blue)',
    },
    { id: 'mastercard', label: 'Mastercard' },
    { id: 'visa', label: 'Visa' },
  ];

  return `
    <div class="page-header">
      <div>
        <h2 class="page-title">${escapeHtml(t(lang, 'appTitle'))}</h2>
        <p class="page-subtitle">${escapeHtml(t(lang, 'appSubtitle'))}</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary" data-action="load-demo">${escapeHtml(t(lang, 'demoBtn'))}</button>
        <button type="button" class="btn btn-primary" data-action="go-add-receipt">+ ${escapeHtml(
          t(lang, 'addReceiptBtn')
        )}</button>
      </div>
    </div>

    <section class="kpi-grid" aria-label="Trip Summary Metrics">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t(lang, 'kpiTotalSpent'))}</div>
        <div class="kpi-value num">${fmtJpy(summary.totalSpentIncl)}</div>
        <div class="kpi-sub">${summary.eligibleCount} / ${summary.totalCount} ${escapeHtml(
    t(lang, 'kpiEligibleReceipts')
  )}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t(lang, 'kpiGrossTax'))}</div>
        <div class="kpi-value num">${fmtJpy(summary.totalGrossTax)}</div>
        <div class="kpi-sub">${lang === 'zh' ? '未稅合計 ' : 'Pre-tax '}${fmtJpy(summary.totalPreTax)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t(lang, 'kpiEstNet'))}</div>
        <div class="kpi-value green num">${fmtJpy(summary.totalEstNet)}</div>
        <div class="kpi-sub">${escapeHtml(fmtHome(summary.totalEstNet))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t(lang, 'kpiProgress'))}</div>
        <div class="kpi-value num">${progressPct}%</div>
        <div class="progress-track" style="margin-top:8px;">
          <div class="progress-fill" style="width:${progressPct}%"></div>
        </div>
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">
        <span>${escapeHtml(t(lang, 'alertsTitle'))}</span>
        <span class="badge ${alerts.some((a) => a.severity === 'error') ? 'badge-red' : 'badge-indigo'}">${
    alerts.length
  }</span>
      </h3>
      ${renderAlertsBlock(alerts)}
    </section>

    <section class="card">
      <h3 class="card-title">${escapeHtml(t(lang, 'tripSettingsTitle'))}</h3>
      <div class="form-grid">
        <div class="field">
          <label for="tripNameInput">${escapeHtml(t(lang, 'tripNameLabel'))}</label>
          <input id="tripNameInput" class="input" type="text" value="${escapeHtml(state.trip.tripName)}" />
        </div>
        <div class="field">
          <label for="tripAirportSelect">${escapeHtml(t(lang, 'airportLabel'))}</label>
          <select id="tripAirportSelect" class="select">${airportOptions}</select>
        </div>
        <div class="field">
          <label for="tripDepartureInput">${escapeHtml(t(lang, 'departureDateLabel'))}</label>
          <input id="tripDepartureInput" class="input" type="date" value="${escapeHtml(
            state.trip.departureDate
          )}" />
        </div>
        <div class="field">
          <label for="tripPayoutSelect">${escapeHtml(t(lang, 'preferredPayoutLabel'))}</label>
          <select id="tripPayoutSelect" class="select">
            <option value="card" ${state.trip.preferredPayout === 'card' ? 'selected' : ''}>${escapeHtml(
              t(lang, 'payoutCard')
            )}</option>
            <option value="cash" ${state.trip.preferredPayout === 'cash' ? 'selected' : ''}>${escapeHtml(
              t(lang, 'payoutCash')
            )}</option>
          </select>
        </div>
        <div class="field">
          <label for="tripFxInput">${escapeHtml(t(lang, 'fxRateLabel'))}</label>
          <input id="tripFxInput" class="input num" type="number" step="0.0001" min="0.001" value="${escapeHtml(
            state.fxRate
          )}" />
        </div>
        <div class="field">
          <label>${escapeHtml(t(lang, 'heldCardsLabel'))}</label>
          <div class="chip-row">
            ${cards
              .map(
                (c) => `
              <label class="check-pill">
                <input type="checkbox" data-card-toggle="${c.id}" ${
                  state.trip.heldCards.includes(c.id) ? 'checked' : ''
                } />
                <span>${c.label}</span>
              </label>
            `
              )
              .join('')}
            <label class="check-pill">
              <input type="checkbox" id="noCreditCardCheck" ${state.trip.noCreditCard ? 'checked' : ''} />
              <span>${escapeHtml(t(lang, 'noCardLabel'))}</span>
            </label>
          </div>
        </div>
      </div>
      <div class="alert alert-info" style="margin-top:14px; margin-bottom:0;">
        <div class="alert-title">✈️ ${escapeHtml(pick(lang, airport.name))}</div>
        <div class="alert-body">${escapeHtml(pick(lang, airport.note))}</div>
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">${escapeHtml(t(lang, 'platformOverviewTitle'))}</h3>
      <div class="grid-2">
        ${platformCounts
          .map(({ platform, count, estNet }) => {
            const kiosk = resolveCashKiosk(platform.id, state.trip.airportCode);
            return `
            <div class="card" style="margin-bottom:0; background:var(--bg);">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                <div>
                  <strong style="color:var(--indigo);">${escapeHtml(pick(lang, platform.name))}</strong>
                  <div class="muted" style="margin-top:3px;">
                    ${count} ${
                lang === 'zh'
                  ? escapeHtml(t(lang, 'receiptCountUnit'))
                  : count === 1
                  ? 'slip'
                  : 'slips'
              } • <span class="num">${fmtJpy(estNet)}</span>
                  </div>
                </div>
                <span class="badge ${platform.requiresApp ? 'badge-purple' : 'badge-indigo'}">
                  ${escapeHtml(t(lang, platform.requiresApp ? 'appRequiredBadge' : 'webOnlyBadge'))}
                </span>
              </div>
              <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px;">
                <span class="badge ${platform.requiresCvv ? 'badge-amber' : 'badge-green'}">
                  ${escapeHtml(t(lang, platform.requiresCvv ? 'cvvRequiredBadge' : 'noCvvBadge'))}
                </span>
                <span class="badge ${kiosk ? 'badge-green' : 'badge-red'}">
                  ${
                    kiosk
                      ? `${escapeHtml(state.trip.airportCode)}: ${escapeHtml(kiosk)}`
                      : `${escapeHtml(state.trip.airportCode)}: ${lang === 'zh' ? '無現金機台' : 'No Cash'}`
                  }
                </span>
              </div>
              <div style="margin-top:10px; display:flex; justify-content:space-between; align-items:center;">
                <a class="btn btn-outline btn-xs" href="${platform.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(
              t(lang, 'openOfficialSite')
            )} ↗</a>
                <button type="button" class="btn btn-secondary btn-xs" data-action="filter-platform-go" data-platform="${
                  platform.id
                }">${lang === 'zh' ? '查看單據' : 'View Slips'}</button>
              </div>
            </div>
          `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderReceiptForm() {
  const lang = state.lang;
  const draft = ui.formDraft || getDefaultDraft();
  const preview = calculateRefund({
    amountIncl: draft.amountIncl,
    taxRate: draft.taxRate,
    platformId: draft.platformId,
    storeFeePct: draft.storeFeePct,
    payoutMethod: draft.payoutMethod,
    airportCode: state.trip.airportCode,
  });

  return `
    <section class="card" id="receiptFormCard" style="border:2px solid var(--indigo);">
      <h3 class="card-title">
        <span>${escapeHtml(ui.editingReceiptId ? t(lang, 'formTitleEdit') : t(lang, 'formTitleNew'))}</span>
        <button type="button" class="btn btn-ghost btn-xs" data-action="close-receipt-form">${escapeHtml(
          t(lang, 'cancelEdit')
        )}</button>
      </h3>

      <div class="scan-box">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <strong style="color:var(--indigo);">${escapeHtml(t(lang, 'scanTitle'))}</strong>
          <span class="muted" style="font-size:0.76rem;">${escapeHtml(t(lang, 'scanPrivacy'))}</span>
        </div>
        <div class="scan-btn-row">
          <label class="btn btn-primary btn-sm file-label" for="rfCameraInput">
            <span>${escapeHtml(t(lang, 'scanCameraBtn'))}</span>
            <input type="file" id="rfCameraInput" accept="image/*" capture="environment" hidden />
          </label>
          <label class="btn btn-secondary btn-sm file-label" for="rfGalleryInput">
            <span>${escapeHtml(t(lang, 'scanUploadBtn'))}</span>
            <input type="file" id="rfGalleryInput" accept="image/*" hidden />
          </label>
          ${
            draft.photoDataUrl
              ? `<button type="button" class="btn btn-outline btn-sm" data-action="rescan-ocr">${escapeHtml(
                  t(lang, 'scanRescanBtn')
                )}</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-action="remove-receipt-photo">${escapeHtml(
                  t(lang, 'scanRemovePhotoBtn')
                )}</button>`
              : ''
          }
        </div>
        ${
          ui.scanStatus
            ? `<div class="alert alert-${escapeHtml(ui.scanStatus.tone || 'info')}" style="margin-top:10px; margin-bottom:0;">
                <div class="alert-body">${escapeHtml(ui.scanStatus.msg)}</div>
              </div>`
            : ''
        }
        ${
          draft.photoDataUrl || (draft.qrUrl && isSafeHttpUrl(draft.qrUrl))
            ? `<div class="scan-preview-row">
                ${
                  draft.photoDataUrl
                    ? `<button type="button" class="thumb-btn" data-action="preview-draft-photo" title="${escapeHtml(
                        t(lang, 'viewPhotoBtn')
                      )}">
                        <img class="scan-thumb" src="${escapeHtml(draft.photoDataUrl)}" alt="Receipt preview" />
                        <span class="muted">${draft.photoSizeKB ? `${draft.photoSizeKB} KB` : ''}</span>
                      </button>`
                    : ''
                }
                ${
                  draft.qrUrl && isSafeHttpUrl(draft.qrUrl)
                    ? `<a class="btn btn-outline btn-xs" href="${escapeHtml(
                        draft.qrUrl
                      )}" target="_blank" rel="noopener noreferrer">${escapeHtml(t(lang, 'openQrLinkBtn'))}</a>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>

      <div style="margin-bottom:14px;">
        <div class="muted" style="margin-bottom:8px; font-weight:700;">${escapeHtml(
          t(lang, 'quickPresetTitle')
        )}</div>
        <div class="chip-row">
          ${STORE_PRESETS.map(
            (p) => `
            <button type="button" class="chip" data-preset="${p.id}">
              <span>${escapeHtml(pick(lang, p.name))}</span>
              <span class="badge badge-indigo">${escapeHtml(PLATFORMS[p.platformId].shortName)}</span>
            </button>
          `
          ).join('')}
        </div>
      </div>

      <form id="receiptForm" class="form-grid">
        <div class="field">
          <label for="rfStoreName">${escapeHtml(t(lang, 'storeNameLabel'))}</label>
          <input id="rfStoreName" class="input" type="text" required placeholder="${
            lang === 'zh' ? '例：唐吉訶德 新宿店' : 'e.g., Don Quijote Shinjuku'
          }" value="${escapeHtml(draft.storeName)}" />
        </div>
        <div class="field">
          <label for="rfPlatform">${escapeHtml(t(lang, 'platformLabel'))}</label>
          <select id="rfPlatform" class="select">
            ${Object.values(PLATFORMS)
              .map(
                (p) =>
                  `<option value="${p.id}" ${p.id === draft.platformId ? 'selected' : ''}>${escapeHtml(
                    pick(lang, p.name)
                  )}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field">
          <label for="rfDate">${escapeHtml(t(lang, 'purchaseDateLabel'))}</label>
          <input id="rfDate" class="input" type="date" required value="${escapeHtml(draft.purchaseDate)}" />
        </div>
        <div class="field">
          <label for="rfAmount">${escapeHtml(t(lang, 'amountInclLabel'))}</label>
          <input id="rfAmount" class="input num" type="number" min="1" step="1" required value="${escapeHtml(
            draft.amountIncl
          )}" />
        </div>
        <div class="field">
          <label for="rfTaxRate">${escapeHtml(t(lang, 'taxRateLabel'))}</label>
          <select id="rfTaxRate" class="select">
            <option value="0.1" ${Number(draft.taxRate) === 0.1 ? 'selected' : ''}>${escapeHtml(
    t(lang, 'taxRate10')
  )}</option>
            <option value="0.08" ${Number(draft.taxRate) === 0.08 ? 'selected' : ''}>${escapeHtml(
    t(lang, 'taxRate8')
  )}</option>
          </select>
        </div>
        <div class="field">
          <label for="rfFeePct">${escapeHtml(t(lang, 'storeFeeLabel'))}</label>
          <input id="rfFeePct" class="input num" type="number" min="0" max="15" step="0.01" value="${escapeHtml(
            draft.storeFeePct
          )}" />
        </div>
        <div class="field">
          <label for="rfPayout">${escapeHtml(t(lang, 'payoutMethodLabel'))}</label>
          <select id="rfPayout" class="select">
            <option value="card" ${draft.payoutMethod === 'card' ? 'selected' : ''}>${escapeHtml(
    t(lang, 'payoutMethodCard')
  )}</option>
            <option value="cash_airport" ${draft.payoutMethod === 'cash_airport' ? 'selected' : ''}>${escapeHtml(
    t(lang, 'payoutMethodCashAirport')
  )}</option>
            <option value="city_cash" ${draft.payoutMethod === 'city_cash' ? 'selected' : ''}>${escapeHtml(
    t(lang, 'payoutMethodCityCash')
  )}</option>
            <option value="pie_wallet" ${draft.payoutMethod === 'pie_wallet' ? 'selected' : ''}>${escapeHtml(
    t(lang, 'payoutMethodPieWallet')
  )}</option>
          </select>
        </div>
        <div class="field">
          <label for="rfReceiptNo">${escapeHtml(t(lang, 'receiptNoLabel'))}</label>
          <input id="rfReceiptNo" class="input" type="text" value="${escapeHtml(draft.receiptNo)}" />
        </div>
        ${
          ui.editingReceiptId
            ? `<div class="field span-2">
                <label for="rfStatus">${escapeHtml(t(lang, 'statusFieldLabel'))}</label>
                <select id="rfStatus" class="select">
                  ${STATUS_ORDER.map((st) => `<option value="${st}" ${draft.status === st ? 'selected' : ''}>${escapeHtml(t(lang, 'statusLabels')[st])}</option>`).join('')}
                </select>
              </div>`
            : ''
        }
        <div class="field span-2">
          <label for="rfNotes">${escapeHtml(t(lang, 'notesLabel'))}</label>
          <input id="rfNotes" class="input" type="text" value="${escapeHtml(draft.notes)}" />
        </div>

        <div class="span-2 preview-box" id="receiptLivePreview">
          ${renderReceiptPreviewInner(preview, draft, lang)}
        </div>

        <div class="span-2" style="display:flex; gap:10px; justify-content:flex-end;">
          <button type="button" class="btn btn-outline" data-action="close-receipt-form">${escapeHtml(
            t(lang, 'cancelEdit')
          )}</button>
          <button type="submit" class="btn btn-primary">${escapeHtml(t(lang, 'saveReceipt'))}</button>
        </div>
      </form>
    </section>
  `;
}

function renderReceiptPreviewInner(preview, draft, lang) {
  const payoutWarning =
    draft.payoutMethod === 'cash_airport' && !preview.cashSupported
      ? `<div style="color:var(--red); font-weight:700; margin-top:6px;">⚠️ ${
          lang === 'zh'
            ? `${state.trip.airportCode} 不支援 ${PLATFORMS[draft.platformId]?.shortName} 機場領現！`
            : `${state.trip.airportCode} does not support cash for ${PLATFORMS[draft.platformId]?.shortName}!`
        }</div>`
      : '';

  return `
    <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; align-items:center;">
      <strong>${escapeHtml(t(lang, 'livePreviewTitle'))}</strong>
      <span class="badge ${preview.eligible ? 'badge-green' : 'badge-red'}">
        ${escapeHtml(t(lang, preview.eligible ? 'eligibleYes' : 'eligibleNo'))}
      </span>
    </div>
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:8px; margin-top:8px;">
      <div><small class="muted">${lang === 'zh' ? '未稅金額' : 'Pre-Tax'}</small><div class="num"><strong>${fmtJpy(
        preview.preTax
      )}</strong></div></div>
      <div><small class="muted">${lang === 'zh' ? '帳面稅額' : 'Gross Tax'}</small><div class="num"><strong>${fmtJpy(
        preview.grossTax
      )}</strong></div></div>
      <div><small class="muted">${lang === 'zh' ? '扣除手續費' : 'Total Fees'}</small><div class="num"><strong>-${fmtJpy(
        preview.layer1Fee + preview.layer2Fee
      )}</strong></div></div>
      <div><small class="muted">${lang === 'zh' ? '預估實拿' : 'Est. Net'}</small><div class="num" style="color:var(--green);"><strong>${fmtJpy(
        preview.netRefund
      )}</strong> (${preview.effectiveRatePct}%)</div></div>
    </div>
    ${payoutWarning}
  `;
}

function renderReceipts() {
  const lang = state.lang;
  const statusLabels = t(lang, 'statusLabels');

  const filtered = state.receipts.filter((r) => {
    if (ui.filterPlatform !== 'all' && r.platformId !== ui.filterPlatform) return false;
    if (ui.filterStatus !== 'all' && r.status !== ui.filterStatus) return false;
    return true;
  });

  return `
    <div class="page-header">
      <div>
        <h2 class="page-title">${escapeHtml(t(lang, 'receiptsTitle'))}</h2>
        <p class="page-subtitle">${escapeHtml(state.trip.tripName)} • ${escapeHtml(
    state.trip.airportCode
  )}</p>
      </div>
      <button type="button" class="btn btn-primary" data-action="open-new-receipt">+ ${escapeHtml(
        t(lang, 'addReceiptBtn')
      )}</button>
    </div>

    ${ui.receiptFormOpen ? renderReceiptForm() : ''}

    <div class="card" style="padding:12px 14px;">
      <div class="chip-row" style="margin-bottom:8px;">
        <button type="button" class="chip ${ui.filterPlatform === 'all' ? 'active' : ''}" data-filter-platform="all">${escapeHtml(
    t(lang, 'filterAll')
  )}</button>
        ${Object.values(PLATFORMS)
          .map(
            (p) => `
          <button type="button" class="chip ${
            ui.filterPlatform === p.id ? 'active' : ''
          }" data-filter-platform="${p.id}">${escapeHtml(p.shortName)}</button>
        `
          )
          .join('')}
      </div>
      <div class="chip-row">
        <button type="button" class="chip ${ui.filterStatus === 'all' ? 'active' : ''}" data-filter-status="all">${escapeHtml(
    t(lang, 'filterAll')
  )}</button>
        ${STATUS_ORDER.map(
          (st) => `
          <button type="button" class="chip ${
            ui.filterStatus === st ? 'active' : ''
          }" data-filter-status="${st}">${escapeHtml(statusLabels[st])}</button>
        `
        ).join('')}
      </div>
    </div>

    ${
      filtered.length === 0
        ? `
      <div class="empty-state">
        <h3 style="margin:0 0 6px; color:var(--indigo);">${escapeHtml(t(lang, 'emptyReceiptsTitle'))}</h3>
        <p class="muted" style="margin:0 0 14px;">${escapeHtml(t(lang, 'emptyReceiptsBody'))}</p>
        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-action="open-new-receipt">+ ${escapeHtml(
            t(lang, 'addReceiptBtn')
          )}</button>
          <button type="button" class="btn btn-secondary" data-action="load-demo">${escapeHtml(
            t(lang, 'demoBtn')
          )}</button>
        </div>
      </div>
    `
        : filtered
            .map((r) => {
              const calc = calculateRefund({
                amountIncl: r.amountIncl,
                taxRate: r.taxRate,
                platformId: r.platformId,
                storeFeePct: r.storeFeePct,
                payoutMethod: r.payoutMethod,
                airportCode: state.trip.airportCode,
              });
              const platform = PLATFORMS[r.platformId] || PLATFORMS.jtaxrefund;
              const stepIdx = STATUS_ORDER.indexOf(r.status);
              const nextStep = getReceiptNextStep(r, state.trip.airportCode, lang);
              const payoutLabel = t(
                lang,
                r.payoutMethod === 'cash_airport'
                  ? 'payoutMethodCashAirport'
                  : r.payoutMethod === 'city_cash'
                  ? 'payoutMethodCityCash'
                  : r.payoutMethod === 'pie_wallet'
                  ? 'payoutMethodPieWallet'
                  : 'payoutMethodCard'
              );

              return `
              <article class="receipt-card">
                <div class="receipt-top">
                  <div>
                    <h3 class="receipt-store">${escapeHtml(r.storeName)}</h3>
                    <div class="receipt-meta">
                      ${escapeHtml(r.purchaseDate)}
                      ${r.receiptNo ? ` • #${escapeHtml(r.receiptNo)}` : ''}
                      • ${escapeHtml(payoutLabel)}
                    </div>
                  </div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                    <span class="badge badge-indigo">${escapeHtml(platform.shortName)}</span>
                    <span class="badge ${calc.eligible ? 'badge-green' : 'badge-red'}">
                      ${calc.eligible ? (lang === 'zh' ? '符合門檻' : 'Eligible') : lang === 'zh' ? '未滿 ¥5,000' : '< ¥5,000'}
                    </span>
                  </div>
                </div>

                <div class="receipt-figures">
                  <div class="fig-item">
                    <small>${lang === 'zh' ? '含稅消費' : 'Tax-Incl.'}</small>
                    <strong class="num">${fmtJpy(r.amountIncl)}</strong>
                  </div>
                  <div class="fig-item">
                    <small>${lang === 'zh' ? '未稅金額' : 'Pre-Tax'}</small>
                    <strong class="num">${fmtJpy(calc.preTax)}</strong>
                  </div>
                  <div class="fig-item">
                    <small>${lang === 'zh' ? '手續費合計' : 'Total Fees'}</small>
                    <strong class="num">-${fmtJpy(calc.layer1Fee + calc.layer2Fee)}</strong>
                  </div>
                  <div class="fig-item">
                    <small>${lang === 'zh' ? '預估實拿' : 'Est. Net'}</small>
                    <strong class="num" style="color:var(--green);">${fmtJpy(calc.netRefund)}</strong>
                  </div>
                </div>

                <div class="stepper" role="group" aria-label="Refund Progress">
                  ${STATUS_ORDER.map((st, idx) => {
                    const cls = idx < stepIdx ? 'done' : idx === stepIdx ? 'current' : '';
                    const prefix = idx < stepIdx ? '✓ ' : idx === stepIdx ? '● ' : '';
                    return `<button type="button" class="step-pill ${cls}" data-set-receipt-status="${r.id}" data-status="${st}" title="${escapeHtml(t(lang, 'stepClickHint'))}">${prefix}${escapeHtml(statusLabels[st])}</button>`;
                  }).join('')}
                </div>
                <div class="muted step-hint">${escapeHtml(t(lang, 'stepClickHint'))}</div>

                ${(() => {
                  const detail = getReceiptStepDetail(r, state.trip.airportCode, lang);
                  return `
                    <div class="step-detail-card">
                      <div class="step-detail-head">
                        <span class="badge badge-indigo">STEP ${detail.stepNumber} / ${detail.totalSteps}</span>
                        <strong>${escapeHtml(detail.title)}</strong>
                      </div>
                      <div class="step-detail-row"><strong>${escapeHtml(t(lang, 'nextStepLabel'))}：</strong>${escapeHtml(detail.action)}</div>
                      <div class="step-detail-row caution"><strong>${escapeHtml(t(lang, 'stepCautionLabel'))}：</strong>${escapeHtml(detail.caution)}</div>
                      <div class="step-detail-row muted"><strong>${escapeHtml(t(lang, 'stepNextPreviewLabel'))}：</strong>${escapeHtml(detail.nextPreview)}</div>
                    </div>
                  `;
                })()}

                ${r.notes ? `<div class="muted" style="margin-top:6px;">📝 ${escapeHtml(r.notes)}</div>` : ''}

                ${
                  r.photoDataUrl || (r.qrUrl && isSafeHttpUrl(r.qrUrl))
                    ? `<div class="receipt-media-row">
                        ${
                          r.photoDataUrl
                            ? `<button type="button" class="btn btn-ghost btn-xs" data-view-photo="${r.id}">
                                <img class="receipt-thumb" src="${escapeHtml(r.photoDataUrl)}" alt="Receipt thumbnail" />
                                <span>${escapeHtml(t(lang, 'viewPhotoBtn'))}</span>
                              </button>`
                            : ''
                        }
                        ${
                          r.qrUrl && isSafeHttpUrl(r.qrUrl)
                            ? `<a class="btn btn-outline btn-xs" href="${escapeHtml(
                                r.qrUrl
                              )}" target="_blank" rel="noopener noreferrer">${escapeHtml(t(lang, 'openQrLinkBtn'))}</a>`
                            : ''
                        }
                      </div>`
                    : ''
                }

                <div class="receipt-actions">
                  ${
                    stepIdx > 0
                      ? `<button type="button" class="btn btn-outline btn-sm" data-revert-receipt="${r.id}">${escapeHtml(
                          t(lang, 'revertStatusBtn')
                        )}</button>`
                      : ''
                  }
                  ${
                    stepIdx < STATUS_ORDER.length - 1
                      ? `<button type="button" class="btn btn-success btn-sm" data-advance-receipt="${r.id}">${escapeHtml(
                          t(lang, 'advanceStatusBtn')
                        )}</button>`
                      : ''
                  }
                  <button type="button" class="btn btn-outline btn-sm" data-edit-receipt="${r.id}">${escapeHtml(
                t(lang, 'editBtn')
              )}</button>
                  <button type="button" class="btn btn-danger-ghost btn-sm" data-delete-receipt="${r.id}">${escapeHtml(
                t(lang, 'deleteBtn')
              )}</button>
                </div>
              </article>
            `;
            })
            .join('')
    }
  `;
}

function renderPhaseExtras(phaseId, airport, usedPlatforms, lang) {
  if (phaseId === 'platform_reg') {
    return `
      <div style="margin-top:14px;">
        <div style="font-weight:800; color:var(--indigo); margin-bottom:8px;">${escapeHtml(t(lang, 'platformChecklistTitle'))}</div>
        ${Object.values(PLATFORMS)
          .map((p) => {
            const inTrip = usedPlatforms.has(p.id);
            const steps = pick(lang, p.steps);
            const pitfalls = pick(lang, p.pitfalls);
            return `
            <details class="accordion" ${inTrip ? 'open' : ''}>
              <summary>
                <span>${escapeHtml(pick(lang, p.name))}</span>
                <span style="display:flex; gap:6px; align-items:center;">
                  ${inTrip ? `<span class="badge badge-green">${lang === 'zh' ? '你有用到' : 'In Your Trip'}</span>` : ''}
                  <span class="badge ${p.requiresApp ? 'badge-purple' : 'badge-indigo'}">${escapeHtml(
                    t(lang, p.requiresApp ? 'appRequiredBadge' : 'webOnlyBadge')
                  )}</span>
                </span>
              </summary>
              <div class="accordion-body">
                <ol class="step-ol">
                  ${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
                </ol>
                <div style="margin-top:10px; font-weight:700; color:var(--amber);">⚠️ ${
                  lang === 'zh' ? '平台防雷重點' : 'Watch-Outs'
                }</div>
                <ul class="pill-list">
                  ${pitfalls.map((pit) => `<li>${escapeHtml(pit)}</li>`).join('')}
                </ul>
                <div style="margin-top:10px;">
                  <a class="btn btn-outline btn-xs" href="${p.url}" target="_blank" rel="noopener noreferrer">${escapeHtml(
                    t(lang, 'openOfficialSite')
                  )} ↗</a>
                </div>
              </div>
            </details>
          `;
          })
          .join('')}
      </div>
    `;
  }

  if (phaseId === 'airport_day') {
    return `
      <div style="margin-top:14px;">
        <div class="alert ${airport.vjwWifi ? 'alert-info' : 'alert-warn'}">
          <div class="alert-title">✈️ ${escapeHtml(pick(lang, airport.name))} — ${escapeHtml(t(lang, 'customsSimTitle'))}</div>
          <div class="alert-body">
            ${
              airport.vjwWifi
                ? lang === 'zh'
                  ? '支援免排隊技巧：抵達出發大廳後，連上專用 Wi-Fi「<code>Customs_WiFi_For_TaxRefund</code>」打開 Visit Japan Web 確認清單送出即可直接判定綠燈／紅燈（仍須於託運行李前完成）。亦可走實體海關 KIOSK 刷護照。'
                  : 'Supports fast VJW flow: Connect to "<code>Customs_WiFi_For_TaxRefund</code>" in the departure lobby, confirm in Visit Japan Web for instant Green/Red status (still BEFORE baggage drop), or use physical KIOSKs.'
                : lang === 'zh'
                ? '此機場無 Visit Japan Web 專用 Wi-Fi，請在託運行李前務必前往實體海關 KIOSK 機台或海關櫃檯刷護照查驗。'
                : 'VJW Customs Wi-Fi is not available here. Use physical customs KIOSKs or staffed counters BEFORE checking bags.'
            }
          </div>
        </div>

        <div class="chip-row">
          <button type="button" class="chip ${ui.customsLight === 'green' ? 'active' : ''}" data-sim-light="green">${escapeHtml(
            t(lang, 'greenLightBtn')
          )}</button>
          <button type="button" class="chip ${ui.customsLight === 'red' ? 'active' : ''}" data-sim-light="red">${escapeHtml(
            t(lang, 'redLightBtn')
          )}</button>
        </div>

        <div class="sim-box ${ui.customsLight}">
          <strong>${escapeHtml(t(lang, ui.customsLight === 'green' ? 'greenLightBtn' : 'redLightBtn'))}</strong>
          <p style="margin:6px 0 0; font-size:0.88rem;">${escapeHtml(
            t(lang, ui.customsLight === 'green' ? 'greenLightDesc' : 'redLightDesc')
          )}</p>
        </div>

        <div style="font-weight:800; color:var(--indigo); margin:14px 0 8px;">${escapeHtml(t(lang, 'airsideKioskTitle'))} (${escapeHtml(airport.code)})</div>
        <div class="grid-2">
          <div class="alert ${airport.cashJapan ? 'alert-success' : 'alert-error'}" style="margin:0;">
            <div class="alert-title">Cash Japan ${airport.cashJapan ? '✅' : '❌'}</div>
            <div class="alert-body">
              ${
                airport.cashJapan
                  ? lang === 'zh'
                    ? '支援平台：J-TaxRefund、JPrefund、Global Blue。過安檢後刷護照領現（約扣退稅額 10% 並捨去零頭）。'
                    : 'Supports J-TaxRefund, JPrefund, Global Blue airside after security (~10% of tax fee).'
                  : lang === 'zh'
                  ? '此機場無 Cash Japan 機台（Global Blue 無法領現）。'
                  : 'No Cash Japan kiosks at this airport (Global Blue cash unavailable).'
              }
            </div>
          </div>
          <div class="alert ${airport.selfTaxRefund ? 'alert-success' : 'alert-error'}" style="margin:0;">
            <div class="alert-title">Self Tax Refund ${airport.selfTaxRefund ? '✅' : '❌'}</div>
            <div class="alert-body">
              ${
                airport.selfTaxRefund
                  ? lang === 'zh'
                    ? '支援平台：J-TaxRefund、JPrefund（不支援 Global Blue）。過安檢後刷護照領現（約扣未稅額 1.1%，小額另有最低手續費門檻約 ¥110 起）。'
                    : 'Supports J-TaxRefund & JPrefund (NOT Global Blue). ~1.1% of pre-tax (small slips may face ~¥110+ min fee).'
                  : lang === 'zh'
                  ? '此機場無 Self Tax Refund 機台。'
                  : 'No Self Tax Refund kiosks at this airport.'
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

function renderGuide() {
  const lang = state.lang;
  const airport = AIRPORTS[state.trip.airportCode] || AIRPORTS.NRT;
  const usedPlatforms = new Set(state.receipts.map((r) => r.platformId));

  const allChecklistItems = GUIDE_PHASES.flatMap((p) => p.items);
  const doneCount = allChecklistItems.filter((item) => state.checklistDone[item.id]).length;
  const pct = Math.round((doneCount / allChecklistItems.length) * 100);
  const activeIdx = Math.max(0, Math.min(GUIDE_PHASES.length - 1, ui.activeGuidePhase || 0));
  const phasesToRender = ui.guideShowAll ? GUIDE_PHASES : [GUIDE_PHASES[activeIdx]];

  return `
    <div class="page-header">
      <div>
        <h2 class="page-title">${escapeHtml(t(lang, 'guideTitle'))}</h2>
        <p class="page-subtitle">${escapeHtml(pick(lang, airport.name))} • ${doneCount}/${allChecklistItems.length} (${pct}%)</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-guide-mode">
          ${escapeHtml(t(lang, ui.guideShowAll ? 'guideFocusMode' : 'guideShowAll'))}
        </button>
        ${
          doneCount > 0
            ? `<button type="button" class="btn btn-outline btn-sm" data-action="reset-checklist">${escapeHtml(
                t(lang, 'resetChecklistBtn')
              )}</button>`
            : ''
        }
      </div>
    </div>

    <div class="alert alert-error" style="border-width:2px;">
      <div class="alert-title">${escapeHtml(t(lang, 'criticalWarningTitle'))}</div>
      <div class="alert-body">${escapeHtml(t(lang, 'criticalWarningBody'))}</div>
    </div>

    <section class="card" style="padding:14px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <strong style="color:var(--indigo);">${lang === 'zh' ? '退稅全流程 5 大階段（可點選任意階段前進或返回）' : '5-Stage Journey (Tap any stage to jump or reverse)'}</strong>
        <span class="badge badge-green num">${pct}%</span>
      </div>
      <div class="progress-track" style="margin-bottom:12px;">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
      <div class="phase-rail" role="tablist" aria-label="Tax Refund Phases">
        ${GUIDE_PHASES.map((phase, idx) => {
          const phaseDone = phase.items.filter((it) => state.checklistDone[it.id]).length;
          const allDone = phaseDone === phase.items.length;
          const isActive = !ui.guideShowAll && idx === activeIdx;
          const shortTitle = pick(lang, phase.badge);
          return `
            <button type="button" class="phase-pill ${isActive ? 'active' : ''} ${allDone ? 'done' : ''}" data-guide-phase="${idx}" role="tab" aria-selected="${isActive ? 'true' : 'false'}">
              <span class="phase-num">STEP ${phase.order}</span>
              <span class="phase-name">${escapeHtml(shortTitle)}</span>
              <span class="phase-count num">${allDone ? '✓' : `${phaseDone}/${phase.items.length}`}</span>
            </button>
          `;
        }).join('')}
      </div>
    </section>

    ${phasesToRender
      .map((phase) => {
        const phaseDone = phase.items.filter((it) => state.checklistDone[it.id]).length;
        return `
          <section class="card">
            <h3 class="card-title">
              <span>${escapeHtml(pick(lang, phase.title))}</span>
              <span class="badge badge-indigo num">${phaseDone}/${phase.items.length}</span>
            </h3>
            ${phase.items
              .map((item, subIdx) => {
                const checked = Boolean(state.checklistDone[item.id]);
                return `
                  <label class="checklist-item ${checked ? 'checked' : ''}">
                    <input type="checkbox" data-check-item="${item.id}" ${checked ? 'checked' : ''} />
                    <div style="flex:1;">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span class="substep-num">STEP ${phase.order}.${subIdx + 1}</span>
                        <span style="font-weight:700; font-size:0.92rem;">${escapeHtml(pick(lang, item.title))}</span>
                      </div>
                      <div class="muted" style="margin-top:4px;">${escapeHtml(pick(lang, item.detail))}</div>
                    </div>
                  </label>
                `;
              })
              .join('')}
            ${renderPhaseExtras(phase.id, airport, usedPlatforms, lang)}
          </section>
        `;
      })
      .join('')}

    ${
      !ui.guideShowAll
        ? `<div class="phase-nav-bar">
            <button type="button" class="btn btn-outline" data-guide-phase="${Math.max(0, activeIdx - 1)}" ${
              activeIdx === 0 ? 'disabled' : ''
            }>${escapeHtml(t(lang, 'guidePrevPhase'))}</button>
            <span class="muted num" style="font-weight:700;">STEP ${activeIdx + 1} / ${GUIDE_PHASES.length}</span>
            <button type="button" class="btn btn-primary" data-guide-phase="${Math.min(
              GUIDE_PHASES.length - 1,
              activeIdx + 1
            )}" ${activeIdx === GUIDE_PHASES.length - 1 ? 'disabled' : ''}>${escapeHtml(
              t(lang, 'guideNextPhase')
            )}</button>
          </div>`
        : ''
    }
  `;
}

function renderCalcCompare() {
  const lang = state.lang;
  const cardCalc = calculateRefund({
    amountIncl: ui.calcAmount,
    taxRate: ui.calcTaxRate,
    platformId: ui.calcPlatform,
    storeFeePct: ui.calcFeePct,
    payoutMethod: ui.calcPlatform === 'pievat' ? 'pie_wallet' : 'card',
    airportCode: state.trip.airportCode,
  });
  const cashCalc = calculateRefund({
    amountIncl: ui.calcAmount,
    taxRate: ui.calcTaxRate,
    platformId: ui.calcPlatform,
    storeFeePct: ui.calcFeePct,
    payoutMethod: 'cash_airport',
    airportCode: state.trip.airportCode,
  });

  return `
    <div class="page-header">
      <div>
        <h2 class="page-title">${escapeHtml(t(lang, 'calcTitle'))}</h2>
        <p class="page-subtitle">${escapeHtml(pick(lang, AIRPORTS[state.trip.airportCode]?.name))}</p>
      </div>
    </div>

    <section class="card">
      <div class="form-grid">
        <div class="field">
          <label for="calcAmountInput">${escapeHtml(t(lang, 'calcInputLabel'))}</label>
          <input id="calcAmountInput" class="input num" type="number" min="0" step="100" value="${escapeHtml(
            ui.calcAmount
          )}" />
        </div>
        <div class="field">
          <label for="calcPlatformSelect">${escapeHtml(t(lang, 'platformLabel'))}</label>
          <select id="calcPlatformSelect" class="select">
            ${Object.values(PLATFORMS)
              .map(
                (p) =>
                  `<option value="${p.id}" ${p.id === ui.calcPlatform ? 'selected' : ''}>${escapeHtml(
                    pick(lang, p.name)
                  )}</option>`
              )
              .join('')}
          </select>
        </div>
        <div class="field">
          <label for="calcTaxSelect">${escapeHtml(t(lang, 'taxRateLabel'))}</label>
          <select id="calcTaxSelect" class="select">
            <option value="0.1" ${ui.calcTaxRate === 0.1 ? 'selected' : ''}>10%</option>
            <option value="0.08" ${ui.calcTaxRate === 0.08 ? 'selected' : ''}>8%</option>
          </select>
        </div>
        <div class="field">
          <label for="calcFeeInput">${escapeHtml(t(lang, 'calcFeeLabel'))}</label>
          <input id="calcFeeInput" class="input num" type="number" min="0" max="15" step="0.01" value="${escapeHtml(
            ui.calcFeePct
          )}" />
        </div>
      </div>

      <div id="calcResultsMount" style="margin-top:14px;">
        ${renderCalcResultsGrid(cardCalc, cashCalc, lang)}
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">${escapeHtml(t(lang, 'platformTableTitle'))}</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${lang === 'zh' ? '平台' : 'Platform'}</th>
              <th>${lang === 'zh' ? '需要 App' : 'App'}</th>
              <th>${lang === 'zh' ? '信用卡 CVV' : 'CVV'}</th>
              <th>Cash Japan</th>
              <th>Self Tax Refund</th>
              <th>${lang === 'zh' ? '重要提醒 / 選卡建議' : 'Notes & Card Tip'}</th>
            </tr>
          </thead>
          <tbody>
            ${Object.values(PLATFORMS)
              .map(
                (p) => `
              <tr>
                <td><strong>${escapeHtml(p.shortName)}</strong></td>
                <td>${p.requiresApp ? (lang === 'zh' ? '✅ 強制下載' : '✅ Mandatory') : lang === 'zh' ? '❌ 純網頁' : '❌ Web Only'}</td>
                <td>${p.requiresCvv ? (lang === 'zh' ? '需輸入' : 'Required') : lang === 'zh' ? '✅ 免填' : '✅ Not Needed'}</td>
                <td>${p.supportsCashJapan ? '✅' : '❌'}</td>
                <td>${p.supportsSelfTaxRefund ? '✅' : '❌'}</td>
                <td>${escapeHtml(pick(lang, p.cardRecommendation))}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">${escapeHtml(t(lang, 'airportMatrixTitle'))}</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>${lang === 'zh' ? '機場' : 'Airport'}</th>
              <th>VJW Wi-Fi</th>
              <th>Cash Japan</th>
              <th>Self Tax Refund</th>
              <th>Global Blue ${lang === 'zh' ? '領現' : 'Cash'}</th>
              <th>${lang === 'zh' ? '說明' : 'Note'}</th>
            </tr>
          </thead>
          <tbody>
            ${Object.values(AIRPORTS)
              .map(
                (a) => `
              <tr style="${a.code === state.trip.airportCode ? 'background:var(--indigo-soft);' : ''}">
                <td><strong>${escapeHtml(pick(lang, a.name))}</strong></td>
                <td>${a.vjwWifi ? '✅' : '❌'}</td>
                <td>${a.cashJapan ? '✅' : '❌'}</td>
                <td>${a.selfTaxRefund ? '✅' : '❌'}</td>
                <td>${a.cashJapan ? '✅' : '❌'}</td>
                <td>${escapeHtml(pick(lang, a.note))}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <h3 class="card-title">${escapeHtml(t(lang, 'storeDirectoryTitle'))}</h3>
      <input id="storeSearchInput" class="input" type="search" placeholder="${escapeHtml(
        t(lang, 'searchStorePlaceholder')
      )}" value="${escapeHtml(ui.storeSearch)}" style="margin-bottom:12px;" />
      <div class="table-wrap" id="storeDirectoryMount">
        ${renderStoreDirectoryTable(lang)}
      </div>
    </section>
  `;
}

function renderCalcResultsGrid(cardCalc, cashCalc, lang) {
  const diff = cardCalc.netRefund - cashCalc.netRefund;
  return `
    ${
      !cardCalc.eligible
        ? `<div class="alert alert-error"><div class="alert-title">${escapeHtml(
            t(lang, 'eligibleNo')
          )}</div><div class="alert-body">${lang === 'zh' ? '目前未稅金額為 ' : 'Pre-tax is '}${fmtJpy(
            cardCalc.preTax
          )}</div></div>`
        : ''
    }
    <div class="grid-2">
      <div class="card" style="margin:0; background:var(--bg); border-color:var(--indigo);">
        <h4 style="margin:0 0 8px; color:var(--indigo);">${escapeHtml(t(lang, 'calcResultCard'))}</h4>
        <div class="num" style="font-size:1.5rem; font-weight:800; color:var(--green);">${fmtJpy(
          cardCalc.netRefund
        )}</div>
        <div class="muted">${escapeHtml(fmtHome(cardCalc.netRefund))} • ${lang === 'zh' ? '實質退稅率 ' : 'Effective '}${
    cardCalc.effectiveRatePct
  }%</div>
        <div class="muted" style="margin-top:8px;">
          ${lang === 'zh' ? '未稅' : 'Pre-tax'} <span class="num nowrap">${fmtJpy(cardCalc.preTax)}</span> | ${
    lang === 'zh' ? '稅額' : 'Tax'
  } <span class="num nowrap">${fmtJpy(cardCalc.grossTax)}</span> | ${
    lang === 'zh' ? '第1層手續費' : 'L1 Fee'
  } <span class="num nowrap">-${fmtJpy(cardCalc.layer1Fee)}</span> | ${
    lang === 'zh' ? '第2層估算' : 'L2 Est.'
  } <span class="num nowrap">-${fmtJpy(cardCalc.layer2Fee)}</span>
        </div>
      </div>

      <div class="card" style="margin:0; background:var(--bg);">
        <h4 style="margin:0 0 8px; color:var(--indigo);">${escapeHtml(t(lang, 'calcResultCash'))} (${escapeHtml(
    state.trip.airportCode
  )})</h4>
        ${
          cashCalc.cashSupported
            ? `
          <div class="num" style="font-size:1.5rem; font-weight:800; color:var(--indigo);">${fmtJpy(
            cashCalc.netRefund
          )}</div>
          <div class="muted">${escapeHtml(cashCalc.kioskSystem)} • ${
                lang === 'zh' ? '實質退稅率 ' : 'Effective '
              }${cashCalc.effectiveRatePct}%</div>
          <div class="muted" style="margin-top:8px;">
            ${lang === 'zh' ? '第1層' : 'L1'} <span class="num nowrap">-${fmtJpy(
                cashCalc.layer1Fee
              )}</span> | ${
                lang === 'zh' ? '機台服務費+零頭捨去' : 'Kiosk Fee+Rounding'
              } <span class="num nowrap">-${fmtJpy(cashCalc.layer2Fee)}</span>
          </div>
          ${
            diff > 0
              ? `<div class="badge badge-amber" style="margin-top:8px;">${
                  lang === 'zh' ? `退信用卡多領 ${fmtJpy(diff)}` : `Card saves ${fmtJpy(diff)}`
                }</div>`
              : ''
          }
        `
            : `
          <div style="color:var(--red); font-weight:800; font-size:1.05rem;">❌ ${
            lang === 'zh'
              ? `${state.trip.airportCode} 不支援此平台機場領現`
              : `Cash unavailable at ${state.trip.airportCode}`
          }</div>
          <p class="muted" style="margin:6px 0 0;">${
            lang === 'zh'
              ? '請改用方案 A（信用卡／PIE Wallet）或從支援該平台機台之機場離境。'
              : 'Use Option A (Card / Wallet) or depart from a supported airport.'
          }</p>
        `
        }
      </div>
    </div>
  `;
}

function renderStoreDirectoryTable(lang) {
  const q = ui.storeSearch.trim().toLowerCase();
  const rows = STORE_PRESETS.filter((s) => {
    if (!q) return true;
    return (
      s.name.zh.toLowerCase().includes(q) ||
      s.name.en.toLowerCase().includes(q) ||
      s.category.zh.toLowerCase().includes(q) ||
      PLATFORMS[s.platformId].shortName.toLowerCase().includes(q)
    );
  });

  return `
    <table>
      <thead>
        <tr>
          <th>${lang === 'zh' ? '店家' : 'Store'}</th>
          <th>${lang === 'zh' ? '類別' : 'Category'}</th>
          <th>${lang === 'zh' ? '退稅平台' : 'Platform'}</th>
          <th>${lang === 'zh' ? '店家基本費率' : 'Base Fee'}</th>
          <th>${lang === 'zh' ? '優惠券 / 實務備註' : 'Coupon & Tip'}</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (s) => `
          <tr>
            <td><strong>${escapeHtml(pick(lang, s.name))}</strong></td>
            <td>${escapeHtml(pick(lang, s.category))}</td>
            <td><span class="badge badge-indigo">${escapeHtml(PLATFORMS[s.platformId].shortName)}</span></td>
            <td class="num">${s.defaultFeePct}%</td>
            <td>${escapeHtml(pick(lang, s.couponHint))}</td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
}

function renderFaq() {
  const lang = state.lang;
  const cats = [
    { id: 'all', label: { zh: '全部', en: 'All' } },
    { id: 'airport', label: { zh: '機場 & 海關', en: 'Airport & Customs' } },
    { id: 'platform', label: { zh: '平台操作', en: 'Platforms' } },
    { id: 'card', label: { zh: '信用卡 & DCC', en: 'Cards & DCC' } },
    { id: 'security', label: { zh: 'CVV 資安', en: 'CVV & Safety' } },
    { id: 'rules', label: { zh: '新制規定', en: '2026 Rules' } },
  ];

  return `
    <div class="page-header">
      <div>
        <h2 class="page-title">${escapeHtml(t(lang, 'faqTitle'))}</h2>
        <p class="page-subtitle">${
          lang === 'zh'
            ? '整理自實戰攻略中最容易踩雷與卡關的情境解答'
            : 'Practical answers to common Nov 2026 Japan tax-free pitfalls'
        }</p>
      </div>
    </div>

    <div class="card">
      <input id="faqSearchInput" class="input" type="search" placeholder="${escapeHtml(
        t(lang, 'searchFaqPlaceholder')
      )}" value="${escapeHtml(ui.faqSearch)}" style="margin-bottom:10px;" />
      <div class="chip-row">
        ${cats
          .map(
            (c) => `
          <button type="button" class="chip ${ui.faqCategory === c.id ? 'active' : ''}" data-faq-cat="${c.id}">
            ${escapeHtml(pick(lang, c.label))}
          </button>
        `
          )
          .join('')}
      </div>
    </div>

    <div id="faqListMount">
      ${renderFaqItems(lang)}
    </div>
  `;
}

function renderFaqItems(lang) {
  const q = ui.faqSearch.trim().toLowerCase();
  const list = FAQS.filter((f) => {
    if (ui.faqCategory !== 'all' && f.category !== ui.faqCategory) return false;
    if (!q) return true;
    return (
      f.q.zh.toLowerCase().includes(q) ||
      f.q.en.toLowerCase().includes(q) ||
      f.a.zh.toLowerCase().includes(q) ||
      f.a.en.toLowerCase().includes(q)
    );
  });

  if (!list.length) {
    return `<div class="empty-state"><p class="muted">${
      lang === 'zh' ? '沒有符合關鍵字的 FAQ，試試清除搜尋條件。' : 'No matching FAQ items.'
    }</p></div>`;
  }

  return list
    .map(
      (f, idx) => `
    <details class="accordion" ${idx === 0 && !q ? 'open' : ''}>
      <summary>
        <span>${escapeHtml(pick(lang, f.q))}</span>
        <span aria-hidden="true">▾</span>
      </summary>
      <div class="accordion-body">${escapeHtml(pick(lang, f.a))}</div>
    </details>
  `
    )
    .join('');
}

function render() {
  renderChrome();
  const main = document.getElementById('mainContent');
  if (!main) return;

  switch (state.activeTab) {
    case 'receipts':
      main.innerHTML = renderReceipts();
      break;
    case 'guide':
      main.innerHTML = renderGuide();
      break;
    case 'calc':
      main.innerHTML = renderCalcCompare();
      break;
    case 'faq':
      main.innerHTML = renderFaq();
      break;
    default:
      main.innerHTML = renderDashboard();
      break;
  }

  let modal = document.getElementById('photoModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'photoModal';
    modal.className = 'photo-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    document.body.appendChild(modal);
  }
  if (ui.lightboxPhoto && ui.lightboxPhoto.src) {
    modal.hidden = false;
    modal.innerHTML = `
      <div class="photo-modal-backdrop" data-action="close-photo-modal"></div>
      <div class="photo-modal-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
          <strong style="color:var(--indigo);">${escapeHtml(ui.lightboxPhoto.title || '')}</strong>
          <button type="button" class="btn btn-outline btn-xs" data-action="close-photo-modal" aria-label="Close">✕</button>
        </div>
        <img class="photo-modal-img" src="${escapeHtml(ui.lightboxPhoto.src)}" alt="Saved receipt photo" />
      </div>
    `;
  } else {
    modal.hidden = true;
    modal.innerHTML = '';
  }
}

// Event Wiring (Delegated for clean, leak-free updates)
function handleGlobalClick(e) {
  const targetEl = e.target instanceof Element ? e.target : e.target?.parentElement;
  if (!targetEl) return;
  const tabBtn = targetEl.closest('[data-tab]');
  if (tabBtn) {
    state.activeTab = tabBtn.getAttribute('data-tab');
    persistAndRender();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const actionEl = targetEl.closest('[data-action]');
  if (actionEl) {
    const action = actionEl.getAttribute('data-action');
    if (action === 'load-demo') {
      state = createDemoState(state);
      persistAndRender();
      showToast(state.lang === 'zh' ? '已載入東京示範行程（4 筆單據）' : 'Loaded Tokyo Demo Trip (4 slips)');
      return;
    }
    if (action === 'go-add-receipt') {
      state.activeTab = 'receipts';
      ui.receiptFormOpen = true;
      ui.editingReceiptId = null;
      ui.formDraft = getDefaultDraft();
      persistAndRender();
      return;
    }
    if (action === 'open-new-receipt') {
      ui.receiptFormOpen = true;
      ui.editingReceiptId = null;
      ui.formDraft = getDefaultDraft();
      render();
      return;
    }
    if (action === 'close-receipt-form') {
      ui.receiptFormOpen = false;
      ui.editingReceiptId = null;
      ui.formDraft = null;
      ui.scanStatus = null;
      render();
      return;
    }
    if (action === 'remove-receipt-photo' && ui.formDraft) {
      syncDraftFromForm();
      ui.formDraft.photoDataUrl = '';
      ui.formDraft.photoSizeKB = 0;
      ui.scanStatus = null;
      render();
      return;
    }
    if (action === 'rescan-ocr' && ui.formDraft?.photoDataUrl) {
      runOcrOnDraft();
      return;
    }
    if (action === 'preview-draft-photo' && ui.formDraft?.photoDataUrl) {
      ui.lightboxPhoto = {
        src: ui.formDraft.photoDataUrl,
        title: ui.formDraft.storeName || t(state.lang, 'viewPhotoBtn'),
      };
      render();
      return;
    }
    if (action === 'close-photo-modal') {
      ui.lightboxPhoto = null;
      render();
      return;
    }
    if (action === 'toggle-guide-mode') {
      ui.guideShowAll = !ui.guideShowAll;
      render();
      return;
    }
    if (action === 'reset-checklist') {
      state.checklistDone = {};
      persistAndRender();
      showToast(state.lang === 'zh' ? '已重設檢查清單' : 'Checklist reset');
      return;
    }
    if (action === 'filter-platform-go') {
      state.activeTab = 'receipts';
      ui.filterPlatform = actionEl.getAttribute('data-platform') || 'all';
      ui.filterStatus = 'all';
      persistAndRender();
      return;
    }
  }

  const presetBtn = targetEl.closest('[data-preset]');
  if (presetBtn) {
    const preset = STORE_PRESETS.find((p) => p.id === presetBtn.getAttribute('data-preset'));
    if (preset) {
      ui.formDraft = {
        ...(ui.formDraft || getDefaultDraft()),
        storeName: pick(state.lang, preset.name),
        platformId: preset.platformId,
        storeFeePct: preset.defaultFeePct,
        payoutMethod:
          preset.platformId === 'pievat'
            ? 'pie_wallet'
            : state.trip.preferredPayout === 'cash'
            ? 'cash_airport'
            : 'card',
      };
      render();
    }
    return;
  }

  const filterPlat = targetEl.closest('[data-filter-platform]');
  if (filterPlat) {
    ui.filterPlatform = filterPlat.getAttribute('data-filter-platform');
    render();
    return;
  }

  const filterStat = targetEl.closest('[data-filter-status]');
  if (filterStat) {
    ui.filterStatus = filterStat.getAttribute('data-filter-status');
    render();
    return;
  }

  const setStatusBtn = targetEl.closest('[data-set-receipt-status]');
  if (setStatusBtn) {
    const id = setStatusBtn.getAttribute('data-set-receipt-status');
    const nextStatus = setStatusBtn.getAttribute('data-status');
    const r = state.receipts.find((item) => item.id === id);
    if (r && STATUS_ORDER.includes(nextStatus) && r.status !== nextStatus) {
      r.status = nextStatus;
      persistAndRender();
      showToast(t(state.lang, 'statusLabels')[r.status]);
    }
    return;
  }

  const revBtn = targetEl.closest('[data-revert-receipt]');
  if (revBtn) {
    const id = revBtn.getAttribute('data-revert-receipt');
    const r = state.receipts.find((item) => item.id === id);
    if (r) {
      const nextStatus = stepReceiptStatus(r.status, -1);
      if (nextStatus !== r.status) {
        r.status = nextStatus;
        persistAndRender();
        showToast(t(state.lang, 'statusLabels')[r.status]);
      }
    }
    return;
  }

  const advBtn = targetEl.closest('[data-advance-receipt]');
  if (advBtn) {
    const id = advBtn.getAttribute('data-advance-receipt');
    const r = state.receipts.find((item) => item.id === id);
    if (r) {
      const nextStatus = stepReceiptStatus(r.status, 1);
      if (nextStatus !== r.status) {
        r.status = nextStatus;
        persistAndRender();
        showToast(t(state.lang, 'statusLabels')[r.status]);
      }
    }
    return;
  }

  const guidePhaseBtn = targetEl.closest('[data-guide-phase]');
  if (guidePhaseBtn && !guidePhaseBtn.disabled) {
    const idx = Number(guidePhaseBtn.getAttribute('data-guide-phase'));
    if (Number.isInteger(idx) && idx >= 0 && idx < GUIDE_PHASES.length) {
      ui.activeGuidePhase = idx;
      ui.guideShowAll = false;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }

  const viewPhotoBtn = targetEl.closest('[data-view-photo]');
  if (viewPhotoBtn) {
    const id = viewPhotoBtn.getAttribute('data-view-photo');
    const r = state.receipts.find((item) => item.id === id);
    if (r?.photoDataUrl) {
      ui.lightboxPhoto = { src: r.photoDataUrl, title: r.storeName };
      render();
    }
    return;
  }

  const editBtn = targetEl.closest('[data-edit-receipt]');
  if (editBtn) {
    const id = editBtn.getAttribute('data-edit-receipt');
    const r = state.receipts.find((item) => item.id === id);
    if (r) {
      ui.receiptFormOpen = true;
      ui.editingReceiptId = id;
      ui.formDraft = { ...r };
      render();
      document.getElementById('receiptFormCard')?.scrollIntoView({ behavior: 'smooth' });
    }
    return;
  }

  const delBtn = targetEl.closest('[data-delete-receipt]');
  if (delBtn) {
    const id = delBtn.getAttribute('data-delete-receipt');
    state.receipts = state.receipts.filter((item) => item.id !== id);
    persistAndRender();
    showToast(state.lang === 'zh' ? '已刪除單據' : 'Receipt deleted');
    return;
  }

  const simBtn = targetEl.closest('[data-sim-light]');
  if (simBtn) {
    ui.customsLight = simBtn.getAttribute('data-sim-light');
    render();
    return;
  }

  const faqCat = targetEl.closest('[data-faq-cat]');
  if (faqCat) {
    ui.faqCategory = faqCat.getAttribute('data-faq-cat');
    render();
  }
}

function syncDraftFromForm() {
  if (!ui.formDraft) return;
  const storeEl = document.getElementById('rfStoreName');
  const platEl = document.getElementById('rfPlatform');
  const dateEl = document.getElementById('rfDate');
  const amtEl = document.getElementById('rfAmount');
  const taxEl = document.getElementById('rfTaxRate');
  const feeEl = document.getElementById('rfFeePct');
  const payEl = document.getElementById('rfPayout');
  const noEl = document.getElementById('rfReceiptNo');
  const notesEl = document.getElementById('rfNotes');
  const statusEl = document.getElementById('rfStatus');

  if (!storeEl) return;
  ui.formDraft = {
    ...(ui.formDraft || {}),
    storeName: storeEl.value,
    platformId: platEl.value,
    purchaseDate: dateEl.value,
    amountIncl: Number(amtEl.value) || 0,
    taxRate: Number(taxEl.value) || 0.1,
    storeFeePct: Number(feeEl.value) || 0,
    payoutMethod: payEl.value,
    receiptNo: noEl.value,
    notes: notesEl.value,
    status: statusEl ? statusEl.value : ui.formDraft?.status || 'purchased',
  };
}

function handleGlobalInput(e) {
  const id = e.target.id;

  // Trip settings live updates without destroying cursor focus on text inputs
  if (id === 'tripNameInput') {
    state.trip.tripName = e.target.value;
    saveState(state);
    return;
  }
  if (id === 'tripFxInput') {
    const v = Number(e.target.value);
    if (v > 0) {
      state.fxRate = v;
      saveState(state);
    }
    return;
  }

  // Receipt form live preview
  if (id && id.startsWith('rf')) {
    syncDraftFromForm();
    const mount = document.getElementById('receiptLivePreview');
    if (mount && ui.formDraft) {
      const preview = calculateRefund({
        amountIncl: ui.formDraft.amountIncl,
        taxRate: ui.formDraft.taxRate,
        platformId: ui.formDraft.platformId,
        storeFeePct: ui.formDraft.storeFeePct,
        payoutMethod: ui.formDraft.payoutMethod,
        airportCode: state.trip.airportCode,
      });
      mount.innerHTML = renderReceiptPreviewInner(preview, ui.formDraft, state.lang);
    }
    return;
  }

  // Calculator live inputs
  if (id === 'calcAmountInput' || id === 'calcFeeInput') {
    if (id === 'calcAmountInput') ui.calcAmount = Math.max(0, Number(e.target.value) || 0);
    if (id === 'calcFeeInput') ui.calcFeePct = Math.max(0, Number(e.target.value) || 0);
    const mount = document.getElementById('calcResultsMount');
    if (mount) {
      const cardCalc = calculateRefund({
        amountIncl: ui.calcAmount,
        taxRate: ui.calcTaxRate,
        platformId: ui.calcPlatform,
        storeFeePct: ui.calcFeePct,
        payoutMethod: ui.calcPlatform === 'pievat' ? 'pie_wallet' : 'card',
        airportCode: state.trip.airportCode,
      });
      const cashCalc = calculateRefund({
        amountIncl: ui.calcAmount,
        taxRate: ui.calcTaxRate,
        platformId: ui.calcPlatform,
        storeFeePct: ui.calcFeePct,
        payoutMethod: 'cash_airport',
        airportCode: state.trip.airportCode,
      });
      mount.innerHTML = renderCalcResultsGrid(cardCalc, cashCalc, state.lang);
    }
    return;
  }

  if (id === 'storeSearchInput') {
    ui.storeSearch = e.target.value;
    const mount = document.getElementById('storeDirectoryMount');
    if (mount) mount.innerHTML = renderStoreDirectoryTable(state.lang);
    return;
  }

  if (id === 'faqSearchInput') {
    ui.faqSearch = e.target.value;
    const mount = document.getElementById('faqListMount');
    if (mount) mount.innerHTML = renderFaqItems(state.lang);
  }
}

function handleGlobalChange(e) {
  const target = e.target;
  const id = target.id;

  if (id === 'tripAirportSelect') {
    state.trip.airportCode = target.value;
    persistAndRender();
    return;
  }
  if (id === 'tripDepartureInput') {
    state.trip.departureDate = target.value;
    persistAndRender();
    return;
  }
  if (id === 'tripPayoutSelect') {
    state.trip.preferredPayout = target.value;
    persistAndRender();
    return;
  }
  if (id === 'tripFxInput') {
    persistAndRender();
    return;
  }
  if (id === 'noCreditCardCheck') {
    state.trip.noCreditCard = target.checked;
    persistAndRender();
    return;
  }

  const cardId = target.getAttribute('data-card-toggle');
  if (cardId) {
    const next = new Set(state.trip.heldCards);
    if (target.checked) next.add(cardId);
    else next.delete(cardId);
    state.trip.heldCards = [...next];
    persistAndRender();
    return;
  }

  const checkId = target.getAttribute('data-check-item');
  if (checkId) {
    state.checklistDone[checkId] = target.checked;
    persistAndRender();
    return;
  }

  if (id === 'calcPlatformSelect') {
    ui.calcPlatform = target.value;
    render();
    return;
  }
  if (id === 'calcTaxSelect') {
    ui.calcTaxRate = Number(target.value);
    render();
    return;
  }
  if (id === 'rfCameraInput' || id === 'rfGalleryInput') {
    const file = target.files?.[0];
    target.value = '';
    if (file) handleReceiptImageSelected(file);
  }
}

function handleGlobalSubmit(e) {
  if (e.target.id !== 'receiptForm') return;
  e.preventDefault();
  syncDraftFromForm();
  const d = ui.formDraft;
  if (!d || !d.storeName.trim()) return;

  if (ui.editingReceiptId) {
    state.receipts = state.receipts.map((r) =>
      r.id === ui.editingReceiptId ? { ...r, ...d, storeName: d.storeName.trim() } : r
    );
    showToast(state.lang === 'zh' ? '已更新退稅單據' : 'Receipt updated');
  } else {
    state.receipts.unshift({
      id: `rcp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...d,
      storeName: d.storeName.trim(),
      status: 'purchased',
    });
    showToast(state.lang === 'zh' ? '已新增退稅單據' : 'Receipt added');
  }

  ui.receiptFormOpen = false;
  ui.editingReceiptId = null;
  ui.formDraft = null;
  ui.scanStatus = null;
  persistAndRender();
}

function initStaticControls() {
  const toggleLang = () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    persistAndRender();
  };
  document.getElementById('btnLang').addEventListener('click', toggleLang);
  document.getElementById('btnLangMobile').addEventListener('click', toggleLang);

  const loadDemo = () => {
    state = createDemoState(state);
    persistAndRender();
    showToast(state.lang === 'zh' ? '已載入示範行程' : 'Demo trip loaded');
  };
  document.getElementById('btnDemo').addEventListener('click', loadDemo);
  document.getElementById('btnDemoMobile').addEventListener('click', loadDemo);

  document.getElementById('btnReset').addEventListener('click', () => {
    const fresh = createDefaultState();
    fresh.lang = state.lang;
    state = fresh;
    ui.receiptFormOpen = false;
    persistAndRender();
    showToast(state.lang === 'zh' ? '已清空所有行程資料' : 'All data cleared');
  });

  document.getElementById('btnExport').addEventListener('click', () => {
    const payload = JSON.stringify(
      {
        trip: state.trip,
        receipts: state.receipts,
        checklistDone: state.checklistDone,
        fxRate: state.fxRate,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `japan-tax-refund-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(state.lang === 'zh' ? '已匯出 JSON 備份' : 'Backup JSON exported');
  });

  document.getElementById('importFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const valid = validateImportedPayload(JSON.parse(text));
      state = { ...state, ...valid };
      persistAndRender();
      showToast(state.lang === 'zh' ? '已成功匯入備份' : 'Backup imported');
    } catch (err) {
      showToast(state.lang === 'zh' ? `匯入失敗：${err.message}` : `Import failed: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  });

  document.addEventListener('click', handleGlobalClick);
  document.addEventListener('input', handleGlobalInput);
  document.addEventListener('change', handleGlobalChange);
  document.addEventListener('submit', handleGlobalSubmit);
}

async function applyParsedReceipt(rawText, qrUrl) {
  const parsed = parseReceiptText(rawText, qrUrl, state.lang);
  const current = ui.formDraft || getDefaultDraft();
  ui.formDraft = {
    ...current,
    storeName: parsed.storeName || current.storeName,
    platformId: parsed.platformId || current.platformId,
    storeFeePct: parsed.storePresetId ? parsed.storeFeePct : current.storeFeePct,
    amountIncl: parsed.amountIncl > 0 ? parsed.amountIncl : current.amountIncl,
    purchaseDate: parsed.purchaseDate || current.purchaseDate,
    taxRate: parsed.taxRate || current.taxRate,
    receiptNo: parsed.receiptNo || current.receiptNo,
    qrUrl: parsed.qrUrl || current.qrUrl || '',
    payoutMethod:
      parsed.platformId === 'pievat'
        ? 'pie_wallet'
        : current.payoutMethod,
  };
  const summaryParts = [];
  if (ui.formDraft.storeName) summaryParts.push(ui.formDraft.storeName);
  if (parsed.amountIncl > 0) summaryParts.push(fmtJpy(parsed.amountIncl));
  if (parsed.purchaseDate) summaryParts.push(parsed.purchaseDate);
  ui.scanStatus = {
    tone: 'success',
    msg:
      t(state.lang, 'scanAutoFillDone') +
      (summaryParts.length ? ' — ' + summaryParts.join(' • ') : ''),
  };
  render();
}

async function runOcrOnDraft() {
  if (!ui.formDraft?.photoDataUrl) return;
  syncDraftFromForm();
  ui.scanStatus = { tone: 'info', msg: t(state.lang, 'scanOcrRunning') + ' (0%)…' };
  render();
  try {
    const text = await recognizeReceiptOcr(ui.formDraft.photoDataUrl, (pct) => {
      ui.scanStatus = { tone: 'info', msg: t(state.lang, 'scanOcrRunning') + ' (' + pct + '%)…' };
      const box = document.querySelector('#receiptFormCard .scan-box .alert-body');
      if (box) box.textContent = ui.scanStatus.msg;
    });
    await applyParsedReceipt(text, ui.formDraft.qrUrl || '');
  } catch {
    ui.scanStatus = { tone: 'warn', msg: t(state.lang, 'scanOcrOffline') };
    render();
  }
}

async function handleReceiptImageSelected(file) {
  syncDraftFromForm();
  ui.scanStatus = { tone: 'info', msg: t(state.lang, 'scanReadingImg') };
  render();
  try {
    const { dataUrl, canvas, sizeKB } = await compressReceiptImage(file);
    ui.formDraft = {
      ...(ui.formDraft || getDefaultDraft()),
      photoDataUrl: dataUrl,
      photoSizeKB: sizeKB,
    };
    ui.scanStatus = { tone: 'info', msg: t(state.lang, 'scanQrChecking') };
    render();

    const qrRaw = await detectQrFromCanvas(canvas);
    const safeQr = isSafeHttpUrl(qrRaw) ? qrRaw : '';
    if (safeQr) {
      ui.formDraft.qrUrl = safeQr;
    }

    await runOcrOnDraft();
  } catch (err) {
    ui.scanStatus = { tone: 'error', msg: err?.message || 'Image load failed' };
    render();
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.lightboxPhoto) {
    ui.lightboxPhoto = null;
    render();
  }
});

initStaticControls();
render();
