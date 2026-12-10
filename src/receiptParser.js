import { PLATFORMS, STORE_PRESETS } from './data/domain.js';

const STORE_MATCHERS = [
  { id: 'donki', patterns: [/ドン[・.\s]?キホーテ/i, /don\s*quijote/i, /donki/i, /唐吉訶德/] },
  { id: 'bic', patterns: [/ビックカメラ/i, /bic\s*camera/i] },
  { id: 'matsukiyo', patterns: [/マツモトキヨシ/i, /マツキヨ/, /matsumoto\s*kiyoshi/i, /松本清/] },
  { id: 'sundrug', patterns: [/サンドラッグ/i, /sundrug/i, /ツルハ/i, /tsuruha/i, /鶴羽/] },
  { id: 'uniqlo', patterns: [/ユニクロ/i, /uniqlo/i, /\bgu\b/i, /ジーユー/] },
  { id: 'muji', patterns: [/無印良品/, /\bmuji\b/i, /良品計画/] },
  { id: 'yodobashi', patterns: [/ヨドバシ/i, /yodobashi/i, /友都八喜/] },
  { id: 'dept', patterns: [/高島屋/, /takashimaya/i, /大丸/, /daimaru/i, /松坂屋/, /伊勢丹/, /isetan/i, /三越/, /mitsukoshi/i] },
  { id: 'sugi', patterns: [/スギ薬局/, /\bsugi\b/i] },
  { id: 'akachan', patterns: [/アカチャンホンポ/, /akachan\s*honpo/i, /阿卡將/] },
  { id: '3coins', patterns: [/3coins/i, /コスモス/, /cosmos/i, /しまむら/, /shimamura/i] },
  { id: 'mitsui', patterns: [/三井アウトレット/, /mitsui\s*outlet/i, /ららぽーと/, /lalaport/i] },
  { id: 'montbell', patterns: [/モンベル/, /mont-?bell/i] },
];

export function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\/[^\s]+$/i.test(url.trim());
}

export function detectPlatformFromUrl(url) {
  if (!isSafeHttpUrl(url)) return null;
  const lower = url.toLowerCase();
  if (lower.includes('j-taxrefund') || lower.includes('jtaxrefund')) return 'jtaxrefund';
  if (lower.includes('jprefund') || lower.includes('smartdetax')) return 'jprefund';
  if (lower.includes('globalblue')) return 'globalblue';
  if (lower.includes('pievat')) return 'pievat';
  return null;
}

function detectPlatformFromText(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  if (/j[-\s]?tax\s*refund|j&j\s*tax\s*free/i.test(lower)) return 'jtaxrefund';
  if (/jprefund|smart\s*detax/i.test(lower)) return 'jprefund';
  if (/global\s*blue/i.test(lower)) return 'globalblue';
  if (/pie\s*vat/i.test(lower)) return 'pievat';
  return null;
}

function extractDate(text) {
  if (!text) return '';
  // Normalize full-width digits
  const normalized = text.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

  // ISO / slash / Japanese YYYY年M月D日
  const isoMatch = normalized.match(/\b(202[4-9]|203\d)[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})日?/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const mm = String(Number(m)).padStart(2, '0');
    const dd = String(Number(d)).padStart(2, '0');
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${mm}-${dd}`;
    }
  }

  // Reiwa era: 令和8年12月9日 -> 2018 + 8 = 2026
  const reiwaMatch = normalized.match(/令和\s*(\d{1,2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
  if (reiwaMatch) {
    const [, ry, m, d] = reiwaMatch;
    const y = 2018 + Number(ry);
    const mm = String(Number(m)).padStart(2, '0');
    const dd = String(Number(d)).padStart(2, '0');
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${mm}-${dd}`;
    }
  }

  return '';
}

function parseYenCandidatesFromLine(line) {
  const normalized = line.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  const out = [];
  // Match ¥12,345 / ￥12345 / 12,345円 / 12,345
  const regex = /(?:[¥￥]\s*([\d,]{3,9})|([\d,]{3,9})\s*円|\b(\d{1,3}(?:,\d{3})+)\b|\b(\d{4,7})\b)/g;
  let m;
  while ((m = regex.exec(normalized)) !== null) {
    const raw = (m[1] || m[2] || m[3] || m[4] || '').replaceAll(',', '');
    const val = Number(raw);
    if (Number.isFinite(val) && val >= 500 && val <= 9999999) {
      out.push(val);
    }
  }
  return out;
}

function extractAmountIncl(text) {
  if (!text) return 0;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const priorityRegex = /(税込合計|お買上計|お買上げ計|合計|合\s*計|お支払い|お支払|請求金額|小計|grand\s*total|total\s*amount|\btotal\b|\bamount\b)/i;
  const ignoreLineRegex = /(tel|電話|fax|〒|郵便|reg|レジ|staff|担当|card|会員|point|ポイント|お釣り|おつり|change|預り|お預り|日時|time|202\d)/i;

  let priorityAmounts = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (priorityRegex.test(line) && !/小計|subtotal|税抜|免税対象外/i.test(line)) {
      const nums = parseYenCandidatesFromLine(line);
      if (nums.length) {
        priorityAmounts.push(Math.max(...nums));
      } else if (i + 1 < lines.length) {
        const nextNums = parseYenCandidatesFromLine(lines[i + 1]);
        if (nextNums.length) priorityAmounts.push(Math.max(...nextNums));
      }
    }
  }
  if (priorityAmounts.length) {
    return Math.max(...priorityAmounts);
  }

  // Fallback: largest currency-marked amount (¥ / ￥ / 円 / comma-separated)
  const fallback = [];
  for (const line of lines) {
    if (ignoreLineRegex.test(line)) continue;
    const normalized = line.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
    const curRegex = /(?:[¥￥]\s*([\d,]{3,9})|([\d,]{3,9})\s*円|\b(\d{1,3}(?:,\d{3})+)\b)/g;
    let m;
    while ((m = curRegex.exec(normalized)) !== null) {
      const val = Number((m[1] || m[2] || m[3]).replaceAll(',', ''));
      if (val >= 1000 && val <= 9999999) fallback.push(val);
    }
  }
  return fallback.length ? Math.max(...fallback) : 0;
}

function extractReceiptNo(text) {
  if (!text) return '';
  const m = text.match(/(?:No\.?|伝票|レシート|Slip|Doc\s*ID|Ref)[:：\s#]*([A-Za-z0-9\-]{4,20})/i);
  return m ? m[1] : '';
}

function extractTaxRate(text) {
  if (!text) return 0.1;
  const has8 = /(?:8%|８%|軽減税率)/.test(text);
  const has10 = /(?:10%|１０%|標準税率)/.test(text);
  if (has8 && !has10) return 0.08;
  return 0.1;
}

/**
 * Parse Japanese/English receipt OCR text + optional decoded QR URL.
 */
export function parseReceiptText(rawText = '', qrUrl = '', lang = 'zh') {
  const safeQr = isSafeHttpUrl(qrUrl) ? qrUrl.trim() : '';
  const text = String(rawText || '');

  let matchedPreset = null;
  for (const m of STORE_MATCHERS) {
    if (m.patterns.some((re) => re.test(text))) {
      matchedPreset = STORE_PRESETS.find((p) => p.id === m.id) || null;
      break;
    }
  }

  const qrPlatform = detectPlatformFromUrl(safeQr);
  const textPlatform = detectPlatformFromText(text);
  const platformId = qrPlatform || textPlatform || matchedPreset?.platformId || 'jtaxrefund';

  let storeName = '';
  if (matchedPreset) {
    storeName = matchedPreset.name[lang] || matchedPreset.name.zh;
  } else {
    // Take first clean non-numeric header line if available
    const firstLine = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length >= 2 && l.length <= 40 && !/^\d+$/.test(l) && !/^https?:/i.test(l));
    if (firstLine) storeName = firstLine;
  }

  const amountIncl = extractAmountIncl(text);
  const purchaseDate = extractDate(text);
  const taxRate = extractTaxRate(text);
  const receiptNo = extractReceiptNo(text);
  const storeFeePct =
    matchedPreset && (!qrPlatform || qrPlatform === matchedPreset.platformId)
      ? matchedPreset.defaultFeePct
      : 0;

  return {
    storePresetId: matchedPreset ? matchedPreset.id : null,
    storeName,
    platformId: PLATFORMS[platformId] ? platformId : 'jtaxrefund',
    storeFeePct,
    amountIncl,
    purchaseDate,
    taxRate,
    receiptNo,
    qrUrl: safeQr,
  };
}
