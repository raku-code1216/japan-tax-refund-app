export const STATUS_ORDER = ['purchased', 'registered', 'customs_cleared', 'refunded'];

import {
  AIRPORTS,
  EXPORT_WINDOW_DAYS,
  PLATFORMS,
  TAX_FREE_THRESHOLD_JPY,
} from './data/domain.js';

/**
 * Determine which airport cash kiosk system can dispense cash for a platform at an airport.
 * @returns {'Cash Japan' | 'Self Tax Refund' | null}
 */
export function resolveCashKiosk(platformId, airportCode) {
  const platform = PLATFORMS[platformId];
  const airport = AIRPORTS[airportCode];
  if (!platform || !airport) return null;

  // Prefer Self Tax Refund when both exist (NRT) for J-TaxRefund/JPrefund since its 1.1% fee on pre-tax
  // is generally gentler than Cash Japan's ~10% of tax, unless only Cash Japan is supported (Global Blue).
  if (platform.supportsSelfTaxRefund && airport.selfTaxRefund) {
    return 'Self Tax Refund';
  }
  if (platform.supportsCashJapan && airport.cashJapan) {
    return 'Cash Japan';
  }
  return null;
}

/**
 * Calculate two-layer refund breakdown under Japan Nov 2026 tax-refund rules.
 */
export function calculateRefund({
  amountIncl = 0,
  taxRate = 0.1,
  platformId = 'jtaxrefund',
  storeFeePct = 0,
  payoutMethod = 'card',
  airportCode = 'NRT',
}) {
  const safeAmount = Math.max(0, Number(amountIncl) || 0);
  const safeRate = Number(taxRate) === 0.08 ? 0.08 : 0.1;
  const safeFeePct = Math.max(0, Math.min(20, Number(storeFeePct) || 0));

  const preTax = Math.round(safeAmount / (1 + safeRate));
  const grossTax = safeAmount - preTax;
  const eligible = preTax >= TAX_FREE_THRESHOLD_JPY;

  if (!eligible || safeAmount === 0) {
    return {
      amountIncl: safeAmount,
      preTax,
      grossTax,
      eligible: false,
      layer1Fee: 0,
      layer2Fee: 0,
      netRefund: 0,
      effectiveRatePct: 0,
      kioskSystem: resolveCashKiosk(platformId, airportCode),
      cashSupported: Boolean(resolveCashKiosk(platformId, airportCode)),
    };
  }

  const layer1Fee = Math.round(preTax * (safeFeePct / 100));
  const afterLayer1 = Math.max(0, grossTax - layer1Fee);

  let layer2Fee = 0;
  let kioskSystem = resolveCashKiosk(platformId, airportCode);
  let cashSupported = Boolean(kioskSystem);

  if (payoutMethod === 'cash_airport') {
    if (!cashSupported) {
      return {
        amountIncl: safeAmount,
        preTax,
        grossTax,
        eligible: true,
        layer1Fee,
        layer2Fee: 0,
        netRefund: 0,
        effectiveRatePct: 0,
        kioskSystem: null,
        cashSupported: false,
      };
    }
    if (kioskSystem === 'Cash Japan') {
      // Cash Japan typically charges ~10% of refund tax & truncates coins (< ¥10)
      const rawFee = Math.round(afterLayer1 * 0.1);
      const rawNet = Math.max(0, afterLayer1 - rawFee);
      const roundedNet = Math.floor(rawNet / 10) * 10;
      layer2Fee = Math.max(0, afterLayer1 - roundedNet);
    } else {
      // Self Tax Refund typically charges ~1.1% of pre-tax & truncates coins (< ¥10)
      const rawFee = Math.round(preTax * 0.011);
      const rawNet = Math.max(0, afterLayer1 - rawFee);
      const roundedNet = Math.floor(rawNet / 10) * 10;
      layer2Fee = Math.max(0, afterLayer1 - roundedNet);
    }
  } else if (payoutMethod === 'city_cash') {
    // Global Blue city-center cash (e.g., ~5% of pre-tax or ¥500 min estimate)
    const pctFee = Math.round(preTax * 0.05);
    layer2Fee = Math.min(afterLayer1, Math.max(500, pctFee));
    cashSupported = platformId === 'globalblue';
  } else if (payoutMethod === 'pie_wallet' || platformId === 'pievat') {
    // PIE VAT wallet withdrawal estimate (~1.5% + ¥150)
    layer2Fee = Math.min(afterLayer1, Math.round(preTax * 0.015) + 150);
  }

  const netRefund = Math.max(0, afterLayer1 - layer2Fee);
  const effectiveRatePct = safeAmount > 0 ? Number(((netRefund / safeAmount) * 100).toFixed(2)) : 0;

  return {
    amountIncl: safeAmount,
    preTax,
    grossTax,
    eligible: true,
    layer1Fee,
    layer2Fee,
    netRefund,
    effectiveRatePct,
    kioskSystem,
    cashSupported,
  };
}

/**
 * Compute days between YYYY-MM-DD strings (dateB - dateA).
 */
export function daysBetween(dateStrA, dateStrB) {
  if (!dateStrA || !dateStrB) return null;
  const a = new Date(`${dateStrA}T00:00:00Z`);
  const b = new Date(`${dateStrB}T00:00:00Z`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Generate smart, actionable conflict and pitfall alerts for the user's trip & receipts.
 * Each alert returns { id, severity: 'error' | 'warn' | 'info', title: {zh,en}, body: {zh,en}, receiptId? }
 */
export function analyzeTripAlerts(trip, receipts = []) {
  const alerts = [];
  const airport = AIRPORTS[trip?.airportCode] || AIRPORTS.NRT;
  const heldCards = Array.isArray(trip?.heldCards) ? trip.heldCards : [];
  const hasJcb = heldCards.includes('jcb');
  const onlyVisa = heldCards.length === 1 && heldCards[0] === 'visa';

  if (trip?.noCreditCard) {
    alerts.push({
      id: 'alert-no-card',
      severity: 'warn',
      title: {
        zh: '無本人信用卡警示：注意姓名相符與現金機台限制',
        en: 'No Personal Credit Card: Watch Name-Match & Cash Rules',
      },
      body: {
        zh: '退稅卡須與護照本人完全同名！建議集中使用有卡同行親友的護照結帳；若已用無卡者護照結帳，請於支援機場領現（注意：PIE VAT 完全不支援領現，羽田／那霸無法領 Global Blue 現金）。',
        en: 'Refund cards MUST match the passport name. Consolidate onto a cardholder’s passport at checkout, or use supported airport cash kiosks (unavailable for PIE VAT or Global Blue at HND/OKA).',
      },
    });
  }

  if (onlyVisa) {
    alerts.push({
      id: 'alert-visa-only',
      severity: 'info',
      title: {
        zh: '僅持有 Visa 卡提醒：小額刷退與跨國手續費風險',
        en: 'Visa-Only Tip: Foreign Refund Fee Friction',
      },
      body: {
        zh: '部分發卡行對 Visa 海外刷退不退還 1.5% 國外交易手續費，且小額退款匯損較明顯；若有 Mastercard 或 JCB 卡建議優先綁定。',
        en: 'Some issuers do not refund the 1.5% FX fee on Visa credits. Prefer Mastercard or JCB if available.',
      },
    });
  }

  for (const r of receipts) {
    const calc = calculateRefund({
      amountIncl: r.amountIncl,
      taxRate: r.taxRate,
      platformId: r.platformId,
      storeFeePct: r.storeFeePct,
      payoutMethod: r.payoutMethod,
      airportCode: airport.code,
    });

    // 1. Below ¥5,000 pre-tax threshold
    if (!calc.eligible) {
      alerts.push({
        id: `alert-min-${r.id}`,
        severity: 'error',
        receiptId: r.id,
        title: {
          zh: `【未達免稅門檻】${r.storeName}`,
          en: `[Below ¥5,000 Minimum] ${r.storeName}`,
        },
        body: {
          zh: `此筆未稅金額僅 ¥${calc.preTax.toLocaleString()}，未達同店同日未稅滿 ¥5,000 的退稅資格。`,
          en: `Pre-tax spend is ¥${calc.preTax.toLocaleString()}, below the ¥5,000 same-day store minimum.`,
        },
      });
    }

    // 2. PIE VAT set to airport cash (never supported)
    if (r.platformId === 'pievat' && r.payoutMethod === 'cash_airport') {
      alerts.push({
        id: `alert-pie-cash-${r.id}`,
        severity: 'error',
        receiptId: r.id,
        title: {
          zh: `【退稅方式衝突】${r.storeName} (PIE VAT) 不支援機場領現金！`,
          en: `[Conflict] ${r.storeName} (PIE VAT) has NO airport cash kiosks!`,
        },
        body: {
          zh: 'PIE VAT 完全無法在任何日本機場現金機台領現。請改為「PIE Wallet 錢包提領」，並務必下載 PIE VAT App 綁定收款方式。',
          en: 'PIE VAT does not support any airport cash kiosks. Switch to PIE Wallet and register inside the PIE VAT App.',
        },
      });
    } else if (r.payoutMethod === 'cash_airport' && !calc.cashSupported) {
      // 3. Airport + platform cash conflict (e.g., Global Blue at HND/OKA, or OTHER airport)
      alerts.push({
        id: `alert-airport-cash-${r.id}`,
        severity: 'error',
        receiptId: r.id,
        title: {
          zh: `【機場機台不相容】${r.storeName} 在 ${airport.code} 無法領現金！`,
          en: `[Airport Conflict] ${r.storeName} cannot dispense cash at ${airport.code}!`,
        },
        body: {
          zh:
            r.platformId === 'globalblue'
              ? `${airport.name.zh}沒有「Cash Japan」機台，無法領取 Global Blue 現金！請將此單據改為「信用卡退刷」（建議綁 JCB 卡避開 DCC 匯差）。`
              : `${airport.name.zh}無自動退稅現金機台，請改為「信用卡退刷」並於離境前完成線上綁定。`,
          en:
            r.platformId === 'globalblue'
              ? `${airport.name.en} lacks Cash Japan kiosks for Global Blue! Switch this slip to Credit Card Refund (preferably JCB to avoid DCC).`
              : `${airport.name.en} has no cash refund kiosks. Switch to Credit Card Refund and bind online before departure.`,
        },
      });
    }

    // 4. Global Blue card refund without JCB card -> DCC warning
    if (r.platformId === 'globalblue' && r.payoutMethod === 'card' && !hasJcb && !trip?.noCreditCard) {
      alerts.push({
        id: `alert-gb-dcc-${r.id}`,
        severity: 'warn',
        receiptId: r.id,
        title: {
          zh: `【Global Blue DCC 匯差提醒】${r.storeName}`,
          en: `[Global Blue DCC Trap] ${r.storeName}`,
        },
        body: {
          zh: '你目前未勾選持有 JCB 卡。Global Blue 退至 Visa/Mastercard 極易被強制以港幣 DCC 結算而損失 3%～5% 匯差；建議改綁 JCB 卡，或在支援機場（非羽田／那霸）改領現金。',
          en: 'You have not selected a JCB card. Global Blue refunds to Visa/Mastercard often trigger poor DCC conversion. Bind JCB or claim cash at Cash Japan airports.',
        },
      });
    }

    // 5. Global Blue city cash reminder
    if (r.platformId === 'globalblue' && r.payoutMethod === 'city_cash' && r.status !== 'customs_cleared' && r.status !== 'refunded') {
      alerts.push({
        id: `alert-city-cash-${r.id}`,
        severity: 'warn',
        receiptId: r.id,
        title: {
          zh: `【市區領現必過海關】${r.storeName}`,
          en: `[City Cash Customs Rule] ${r.storeName}`,
        },
        body: {
          zh: '即使已在市區櫃台提前領現，離境時仍必須通過機場海關查驗亮綠燈，否則退稅款將直接從擔保信用卡扣回並加收違約金！',
          en: 'Even after city-center cash pickup, you MUST clear airport customs before departure or your guarantee card will be charged back!',
        },
      });
    }

    // 6. 90-day export window check
    const span = daysBetween(r.purchaseDate, trip?.departureDate);
    if (span !== null && span > EXPORT_WINDOW_DAYS) {
      alerts.push({
        id: `alert-90d-${r.id}`,
        severity: 'error',
        receiptId: r.id,
        title: {
          zh: `【超過 90 天攜出期限】${r.storeName}`,
          en: `[Exceeds 90-Day Export Limit] ${r.storeName}`,
        },
        body: {
          zh: `購買日 (${r.purchaseDate}) 與離境日 (${trip.departureDate}) 相距 ${span} 天，已超過新制 90 天內攜出日本之規定。`,
          en: `Purchase (${r.purchaseDate}) to departure (${trip.departureDate}) is ${span} days, exceeding the 90-day export limit.`,
        },
      });
    }

    // 7. PIE VAT manual withdrawal reminder after customs
    if (r.platformId === 'pievat' && r.status === 'customs_cleared') {
      alerts.push({
        id: `alert-pie-withdraw-${r.id}`,
        severity: 'info',
        receiptId: r.id,
        title: {
          zh: `【別忘記手動提領】${r.storeName} (PIE VAT)`,
          en: `[Manual Withdraw Needed] ${r.storeName} (PIE VAT)`,
        },
        body: {
          zh: '海關已亮綠燈，但 PIE VAT 不會自動轉帳！請開啟 PIE VAT App 進入「PIE Wallet」手動點擊提領。',
          en: 'Customs cleared, but PIE VAT requires you to open PIE Wallet in the App and tap Withdraw manually.',
        },
      });
    }

    // 8. Unregistered card/PIE VAT slip reminder
    if (r.status === 'purchased' && (r.payoutMethod === 'card' || r.platformId === 'pievat')) {
      alerts.push({
        id: `alert-unreg-${r.id}`,
        severity: 'info',
        receiptId: r.id,
        title: {
          zh: `【待線上登錄】${r.storeName}`,
          en: `[Registration Pending] ${r.storeName}`,
        },
        body: {
          zh:
            r.platformId === 'pievat'
              ? '請盡快打開 PIE VAT App 掃描此單據並綁定收款方式。'
              : `此筆設定為退至信用卡，記得掃描單據 QR 進入 ${PLATFORMS[r.platformId]?.shortName} 完成帳號與卡片綁定。`,
          en:
            r.platformId === 'pievat'
              ? 'Scan this receipt in the PIE VAT App and bind your payout method soon.'
              : `Register this slip on ${PLATFORMS[r.platformId]?.shortName} and bind your passport-matched card.`,
        },
      });
    }
  }

  return alerts;
}

/**
 * Tailored next-action message for an individual receipt card.
 */
export function getReceiptNextStep(receipt, airportCode, lang = 'zh') {
  const calc = calculateRefund({
    amountIncl: receipt.amountIncl,
    taxRate: receipt.taxRate,
    platformId: receipt.platformId,
    storeFeePct: receipt.storeFeePct,
    payoutMethod: receipt.payoutMethod,
    airportCode,
  });
  const airport = AIRPORTS[airportCode] || AIRPORTS.NRT;
  const isZh = lang === 'zh';

  if (!calc.eligible) {
    return isZh
      ? '未稅未滿 ¥5,000，不符合退稅資格（僅供記帳參考）。'
      : 'Pre-tax spend under ¥5,000; ineligible for tax refund.';
  }
  if (receipt.payoutMethod === 'cash_airport' && !calc.cashSupported) {
    return isZh
      ? `⚠️ ${airport.code} 無法領此平台現金，請點擊「編輯」改為信用卡／錢包退稅！`
      : `⚠️ ${airport.code} does not support cash for this platform. Edit to Card/Wallet payout!`;
  }

  switch (receipt.status) {
    case 'purchased':
      if (receipt.payoutMethod === 'cash_airport' && receipt.platformId === 'jtaxrefund') {
        return isZh
          ? `可走佛系領現（保留紙本收據），或掃 QR 改綁信用卡；離境時先過海關再至 ${calc.kioskSystem} 機台領鈔。`
          : `Keep paper slip for ${calc.kioskSystem} cash pickup, or scan QR to bind a card.`;
      }
      if (receipt.platformId === 'jprefund' && receipt.payoutMethod === 'cash_airport') {
        return isZh
          ? '建議掃描單據 QR 進入 jprefund.com，確認設定為「Cash at Airport」。'
          : 'Scan QR on jprefund.com and confirm payout is set to "Cash at Airport".';
      }
      if (receipt.platformId === 'pievat') {
        return isZh
          ? '打開 PIE VAT App 掃描單據 QR Code 並完成信用卡／錢包綁定。'
          : 'Open PIE VAT App, scan the slip QR, and bind your payout method.';
      }
      return isZh
        ? `掃描收據 QR 進入 ${PLATFORMS[receipt.platformId]?.shortName} 完成護照與信用卡綁定。`
        : `Scan slip QR on ${PLATFORMS[receipt.platformId]?.shortName} and bind your card.`;

    case 'registered':
      return isZh
        ? `離境當天【託運行李前】先透過 ${airport.vjwWifi ? 'VJW 專用 Wi-Fi 或 ' : ''}海關 KIOSK 刷護照取得綠燈！`
        : `On departure day, clear customs ${airport.vjwWifi ? 'via VJW Wi-Fi or ' : 'at '}KIOSK BEFORE dropping bags!`;

    case 'customs_cleared':
      if (receipt.payoutMethod === 'cash_airport') {
        return isZh
          ? `過隨身安檢後，至管制區內「${calc.kioskSystem}」機台刷護照領取日圓現鈔。`
          : `After security, scan passport at "${calc.kioskSystem}" airside kiosk to collect JPY cash.`;
      }
      if (receipt.platformId === 'pievat') {
        return isZh
          ? '立即打開 PIE VAT App 進入「PIE Wallet」手動點擊提領（Withdraw Refund）！'
          : 'Open PIE VAT App → PIE Wallet and tap Withdraw Refund manually!';
      }
      return isZh
        ? `海關已確認！靜待信用卡入帳（約 ${PLATFORMS[receipt.platformId]?.typicalRefundDays.zh}），保留單據至入帳。`
        : `Customs cleared! Wait for card credit (${PLATFORMS[receipt.platformId]?.typicalRefundDays.en}).`;

    case 'refunded':
      return isZh ? '✅ 此筆已完成退稅結案！' : '✅ Refund completed and reconciled!';

    default:
      return '';
  }
}


/**
 * Move a receipt status forward (+1) or backward (-1), clamped cleanly to STATUS_ORDER bounds.
 */
export function stepReceiptStatus(currentStatus, delta) {
  const idx = STATUS_ORDER.indexOf(currentStatus);
  const safeIdx = idx === -1 ? 0 : idx;
  const nextIdx = Math.max(0, Math.min(STATUS_ORDER.length - 1, safeIdx + delta));
  return STATUS_ORDER[nextIdx];
}

/**
 * Structured, crystal-clear step details for each receipt card.
 */
export function getReceiptStepDetail(receipt, airportCode, lang = 'zh') {
  const calc = calculateRefund({
    amountIncl: receipt.amountIncl,
    taxRate: receipt.taxRate,
    platformId: receipt.platformId,
    storeFeePct: receipt.storeFeePct,
    payoutMethod: receipt.payoutMethod,
    airportCode,
  });
  const airport = AIRPORTS[airportCode] || AIRPORTS.NRT;
  const platform = PLATFORMS[receipt.platformId] || PLATFORMS.jtaxrefund;
  const isZh = lang === 'zh';
  const idx = Math.max(0, STATUS_ORDER.indexOf(receipt.status));
  const stepNumber = idx + 1;
  const totalSteps = STATUS_ORDER.length;
  const action = getReceiptNextStep(receipt, airportCode, lang);
  let title = '';
  let caution = '';
  let nextPreview = '';

  if (!calc.eligible) {
    return {
      stepNumber,
      totalSteps,
      title: isZh ? '未達免稅門檻（僅供記帳）' : 'Below ¥5,000 Minimum (Record Only)',
      action,
      caution: isZh
        ? '同一店家同日未稅需滿 ¥5,000（含稅 ¥5,500 / ¥5,400）才能退稅。'
        : 'Same-store same-day pre-tax spend must be ≥ ¥5,000.',
      nextPreview: isZh ? '無須辦理退稅手續' : 'No tax-free procedure needed',
    };
  }

  switch (receipt.status) {
    case 'purchased':
      title = isZh ? '步驟 1／4：已於店內購物，待確認退稅平台登錄' : 'Step 1/4: Purchased — Register or Prep Cash';
      caution =
        receipt.platformId === 'jtaxrefund'
          ? isZh
            ? '若選退信用卡，請留心 J-TaxRefund 信箱收到的登入 ID，切勿重複註冊或按瀏覽器「上一頁」。'
            : 'Check your email for J-TaxRefund Login ID and never tap Browser Back mid-flow.'
          : receipt.platformId === 'pievat'
          ? isZh
            ? 'PIE VAT 強制使用手機 App 掃描單據，不支援任何機場領現！'
            : 'PIE VAT requires its mobile App and has zero airport cash kiosks.'
          : receipt.platformId === 'globalblue'
          ? isZh
            ? '羽田 (HND) 與那霸 (OKA) 無法領 Global Blue 現金；退卡強烈建議綁 JCB 避開 DCC。'
            : 'HND/OKA cannot dispense Global Blue cash; bind JCB for card payout to avoid DCC.'
          : isZh
          ? '若選機場領現，請掃 QR 確認設定為「Cash at Airport」。'
          : 'Confirm "Cash at Airport" via QR if claiming cash.';
      nextPreview = isZh ? '完成平台登錄或準備好紙本收據 → 進入「2. 已登錄平台」' : 'Complete setup → Step 2: Registered';
      break;

    case 'registered':
      title = isZh ? '步驟 2／4：已登錄完成，等待離境當天過海關' : 'Step 2/4: Registered — Clear Customs at Airport';
      caution = isZh
        ? '🚨 絕對先過海關亮綠燈，才能去航空公司託運行李！所有免稅品在出境前皆不得拆封使用。'
        : '🚨 Clear customs BEFORE dropping checked bags! Items must remain unopened in Japan.';
      nextPreview = airport.vjwWifi
        ? isZh
          ? '抵達出發大廳連 Customs_WiFi_For_TaxRefund（或至 KIOSK）亮綠燈 → 進入「3. 海關亮綠燈」'
          : 'Use Customs_WiFi_For_TaxRefund or KIOSK for Green Light → Step 3'
        : isZh
        ? '至實體海關 KIOSK 刷護照亮綠燈 → 進入「3. 海關亮綠燈」'
        : 'Scan passport at customs KIOSK for Green Light → Step 3';
      break;

    case 'customs_cleared':
      title = isZh ? '步驟 3／4：海關已放行，待領取／入帳退稅款' : 'Step 3/4: Customs Cleared — Collect / Track Payout';
      caution =
        receipt.platformId === 'pievat'
          ? isZh
            ? '海關通過後不會自動匯款！請務必打開 PIE VAT App → PIE Wallet 手動點擊「Withdraw Refund」。'
            : 'PIE VAT does not auto-payout! Open PIE Wallet in the App and tap Withdraw Refund.'
          : receipt.payoutMethod === 'cash_airport'
          ? isZh
            ? '請於過隨身安檢後，至管制區內的「' + (calc.kioskSystem || '對應') + '」機台刷護照領現。'
            : 'After security, scan passport at "' + (calc.kioskSystem || 'supported') + '" airside kiosk.'
          : isZh
          ? '保留紙本與電子單據直到信用卡帳單實際入帳（約 ' + platform.typicalRefundDays.zh + '）。'
          : 'Keep slips until card credit posts (' + platform.typicalRefundDays.en + ').';
      nextPreview = isZh ? '確認領現或對帳入帳完成 → 標記為「4. 已領現 / 已入帳」' : 'Verify funds received → Step 4: Refunded';
      break;

    default:
      title = isZh ? '步驟 4／4：退稅已結案' : 'Step 4/4: Refund Completed';
      caution = isZh ? '若發現尚未實際入帳或誤按完成，可隨時點擊「← 返回上一步」修正狀態。' : 'Need to revise? Tap "← Previous Step" anytime.';
      nextPreview = isZh ? '已完成全部流程 🎉' : 'All steps completed 🎉';
      break;
  }
  return { stepNumber, totalSteps, title, action, caution, nextPreview };
}

export function summarizeTrip(trip, receipts = []) {
  let totalSpentIncl = 0;
  let totalPreTax = 0;
  let totalGrossTax = 0;
  let totalEstNet = 0;
  let eligibleCount = 0;
  let customsClearedOrDone = 0;
  let refundedCount = 0;

  for (const r of receipts) {
    const calc = calculateRefund({
      amountIncl: r.amountIncl,
      taxRate: r.taxRate,
      platformId: r.platformId,
      storeFeePct: r.storeFeePct,
      payoutMethod: r.payoutMethod,
      airportCode: trip?.airportCode || 'NRT',
    });
    totalSpentIncl += calc.amountIncl;
    totalPreTax += calc.preTax;
    totalGrossTax += calc.grossTax;
    if (calc.eligible) {
      eligibleCount += 1;
      totalEstNet += calc.netRefund;
      if (r.status === 'customs_cleared' || r.status === 'refunded') {
        customsClearedOrDone += 1;
      }
      if (r.status === 'refunded') {
        refundedCount += 1;
      }
    }
  }

  return {
    totalSpentIncl,
    totalPreTax,
    totalGrossTax,
    totalEstNet,
    eligibleCount,
    totalCount: receipts.length,
    customsClearedOrDone,
    refundedCount,
  };
}
