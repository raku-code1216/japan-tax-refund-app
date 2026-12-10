(() => {
  "use strict";

// === src/data/domain.js ===
// Authoritative Japan Nov 2026 "Pay First, Refund Later" Tax-Free Dataset
// Reference: beurlife.com (2026/11) & Japan Customs Nov 2026 Guidelines

const TAX_FREE_THRESHOLD_JPY = 5000;
const EXPORT_WINDOW_DAYS = 90;

const PLATFORMS = {
  jtaxrefund: {
    id: 'jtaxrefund',
    name: { zh: 'J-TaxRefund (J&J Tax Free)', en: 'J-TaxRefund (J&J Tax Free)' },
    shortName: 'J-TaxRefund',
    badgeColor: '#1B2A4A',
    url: 'https://j-taxrefund.com',
    requiresApp: false,
    requiresCvv: true,
    supportsCashJapan: true,
    supportsSelfTaxRefund: true,
    supportsCityCash: false,
    typicalRefundDays: { zh: '7–21 天（依銀行入帳週期）', en: '7–21 days (varies by card issuer)' },
    cardRecommendation: {
      zh: '建議優先使用低海外手續費或穩定回饋的 Mastercard / JCB；部分小額 Visa 刷退可能較吃虧。',
      en: 'Prefer Mastercard or JCB to avoid small-amount Visa refund friction; confirm zero DCC.',
    },
    pitfalls: {
      zh: [
        '系統會寄送「登入 ID」至信箱，切勿重複註冊帳號，否則會一直失敗。',
        '操作網頁時切勿按瀏覽器「上一頁」，容易導致頁面狀態錯亂。',
        '退信用卡需輸入 CVV（會做 0 日圓試刷驗證 + OTP）；想避開輸卡號可在支援機場改領現金（「佛系退稅法」）。',
        '同護照號碼自動歸戶，後續同平台消費會自動載入。',
      ],
      en: [
        'Check email for your Login ID instead of re-registering when returning.',
        'Avoid hitting the browser Back button during registration; it can break session state.',
        'Card refund requires CVV (0 JPY pre-auth + OTP). Prefer airport cash if you dislike entering CVV.',
        'Purchases under the same passport number link automatically across partner stores.',
      ],
    },
    steps: {
      zh: [
        '結帳出示護照正本（或 VJW 免稅 QR），先支付含稅全額，保留收據與退稅單。',
        '【選退信用卡】掃描單據 QR Code 進入 j-taxrefund.com（免裝 App），輸入信箱收到的登入 ID 或首次註冊。',
        '綁定與護照英文姓名完全一致的信用卡（須填卡號、效期與 CVV 完成 0 元驗證）。',
        '【選領現金（佛系退稅法）】可不先上網登錄，保留收據直接於離境機場 Cash Japan 或 Self Tax Refund 機台刷護照領現。',
        '離境託運前先完成海關查驗亮綠燈，過安檢後即可等入帳或到機台領現。',
      ],
      en: [
        'Present your passport at checkout, pay the tax-inclusive price, and keep the receipt + QR slip.',
        '[Card] Scan QR to open j-taxrefund.com (no app needed). Register once or sign in via emailed Login ID.',
        'Bind a credit card whose name matches your passport exactly (CVV + 0 JPY auth + OTP).',
        '[Cash] You may skip web registration, keep paper slips, and scan your passport at Cash Japan or Self Tax Refund kiosks.',
        'Pass customs check BEFORE checking luggage; collect cash airside or wait for card payout.',
      ],
    },
  },
  jprefund: {
    id: 'jprefund',
    name: { zh: 'JPrefund (Smart Detax)', en: 'JPrefund (Smart Detax)' },
    shortName: 'JPrefund',
    badgeColor: '#2563EB',
    url: 'https://jprefund.com',
    requiresApp: false,
    requiresCvv: true,
    supportsCashJapan: true,
    supportsSelfTaxRefund: true,
    supportsCityCash: false,
    typicalRefundDays: { zh: '14–45 天（部分店家入帳較慢）', en: '14–45 days (some stores take >1 month)' },
    cardRecommendation: {
      zh: '可使用與護照同名之信用卡或 Wise 等跨國帳戶；信用卡建議優先 Mastercard / JCB。',
      en: 'Supports passport-matched cards or Wise accounts; Mastercard / JCB recommended.',
    },
    pitfalls: {
      zh: [
        '若打算在機場領現金，強烈建議離店前先掃單據 QR 確認該筆設定為「Cash at Airport」。',
        '退信用卡／帳戶的處理天數有時會超過 1 個月，需保留單據至實際入帳。',
        '綁定信用卡時同樣需要輸入 CVV 安全碼進行驗證。',
      ],
      en: [
        'If claiming airport cash, scan the QR slip early and confirm payout is set to "Cash at Airport".',
        'Card/bank refunds can take over a month—keep slips until funds clear.',
        'Requires CVV verification when binding a credit card.',
      ],
    },
    steps: {
      zh: [
        '店內結帳支付含稅價格並出示護照，領取 JPrefund 退稅單據。',
        '掃描單據 QR Code 進入 jprefund.com（免裝 App），確認所有購物明細已正確匯入。',
        '明確選擇退稅方式：設定為「信用卡／同名帳戶（如 Wise）」或「Cash at Airport（機場現金）」。',
        '離境託運前至海關 KIOSK 或 VJW 專用 Wi-Fi 完成查驗亮綠燈。',
        '若選機場領現，於安檢後找 Cash Japan 或 Self Tax Refund 機台刷護照領鈔。',
      ],
      en: [
        'Pay full tax-inclusive price with passport and keep the JPrefund slip.',
        'Scan QR to open jprefund.com (web-based, no app required) and verify transaction records.',
        'Explicitly select your payout method: Credit Card / Wise or "Cash at Airport".',
        'Complete customs verification BEFORE baggage drop.',
        'If cash was selected, scan passport at Cash Japan or Self Tax Refund kiosks airside.',
      ],
    },
  },
  globalblue: {
    id: 'globalblue',
    name: { zh: 'Global Blue (環球藍聯)', en: 'Global Blue' },
    shortName: 'Global Blue',
    badgeColor: '#0B5394',
    url: 'https://www.globalblue.com',
    requiresApp: false,
    requiresCvv: false,
    supportsCashJapan: true,
    supportsSelfTaxRefund: false,
    supportsCityCash: true,
    typicalRefundDays: { zh: '5–15 天（或市區／機場領現）', en: '5–15 days (or instant city/airport cash)' },
    cardRecommendation: {
      zh: '⚠️ 極重要：退信用卡極易被強制轉港幣計價（DCC 匯差極差），建議務必綁定「JCB 卡」避開 DCC 陷阱！',
      en: '⚠️ CRITICAL: Card refunds often trigger bad DCC conversion; bind a JCB card to avoid DCC losses!',
    },
    pitfalls: {
      zh: [
        '不支援 Self Tax Refund 機台！從「羽田 (HND)」或「那霸 (OKA)」出境無法在機場領現金。',
        '若選退信用卡，常被套用 DCC 動態貨幣轉換（強制換港幣且匯率極差），務必用 JCB 卡或改在支援機場領現金。',
        '四大平台中唯一「不需輸入信用卡 CVV 安全碼」即可綁卡，個資相對安心。',
        '部分百貨／Yodobashi 支援「市區櫃台提前領現」，但需信用卡擔保且額外收市區手續費，出境仍須過海關查驗，否則會從擔保卡扣回！',
      ],
      en: [
        'NOT supported on Self Tax Refund kiosks! You CANNOT claim airport cash at Haneda (HND) or Naha (OKA).',
        'Severe DCC trap on card payouts—use a JCB card or pick airport cash at Cash Japan airports.',
        'Only major platform that does NOT ask for your credit card CVV.',
        'City-center early cash (select dept stores/Yodobashi) still requires card guarantee and airport customs check, or the refund is clawed back.',
      ],
    },
    steps: {
      zh: [
        '在百貨公司或電器行結帳／退稅櫃台出示護照，先付含稅價並取得 Global Blue 退稅單。',
        '可於網頁或 Global Blue App 追蹤單據；不須填寫信用卡 CVV。',
        '若從羽田／那霸離境，請務必綁定 JCB 信用卡退稅（避開 DCC 且因無 Cash Japan 機台）。',
        '若從成田／關西／中部／新千歲／福岡／神戶離境，可於百貨櫃台表明領現金或於 Cash Japan 機台領現。',
        '無論是否已在市區領現，離境託運前都必須完成海關亮綠燈確認，否則會從擔保卡扣款加罰金。',
      ],
      en: [
        'Pay full price with passport at store/tax-free counter and obtain Global Blue form.',
        'Track via Global Blue web/App (no CVV required to register a card).',
        'Departing HND or OKA? Bind a JCB card (no Cash Japan kiosks exist there).',
        'Departing NRT/KIX/NGO/CTS/FUK/UKB? You can claim JPY cash at Cash Japan kiosks.',
        'Even if you took city-center early cash, you MUST clear airport customs before check-in or your guarantee card will be charged.',
      ],
    },
  },
  pievat: {
    id: 'pievat',
    name: { zh: 'PIE VAT', en: 'PIE VAT' },
    shortName: 'PIE VAT',
    badgeColor: '#6D28D9',
    url: 'https://pievat.com',
    requiresApp: true,
    requiresCvv: true,
    supportsCashJapan: false,
    supportsSelfTaxRefund: false,
    supportsCityCash: false,
    typicalRefundDays: { zh: '海關通過後需於 App 手動提領（約 7–21 天）', en: 'Manual withdraw in App after customs (7–21 days)' },
    cardRecommendation: {
      zh: '僅能透過 PIE Wallet 提領至信用卡、銀行帳戶或 PayPal；建議綁定 Mastercard / JCB 與護照同名帳戶。',
      en: 'Digital only via PIE Wallet (card/bank/PayPal). Use passport-matched Mastercard or JCB.',
    },
    pitfalls: {
      zh: [
        '強制下載「PIE VAT」專屬 App 才能完成掃描、綁定與提領！',
        '完全不支援任何機場現金退稅機台（無法領現）。',
        '海關查驗通過後，退款不會自動入帳，必須回到 PIE VAT App 內的 PIE Wallet 手動點擊提領（Withdraw Refund）！',
        '手續費通常包含「平台申請費 + 錢包提領費」兩筆，總成本相對較高。',
      ],
      en: [
        'Dedicated PIE VAT mobile App is MANDATORY to scan receipts and withdraw funds.',
        'Zero airport cash kiosk support—cash withdrawal is impossible.',
        'After customs clears, you MUST open PIE Wallet inside the App and tap "Withdraw Refund" manually.',
        'Higher total fees: charges both platform processing and wallet withdrawal fees.',
      ],
    },
    steps: {
      zh: [
        '事先下載並註冊「PIE VAT」手機 App（須與護照資訊一致）。',
        '購物支付含稅價後，於 App 內掃描或匯入退稅單據 QR Code（常見於三井 Outlet、LaLaport、Montbell）。',
        '在 App 內完成信用卡／收款方式綁定（須輸入 CVV 驗證）。',
        '離境託運前至機場海關機台或 VJW 完成查驗亮綠燈。',
        '出境確認完成後，打開 PIE VAT App 進入「PIE Wallet」手動申請提領退款至信用卡或 PayPal。',
      ],
      en: [
        'Download and register the PIE VAT mobile App using your exact passport details.',
        'After paying tax-inclusive price, scan/import receipt QR in the App.',
        'Bind your payout card/method in the App (requires CVV).',
        'Complete airport customs verification BEFORE baggage drop.',
        'Once cleared, open PIE Wallet in the App and manually tap Withdraw Refund.',
      ],
    },
  },
};

const AIRPORTS = {
  NRT: {
    code: 'NRT',
    name: { zh: '成田國際機場 (NRT)', en: 'Narita International (NRT)' },
    cashJapan: true,
    selfTaxRefund: true,
    vjwWifi: true,
    note: {
      zh: '唯一同時擁有「Cash Japan」與「Self Tax Refund」兩套現金機台，四大平台中除了 PIE VAT 外皆可領現，且支援 VJW 免稅專用 Wi-Fi。',
      en: 'Has BOTH Cash Japan & Self Tax Refund kiosks + VJW Customs Wi-Fi. Supports cash for J-TaxRefund, JPrefund, and Global Blue.',
    },
  },
  HND: {
    code: 'HND',
    name: { zh: '羽田機場 (HND)', en: 'Haneda Airport (HND)' },
    cashJapan: false,
    selfTaxRefund: true,
    vjwWifi: true,
    note: {
      zh: '僅設「Self Tax Refund」機台（無 Cash Japan），Global Blue 無法在機場領現金！支援 VJW 專用 Wi-Fi 快速確認。',
      en: 'Only Self Tax Refund kiosks (NO Cash Japan). Global Blue cash pickup is NOT available here. Supports VJW Wi-Fi.',
    },
  },
  KIX: {
    code: 'KIX',
    name: { zh: '關西國際機場 (KIX)', en: 'Kansai International (KIX)' },
    cashJapan: true,
    selfTaxRefund: false,
    vjwWifi: true,
    note: {
      zh: '設有「Cash Japan」機台，支援 J-TaxRefund、JPrefund、Global Blue 領現；支援 VJW 免稅專用 Wi-Fi。',
      en: 'Has Cash Japan kiosks (supports J-TaxRefund, JPrefund, Global Blue cash) + VJW Customs Wi-Fi.',
    },
  },
  NGO: {
    code: 'NGO',
    name: { zh: '中部國際機場 (NGO)', en: 'Chubu Centrair (NGO)' },
    cashJapan: true,
    selfTaxRefund: false,
    vjwWifi: true,
    note: {
      zh: '設有「Cash Japan」機台及 VJW 專用 Wi-Fi；Global Blue / J-TaxRefund / JPrefund 皆可領現。',
      en: 'Has Cash Japan kiosks + VJW Customs Wi-Fi. Cash supported for J-TaxRefund, JPrefund, Global Blue.',
    },
  },
  CTS: {
    code: 'CTS',
    name: { zh: '新千歲機場 (CTS)', en: 'New Chitose (CTS)' },
    cashJapan: true,
    selfTaxRefund: false,
    vjwWifi: true,
    note: {
      zh: '設有「Cash Japan」機台及 VJW 專用 Wi-Fi；人潮尖峰時段建議提早 3 小時到機場。',
      en: 'Has Cash Japan kiosks + VJW Customs Wi-Fi. Arrive 3h early during peak ski/holiday seasons.',
    },
  },
  FUK: {
    code: 'FUK',
    name: { zh: '福岡機場 (FUK)', en: 'Fukuoka Airport (FUK)' },
    cashJapan: true,
    selfTaxRefund: false,
    vjwWifi: true,
    note: {
      zh: '設有「Cash Japan」機台及 VJW 免稅專用 Wi-Fi，可領現 J-TaxRefund、JPrefund、Global Blue。',
      en: 'Has Cash Japan kiosks + VJW Customs Wi-Fi for J-TaxRefund, JPrefund, Global Blue.',
    },
  },
  OKA: {
    code: 'OKA',
    name: { zh: '那霸機場 (OKA)', en: 'Naha Airport (OKA)' },
    cashJapan: false,
    selfTaxRefund: true,
    vjwWifi: true,
    note: {
      zh: '僅設「Self Tax Refund」機台（無 Cash Japan），Global Blue 無法領現！支援 VJW 專用 Wi-Fi。',
      en: 'Only Self Tax Refund kiosks (NO Cash Japan). Global Blue cash pickup NOT available. Supports VJW Wi-Fi.',
    },
  },
  UKB: {
    code: 'UKB',
    name: { zh: '神戶機場 (UKB)', en: 'Kobe Airport (UKB)' },
    cashJapan: true,
    selfTaxRefund: false,
    vjwWifi: false,
    note: {
      zh: '設有「Cash Japan」機台，但無 VJW 免稅專用 Wi-Fi，請使用實體海關 KIOSK 刷護照查驗。',
      en: 'Has Cash Japan kiosks, no VJW Customs Wi-Fi—use physical customs kiosks for passport check.',
    },
  },
  OTHER: {
    code: 'OTHER',
    name: { zh: '其他地方機場／港口 (無現金機台)', en: 'Other Regional Airport / Seaport' },
    cashJapan: false,
    selfTaxRefund: false,
    vjwWifi: false,
    note: {
      zh: '無自動退稅現金機台！請務必於所有平台登記「信用卡／電子錢包」退款，並於出境海關櫃台／機台完成查驗。',
      en: 'No automated cash refund kiosks! You MUST bind credit card / digital wallet payout for all receipts.',
    },
  },
};

const STORE_PRESETS = [
  {
    id: 'donki',
    name: { zh: '唐吉訶德 (Don Quijote)', en: 'Don Quijote' },
    category: { zh: '大型零售 / 藥妝', en: 'Variety Store' },
    platformId: 'jtaxrefund',
    defaultFeePct: 0,
    couponHint: { zh: '可疊加旅客專屬 5%～7% 折扣券（依滿額門檻）', en: 'Stackable with tourist 5%–7% discount coupon' },
  },
  {
    id: 'bic',
    name: { zh: 'Bic Camera', en: 'Bic Camera' },
    category: { zh: '連鎖電器', en: 'Electronics' },
    platformId: 'jtaxrefund',
    defaultFeePct: 0,
    couponHint: { zh: '店家吸收 0% 手續費，可疊加最高 7% 優惠券（藥妝 5% / 酒類 3%）', en: '0% store fee; stackable with up to 7% coupon' },
  },
  {
    id: 'matsukiyo',
    name: { zh: '松本清 (Matsumoto Kiyoshi)', en: 'Matsumoto Kiyoshi' },
    category: { zh: '連鎖藥妝', en: 'Drugstore' },
    platformId: 'jtaxrefund',
    defaultFeePct: 0.33,
    couponHint: { zh: '部分大都會門市免收；可疊加 3%～7% 藥妝優惠券', en: '0% in select metro stores; 3%–7% coupons apply' },
  },
  {
    id: 'sundrug',
    name: { zh: 'Sundrug / 鶴羽藥妝', en: 'Sundrug / Tsuruha' },
    category: { zh: '連鎖藥妝', en: 'Drugstore' },
    platformId: 'jtaxrefund',
    defaultFeePct: 0,
    couponHint: { zh: '多數門市基本手續費 0%，可搭配滿額折扣券', en: '0% base fee at most branches; coupons stack' },
  },
  {
    id: 'uniqlo',
    name: { zh: 'UNIQLO / GU', en: 'UNIQLO / GU' },
    category: { zh: '服飾品牌', en: 'Apparel' },
    platformId: 'jtaxrefund',
    defaultFeePct: 1.0,
    couponHint: { zh: '自退稅額扣除約 10%（相當於未稅價約 1% 手續費）', en: 'Deducts ~10% of tax (~1% of pre-tax price)' },
  },
  {
    id: 'muji',
    name: { zh: '無印良品 (MUJI)', en: 'MUJI' },
    category: { zh: '生活雜貨', en: 'Lifestyle' },
    platformId: 'jtaxrefund',
    defaultFeePct: 1.0,
    couponHint: { zh: '多數免稅門市採用 J-TaxRefund', en: 'Uses J-TaxRefund at tax-free branches' },
  },
  {
    id: 'yodobashi',
    name: { zh: 'Yodobashi (友都八喜)', en: 'Yodobashi Camera' },
    category: { zh: '連鎖電器', en: 'Electronics' },
    platformId: 'globalblue',
    defaultFeePct: 2.3,
    couponHint: { zh: '部分門市支援市區領現（仍須機場海關驗證）；退信用卡建議用 JCB 避開 DCC', en: 'City cash at select stores; use JCB for card refund to avoid DCC' },
  },
  {
    id: 'dept',
    name: { zh: '高島屋 / 大丸 / 伊勢丹百貨', en: 'Takashimaya / Daimaru / Isetan' },
    category: { zh: '傳統百貨', en: 'Dept. Store' },
    platformId: 'globalblue',
    defaultFeePct: 2.2,
    couponHint: { zh: '常見約 2.15%～2.3% 手續費，可先問有無 5% 外國旅客貴賓卡（Guest Card）', en: '~2.15%–2.3% fee; ask for 5% tourist Guest Card' },
  },
  {
    id: 'sugi',
    name: { zh: 'SUGI 藥局 (スギ薬局)', en: 'Sugi Pharmacy' },
    category: { zh: '連鎖藥妝', en: 'Drugstore' },
    platformId: 'globalblue',
    defaultFeePct: 1.5,
    couponHint: { zh: '部分門市採用 Global Blue，可搭配旅客折價券', en: 'Uses Global Blue at select locations' },
  },
  {
    id: 'akachan',
    name: { zh: '阿卡將本舖 (Akachan Honpo)', en: 'Akachan Honpo' },
    category: { zh: '母嬰用品', en: 'Baby & Kids' },
    platformId: 'jprefund',
    defaultFeePct: 1.0,
    couponHint: { zh: '若選機場領現，請掃 QR 確認設定為 Cash at Airport', en: 'Set to Cash at Airport via QR if claiming cash' },
  },
  {
    id: '3coins',
    name: { zh: '3COINS / COSMOS / 思夢樂', en: '3COINS / COSMOS / Shimamura' },
    category: { zh: '雜貨 / 藥妝 / 服飾', en: 'Variety & Apparel' },
    platformId: 'jprefund',
    defaultFeePct: 1.0,
    couponHint: { zh: 'JPrefund 退卡有時需 1 個月以上入帳', en: 'Card payout may take 30+ days' },
  },
  {
    id: 'mitsui',
    name: { zh: '三井 Outlet / LaLaport', en: 'Mitsui Outlet / LaLaport' },
    category: { zh: '購物中心', en: 'Outlet / Mall' },
    platformId: 'pievat',
    defaultFeePct: 2.5,
    couponHint: { zh: '必須使用 PIE VAT App 掃描單據並於出境後手動提領；無法機場領現', en: 'PIE VAT App required; NO airport cash' },
  },
  {
    id: 'montbell',
    name: { zh: 'Montbell', en: 'Montbell' },
    category: { zh: '戶外用品', en: 'Outdoor Gear' },
    platformId: 'pievat',
    defaultFeePct: 2.5,
    couponHint: { zh: '使用 PIE VAT App 登錄，離境通過海關後須手動按提領', en: 'Register in PIE VAT App and manually withdraw after customs' },
  },
];

const GUIDE_PHASES = [
  {
    id: 'pre_trip',
    order: 1,
    title: { zh: '階段 1：行前準備與卡片配置', en: 'Phase 1: Pre-Trip Prep & Card Strategy' },
    badge: { zh: '出發前', en: 'Before Flight' },
    items: [
      {
        id: 'pre_vjw',
        title: { zh: '註冊 Visit Japan Web (VJW) 並產生免稅 QR Code', en: 'Set up Visit Japan Web (VJW) Tax-Free QR' },
        detail: {
          zh: '入境日本取得「上陸許可」貼紙後，可在 VJW 啟用免稅手續功能，方便結帳與離境查詢購買紀錄。',
          en: 'After immigration landing permission, activate Tax-Free QR in VJW to track all uploaded purchases.',
        },
      },
      {
        id: 'pre_cards',
        title: { zh: '準備「護照英文同名」信用卡（建議備妥 JCB + Mastercard）', en: 'Bring Passport-Matched Cards (JCB + Mastercard)' },
        detail: {
          zh: '退稅卡持卡人英文拼音須與護照完全一致！Global Blue 退卡建議用 JCB 避開 DCC 港幣計價匯差；J-TaxRefund 建議優先 Mastercard。',
          en: 'Cardholder name MUST match passport! Use JCB for Global Blue (avoids DCC) and Mastercard for J-TaxRefund.',
        },
      },
      {
        id: 'pre_pie',
        title: { zh: '若會去三井 Outlet / LaLaport / Montbell，先下載 PIE VAT App', en: 'Pre-install PIE VAT App if visiting Outlets/Montbell' },
        detail: {
          zh: 'PIE VAT 無法靠網頁或機場現金領取，必須在手機 App 內掃描與提領。',
          en: 'PIE VAT cannot be handled via web or airport cash kiosks; the mobile App is mandatory.',
        },
      },
      {
        id: 'pre_companion',
        title: { zh: '確認無信用卡同行親友的退稅策略', en: 'Plan for companions without a credit card' },
        detail: {
          zh: '親友無本人信用卡時，建議「集中由有卡者護照結帳」，或於支援機場走「Cash Japan / Self Tax Refund 現金機台」。',
          en: 'Either consolidate purchases under the cardholder passport or plan for supported airport cash kiosks.',
        },
      },
    ],
  },
  {
    id: 'in_store',
    order: 2,
    title: { zh: '階段 2：日本店內購物結帳', en: 'Phase 2: In-Store Shopping & Checkout' },
    badge: { zh: '購物當下', en: 'At the Store' },
    items: [
      {
        id: 'store_threshold',
        title: { zh: '確認同店同日「未稅滿 ¥5,000（含稅 ¥5,500 / ¥5,400）」', en: 'Meet ¥5,000 pre-tax minimum (same store, same day)' },
        detail: {
          zh: '2026/11 新制已取消消耗品 50 萬日圓上限與專用密封袋，但所有免稅品出境前仍禁止在日本拆封使用或食用！',
          en: 'The ¥500k cap and sealed bags are abolished, but items STILL cannot be opened or consumed inside Japan.',
        },
      },
      {
        id: 'store_pay',
        title: { zh: '出示護照並先支付「含稅全額」', en: 'Show passport and pay tax-inclusive full price' },
        detail: {
          zh: '結帳一律先付含稅價，刷卡務必選擇「日圓 (JPY)」結帳，拒絕港幣 DCC 結帳。',
          en: 'You pay the full tax-inclusive amount upfront. Always pay in JPY (refuse DCC home currency).',
        },
      },
      {
        id: 'store_slip',
        title: { zh: '收好紙本收據與退稅平台 QR 單據，並記帳至本 App', en: 'Keep receipt + QR slip & log it in this tracker' },
        detail: {
          zh: '確認單據屬於 J-TaxRefund、JPrefund、Global Blue 或 PIE VAT，並注意購買日起算 90 天內須離境。',
          en: 'Identify which of the 4 platforms issued your slip; goods must depart Japan within 90 days.',
        },
      },
    ],
  },
  {
    id: 'platform_reg',
    order: 3,
    title: { zh: '階段 3：退稅平台線上登錄（或佛系領現準備）', en: 'Phase 3: Platform Registration (or Cash Prep)' },
    badge: { zh: '離境前完成', en: 'Before Departure' },
    items: [
      {
        id: 'reg_decide',
        title: { zh: '決定「魔系退卡（省手續費）」或「佛系領現（免輸 CVV）」', en: 'Choose Card Payout (lower fee) vs Airport Cash (no CVV)' },
        detail: {
          zh: 'J-TaxRefund 若選領現金可不先上網登錄；JPrefund 建議掃 QR 確認設為 Cash at Airport；PIE VAT 僅能走 App 綁卡。若在日本收不到銀行 OTP 簡訊，部分平台（如 J-TaxRefund 約 180 天、JPrefund 約 200 天）可回港／返國後補綁，但機場海關查驗仍須於 90 天內完成！',
          en: 'J-TaxRefund cash can skip web signup; JPrefund should be set to Cash at Airport; PIE VAT is App-only. If bank SMS OTP fails while roaming, some platforms allow post-trip binding (~180–200 days), but airport customs confirmation MUST happen within 90 days!',
        },
      },
      {
        id: 'reg_login_pitfall',
        title: { zh: '注意 J-TaxRefund 登入 ID 與勿按「上一頁」陷阱', en: 'Avoid J-TaxRefund re-registration & Back-button bugs' },
        detail: {
          zh: 'J-TaxRefund 註冊後會寄發登入 ID 至信箱，下次直接用該 ID 登入即可；操作過程勿按瀏覽器上一頁。',
          en: 'Use your emailed Login ID for returning visits and never press the browser Back button mid-flow.',
        },
      },
      {
        id: 'reg_vjw_check',
        title: { zh: '在 Visit Japan Web 核對店家是否已上傳免稅紀錄', en: 'Verify uploaded purchase records inside Visit Japan Web' },
        detail: {
          zh: '避免到了機場才發現漏上傳而無法通過海關確認。',
          en: 'Ensure all stores transmitted your tax-free records before heading to the airport.',
        },
      },
    ],
  },
  {
    id: 'airport_day',
    order: 4,
    title: { zh: '階段 4：離境機場海關查驗與領錢（關鍵順序！）', en: 'Phase 4: Airport Customs & Payout (Order Matters!)' },
    badge: { zh: '出境當天', en: 'Departure Day' },
    items: [
      {
        id: 'air_time',
        title: { zh: '提早 2.5～3 小時抵達機場，將免稅品集中易取出處', en: 'Arrive 2.5–3 hours early with items accessible' },
        detail: {
          zh: '若抽中海關紅燈人工查驗，需現場開箱出示商品；所有物品在出境前皆不得拆封。',
          en: 'If flagged Red for inspection, you must present the unopened items to customs officers.',
        },
      },
      {
        id: 'air_customs_first',
        title: { zh: '🚨 絕對先過海關查驗，才能去航空公司託運行李！', en: '🚨 Clear Customs Check BEFORE Checking Luggage!' },
        detail: {
          zh: '在出發大廳連上「Customs_WiFi_For_TaxRefund」用 VJW 確認，或至自助 KIOSK 刷護照取得「綠燈」後，再去託運大件行李。',
          en: 'Use Customs_WiFi_For_TaxRefund (VJW) or a physical KIOSK to get the Green Light BEFORE bag drop.',
        },
      },
      {
        id: 'air_cash_airside',
        title: { zh: '（若選領現）通過安檢後至 Cash Japan / Self Tax Refund 領鈔', en: '(If Cash) Visit airside Cash Japan / Self Tax Refund kiosks' },
        detail: {
          zh: '依出發機場與退稅平台尋找對應機台刷護照領日圓現鈔（羽田／那霸無法領 Global Blue 現金）。',
          en: 'Scan passport at the supported cash kiosk after security (Note: HND/OKA do not support Global Blue cash).',
        },
      },
    ],
  },
  {
    id: 'post_trip',
    order: 5,
    title: { zh: '階段 5：回國後追蹤與對帳', en: 'Phase 5: Post-Trip Withdrawal & Reconciliation' },
    badge: { zh: '回國後', en: 'After Returning' },
    items: [
      {
        id: 'post_pie_withdraw',
        title: { zh: 'PIE VAT 務必開啟 App 進入 PIE Wallet 手動點擊「提領」', en: 'PIE VAT: Open PIE Wallet & manually tap Withdraw' },
        detail: {
          zh: '海關亮綠燈後不會自動轉帳，需於 App 手動執行提領才會匯入信用卡或帳戶。',
          en: 'Funds sit in PIE Wallet until you manually trigger withdrawal after customs clearance.',
        },
      },
      {
        id: 'post_reconcile',
        title: { zh: '保留單據至信用卡帳單實際入帳（約 1～6 週）', en: 'Keep receipts until card refunds appear (1–6 weeks)' },
        detail: {
          zh: 'JPrefund 部分店家可能超過 30 天才入帳；確認每筆皆顯示入帳後再將本 App 狀態標記為「已入帳」。',
          en: 'Some JPrefund stores take >30 days. Mark receipts as Refunded here once visible on your statement.',
        },
      },
    ],
  },
];

const FAQS = [
  {
    id: 'faq_no_checked_bag_first',
    category: 'airport',
    q: {
      zh: '為什麼絕對不能「先託運行李」再去掃海關退稅機台？',
      en: 'Why must I NEVER check my luggage before scanning at the customs kiosk?',
    },
    a: {
      zh: '2026/11 新制要求先完成海關查驗再離境。若你先去航空櫃檯把戰利品託運，去機台掃護照時不幸抽中「🔴 紅燈（人工查驗）」，海關會要求當場開箱看實物。已託運的行李無法臨時調回，會直接導致退稅失敗、拿不回 10% 消費稅！正確順序一定是：抵達機場 → 機台或 VJW 專用 Wi-Fi 亮綠燈（或人工查驗完）→ 去託運行李。',
      en: 'Under the Nov 2026 rules, customs verification happens before baggage drop. If you check your bags first and trigger a 🔴 Red Light inspection, you cannot present the physical items, voiding your refund. Always get the Green Light (or finish manual inspection) BEFORE dropping checked bags.',
    },
  },
  {
    id: 'faq_vjw_wifi',
    category: 'airport',
    q: {
      zh: 'Visit Japan Web 免稅專用 Wi-Fi 怎麼用？哪些機場支援？',
      en: 'How does Visit Japan Web (VJW) Customs Wi-Fi work, and which airports support it?',
    },
    a: {
      zh: '在成田、羽田、關西、中部、新千歲、福岡、那霸等 7 大主要機場的出發大廳，手機連上指定 Wi-Fi「Customs_WiFi_For_TaxRefund」後登入 Visit Japan Web，進入「免稅購買・退稅手續」核對清單並點擊確認，即可直接獲得數位綠燈判定，省去排實體 KIOSK 機台的時間（仍須於託運行李前完成）。神戶機場與地方小機場則需走實體機台／海關櫃檯。',
      en: 'At NRT, HND, KIX, NGO, CTS, FUK, and OKA departure lobbies, connect to "Customs_WiFi_For_TaxRefund", open Visit Japan Web, review your purchase list, and tap Confirm for instant digital clearance—still before checking luggage.',
    },
  },
  {
    id: 'faq_globalblue_hnd_oka',
    category: 'airport',
    q: {
      zh: 'Global Blue 為什麼在羽田 (HND) 和那霸 (OKA) 領不到現金？還有什麼要注意？',
      en: 'Why can’t I get Global Blue cash at Haneda (HND) or Naha (OKA)?',
    },
    a: {
      zh: '日本機場現金機台分為「Cash Japan」與「Self Tax Refund」兩套互不相通的系統。Global Blue 僅支援 Cash Japan（設於成田、關西、中部、新千歲、福岡、神戶），不支援 Self Tax Refund（羽田、那霸只有這套）。因此從羽田／那霸離境的 Global Blue 單據只能退信用卡，且強烈建議綁定「JCB 卡」來避開 Global Blue 常見的 DCC 強制轉港幣極差匯率陷阱。',
      en: 'Japan uses two incompatible cash kiosk networks: Cash Japan and Self Tax Refund. Global Blue only works on Cash Japan (not installed at HND or OKA). If departing HND/OKA with Global Blue slips, use a JCB card refund to avoid severe DCC exchange-rate losses.',
    },
  },
  {
    id: 'faq_cvv_safe',
    category: 'security',
    q: {
      zh: 'J-TaxRefund、JPrefund、PIE VAT 要輸入信用卡背面 CVV 安全碼，安全嗎？',
      en: 'Is it safe to enter my credit card CVV on J-TaxRefund / JPrefund / PIE VAT?',
    },
    a: {
      zh: '平台是為了驗證「確實為持卡本人」，會進行 0 日圓試刷驗證並觸發銀行簡訊 OTP，業者理論上不留存安全碼（唯有 Global Blue 不需要 CVV）。但若你對線上輸入完整卡號與 CVV 仍有疑慮，只要你消費的是 J-TaxRefund 或 JPrefund 店家且從支援機場出境，就可以選擇不綁卡、改走「佛系退稅法」直接到機場 Cash Japan / Self Tax Refund 機台刷護照領現。',
      en: 'They run a 0 JPY authorization with OTP to verify card ownership (only Global Blue skips CVV). If you prefer not to enter CVV online, keep your paper slips for J-TaxRefund / JPrefund and claim cash at supported airport kiosks instead.',
    },
  },
  {
    id: 'faq_jtax_login',
    category: 'platform',
    q: {
      zh: '為什麼 J-TaxRefund 註冊／登入常一直失敗或畫面錯亂？',
      en: 'Why does J-TaxRefund registration/login keep failing?',
    },
    a: {
      zh: '兩大常見原因：(1) 系統在初次登記後已寄出專屬「登入 ID」到你的 Email，下次再掃描不同店家的收據時不可點「重新註冊」，請直接去信箱搜尋該登入 ID 登入；(2) 操作網頁時切忌使用手機瀏覽器的「上一頁」，極易造成流程失效，請直接重開單據 QR 連結。',
      en: 'Two common causes: (1) Once registered, J-TaxRefund emails a Login ID—do not register again; sign in with that ID. (2) Never tap the browser Back button mid-flow; reopen the QR link if stuck.',
    },
  },
  {
    id: 'faq_companion_no_card',
    category: 'card',
    q: {
      zh: '同行親友沒有信用卡，或信用卡英文拼音跟護照不一樣怎麼辦？',
      en: 'What if a travel companion has no credit card, or the card name differs from the passport?',
    },
    a: {
      zh: '退稅規定「退稅收款人必須與護照本人完全同名」，拼音不同（如 LI vs LEE）或借用他人卡片都可能退稅失敗。解法有二：(1) 購物結帳時「集中由有卡且姓名相符的親友護照辦理免稅」；(2) 若已用無卡者護照結帳，只要屬於 J-TaxRefund / JPrefund（或非羽田那霸之 Global Blue），可改到機場現金機台領日圓現鈔。',
      en: 'Refund cardholder names MUST match the passport name exactly. Either (1) consolidate purchases onto a cardholder companion’s passport at checkout, or (2) claim cash at supported airport kiosks (not available for PIE VAT or Global Blue at HND/OKA).',
    },
  },
  {
    id: 'faq_visa_vs_mc_jcb',
    category: 'card',
    q: {
      zh: '退信用卡應該選 Visa、Mastercard 還是 JCB？',
      en: 'Should I bind a Visa, Mastercard, or JCB card for refunds?',
    },
    a: {
      zh: '實務建議排序：Global Blue 平台請優先綁定「JCB」（避開 DCC 強制換港幣匯損）；J-TaxRefund / JPrefund / PIE VAT 建議優先綁定「Mastercard」或「JCB」（通常會依比例退還或較不易遇到 Visa 小額刷退與跨境處理費爭議）。另外記得：店內刷卡買單時也一律選「日圓 JPY」結帳，千萬別選港幣！',
      en: 'For Global Blue, use JCB to bypass DCC traps. For J-TaxRefund / JPrefund / PIE VAT, Mastercard or JCB is generally preferred over Visa for foreign refund fee handling. Also always pay in JPY at store registers.',
    },
  },
  {
    id: 'faq_new_rules_2026',
    category: 'rules',
    q: {
      zh: '2026/11 新制取消了消耗品密封袋與 50 萬上限，那藥妝和零食可以在日本打開吃嗎？',
      en: 'Since sealed consumable bags and the ¥500k cap are gone, can I open snacks or cosmetics in Japan?',
    },
    a: {
      zh: '不行！雖然取消了麻煩的透明密封袋與同日 50 萬日圓上限，但免稅本質仍是「帶出日本境外消費」，因此「出境前依然嚴禁在日本國內拆封使用或食用」。此外，購買隔日起算 90 天內必須帶離日本並完成海關查驗。',
      en: 'No! Even without sealed bags or the ¥500k daily cap, tax-free items MUST remain unopened/unused until you depart Japan, and must be exported within 90 days of purchase.',
    },
  },
];

const DEMO_TRIP = {
  trip: {
    tripName: '東京秋葉原・銀座購物行 (示範行程)',
    airportCode: 'HND',
    departureDate: '2026-12-18',
    preferredPayout: 'card',
    heldCards: ['visa', 'mastercard'], // intentionally omits jcb to showcase Global Blue DCC alert
    noCreditCard: false,
  },
  receipts: [
    {
      id: 'demo-1',
      storeName: '唐吉訶德 新宿歌舞伎町店',
      platformId: 'jtaxrefund',
      purchaseDate: '2026-12-07',
      amountIncl: 33000,
      taxRate: 0.1,
      storeFeePct: 0,
      payoutMethod: 'card',
      status: 'registered',
      receiptNo: 'JT-882910',
      notes: '藥妝與電器已掃 QR 綁定 Mastercard，保留收據。',
    },
    {
      id: 'demo-2',
      storeName: 'Yodobashi 秋葉原店',
      platformId: 'globalblue',
      purchaseDate: '2026-12-08',
      amountIncl: 88000,
      taxRate: 0.1,
      storeFeePct: 2.3,
      payoutMethod: 'cash_airport', // triggers HND + Global Blue Cash conflict!
      status: 'purchased',
      receiptNo: 'GB-441092',
      notes: '買了相機鏡頭，原本想在羽田機場領現（系統會提醒羽田無法領現！）。',
    },
    {
      id: 'demo-3',
      storeName: '3COINS 原宿旗艦店',
      platformId: 'jprefund',
      purchaseDate: '2026-12-08',
      amountIncl: 11000,
      taxRate: 0.1,
      storeFeePct: 1.0,
      payoutMethod: 'cash_airport',
      status: 'registered',
      receiptNo: 'JP-192045',
      notes: '已於網頁確認設定為 Cash at Airport（Self Tax Refund 機台可領）。',
    },
    {
      id: 'demo-4',
      storeName: '三井 Outlet Park 木更津',
      platformId: 'pievat',
      purchaseDate: '2026-12-09',
      amountIncl: 55000,
      taxRate: 0.1,
      storeFeePct: 2.5,
      payoutMethod: 'pie_wallet',
      status: 'purchased',
      receiptNo: 'PIE-77312',
      notes: '尚未掃進 PIE VAT App，出境後需進 PIE Wallet 手動提領。',
    },
  ],
};

// === src/i18n.js ===
// Bilingual UI Dictionary (Traditional Chinese default / English)

const DICT = {
  zh: {
    appTitle: '日本退稅小幫手',
    appSubtitle: '2026/11 新制「先付後退」全流程管家',
    navDashboard: '總覽',
    navReceipts: '退稅單',
    navGuide: '步驟導引',
    navCalc: '比較計算',
    navFaq: '疑難排解',
    langSwitch: 'EN',
    demoBtn: '載入示範行程',
    resetBtn: '清空資料',
    exportBtn: '匯出備份',
    importBtn: '匯入備份',
    addReceiptBtn: '新增退稅單',

    // Trip Settings
    tripSettingsTitle: '行程與離境設定',
    tripNameLabel: '行程名稱',
    airportLabel: '離境機場（影響現金機台與 VJW Wi-Fi）',
    departureDateLabel: '離境日期（檢查 90 天期限）',
    preferredPayoutLabel: '偏好退稅方式',
    heldCardsLabel: '持有卡別（用於智慧偵測 DCC 與手續費建議）',
    noCardLabel: '無本人信用卡（或同行親友無卡）',
    fxRateLabel: '匯率參考（1 JPY ≈ HKD）',
    payoutCard: '退至信用卡／數位帳戶',
    payoutCash: '機場領現金（Cash Japan / Self Tax Refund）',

    // KPIs
    kpiTotalSpent: '累計含稅消費',
    kpiGrossTax: '帳面可退消費稅',
    kpiEstNet: '預估實拿淨退稅',
    kpiProgress: '海關與領款完成度',
    kpiEligibleReceipts: '合格退稅單',

    // Alerts
    alertsTitle: '智慧避雷與行動提醒',
    noAlertsTitle: '目前設定與單據一切順利！',
    noAlertsBody: '別忘了在離境當天「先通過海關亮綠燈，再託運行李」。',

    // Platform Summary
    platformOverviewTitle: '四大平台單據分佈與快速入口',
    receiptCountUnit: '筆',
    openOfficialSite: '開啟平台網頁',
    appRequiredBadge: '需裝 App',
    webOnlyBadge: '純網頁免裝 App',
    noCvvBadge: '免填 CVV',
    cvvRequiredBadge: '需填 CVV 驗證',

    // Receipts Tab
    receiptsTitle: '退稅單據管理',
    filterAll: '全部',
    quickPresetTitle: '點選常見店家快速帶入平台與預估手續費',
    formTitleNew: '新增退稅消費單據',
    formTitleEdit: '編輯退稅單據',
    storeNameLabel: '店家名稱',
    platformLabel: '退稅平台',
    purchaseDateLabel: '購買日期',
    amountInclLabel: '含稅消費總額 (JPY)',
    taxRateLabel: '消費稅率',
    taxRate10: '10%（一般商品／電器／藥妝）',
    taxRate8: '8%（食品／飲料輕減稅率）',
    storeFeeLabel: '第一層：店家／平台基本手續費 (%)',
    payoutMethodLabel: '預計退稅管道',
    payoutMethodCard: '信用卡退刷',
    payoutMethodCashAirport: '機場現金機台',
    payoutMethodCityCash: '市區櫃台領現 (僅 Global Blue 指定店)',
    payoutMethodPieWallet: 'PIE Wallet 錢包提領 (PIE VAT)',
    receiptNoLabel: '單據編號／備註追蹤碼 (選填)',
    notesLabel: '備註（優惠券／放置行李箱位置等）',
    saveReceipt: '儲存單據',
    cancelEdit: '取消',
    scanTitle: '收據拍照 / 上傳與自動辨識（QR + OCR）',
    scanPrivacy: '🔒 照片僅於本機瀏覽器壓縮與辨識，不會上傳至任何伺服器。',
    scanCameraBtn: '📷 拍照掃描收據',
    scanUploadBtn: '🖼️ 上傳收據圖片',
    scanRescanBtn: '✨ 重新辨識文字 (OCR)',
    scanRemovePhotoBtn: '🗑️ 移除照片',
    viewPhotoBtn: '🖼️ 查看收據照片',
    openQrLinkBtn: '🔗 開啟退稅 QR 連結 ↗',
    scanReadingImg: '正在壓縮收據圖片…',
    scanQrChecking: '正在掃描退稅 QR Code…',
    scanOcrRunning: '正在辨識日文/英文收據文字',
    scanAutoFillDone: '已依收據自動帶入欄位（請核對金額與店家名稱）',
    scanPhotoSaved: '已附帶收據照片並完成 QR 掃描',
    scanOcrOffline: '無法載入線上 OCR 引擎（目前可能離線），照片已保留，請手動輸入金額。',
    storageQuotaWarn: '瀏覽器本機空間已滿：已改為僅儲存單據文字資料（未保存此照片）。',
    livePreviewTitle: '即時退稅試算預覽',
    eligibleYes: '符合門檻（未稅 ≥ ¥5,000）',
    eligibleNo: '未達門檻（未稅需滿 ¥5,000）',
    emptyReceiptsTitle: '尚未登錄任何退稅單據',
    emptyReceiptsBody: '點擊上方「新增退稅單」開始記錄消費，或點擊「載入示範行程」體驗完整衝突偵測與計算。',
    nextStepLabel: '下一步建議',
    revertStatusBtn: '← 返回上一步',
    advanceStatusBtn: '完成並進入下一步 →',
    stepClickHint: '（可點擊任意步驟直接切換或返回修正）',
    statusFieldLabel: '目前退稅進度',
    stepCautionLabel: '防雷提醒',
    stepNextPreviewLabel: '下一步預告',
    editBtn: '編輯',
    deleteBtn: '刪除',

    statusLabels: {
      purchased: '1. 已購物未登錄',
      registered: '2. 已登錄平台',
      customs_cleared: '3. 海關亮綠燈',
      refunded: '4. 已領現 / 已入帳',
    },

    // Guide Tab
    guideTitle: '日本 2026/11 新制：分步退稅實戰指南',
    criticalWarningTitle: '⚠️ 機場鐵則：絕對先過海關查驗，才能去託運行李！',
    criticalWarningBody: '若先託運行李才刷退稅機台且抽中「紅燈人工查驗」，將無法拿出商品給海關看而直接喪失退稅資格！',
    customsSimTitle: '離境機場海關查驗互動指南（依你選擇的機場動態切換）',
    greenLightBtn: '🟢 亮綠燈（免查驗）',
    redLightBtn: '🔴 亮紅燈（抽中人工查驗）',
    greenLightDesc: '恭喜！系統已確認你的免稅商品離境資格。現在可以安心前往航空公司櫃檯託運行李；若選擇機場領現，請於通過隨身安檢後前往管制區內的對應現金機台刷護照領鈔。',
    redLightDesc: '別緊張，這只是系統隨機抽查或高單價商品例行核對！請攜帶「護照、登機證與所有未拆封的免稅商品」，前往旁邊的海關人工查驗櫃檯開箱核對。完成人工放行後，再去航空公司託運行李。',
    platformChecklistTitle: '依你行程中出現的平台展開專屬步驟',
    airsideKioskTitle: '過安檢後：現金領取機台對照',
    guidePrevPhase: '← 上一個階段',
    guideNextPhase: '下一個階段 →',
    guideShowAll: '展開全部 5 階段',
    guideFocusMode: '分步聚焦模式（一次一步）',
    resetChecklistBtn: '重設勾選進度',

    // Compare & Calc Tab
    calcTitle: '兩層手續費試算器（退信用卡 vs 機場領現）',
    calcInputLabel: '輸入含稅消費金額 (JPY)',
    calcFeeLabel: '店家／平台第一層手續費 (%)',
    calcResultCard: '方案 A：退信用卡／數位帳戶',
    calcResultCash: '方案 B：機場機台領現金',
    platformTableTitle: '四大退稅平台深度比較',
    airportMatrixTitle: '日本 8 大機場現金機台 & VJW Wi-Fi 支援矩陣',
    storeDirectoryTitle: '熱門連鎖店家平台與優惠券參考表',
    searchStorePlaceholder: '搜尋店家（如：唐吉訶德、Bic、藥妝、百貨…）',

    // FAQ Tab
    faqTitle: '常見卡關與防踩雷 Q&A',
    searchFaqPlaceholder: '搜尋關鍵字（如：CVV、羽田、上一頁、DCC、託運…）',
    sourceFooter: '制度與實務要點參考：beurlife.com（2026/11 日本退稅新制與四大平台攻略）及日本國稅廳／海關公開資訊。各店家手續費與機場機台支援狀況仍以現場公告為準。',
  },
  en: {
    appTitle: 'Japan Tax-Free Copilot',
    appSubtitle: 'Nov 2026 "Pay First, Refund Later" Step-by-Step Manager',
    navDashboard: 'Overview',
    navReceipts: 'Receipts',
    navGuide: 'Step-by-Step',
    navCalc: 'Compare & Calc',
    navFaq: 'FAQ',
    langSwitch: '繁中',
    demoBtn: 'Load Demo Trip',
    resetBtn: 'Clear All',
    exportBtn: 'Export JSON',
    importBtn: 'Import JSON',
    addReceiptBtn: 'Add Receipt',

    tripSettingsTitle: 'Trip & Departure Settings',
    tripNameLabel: 'Trip Name',
    airportLabel: 'Departure Airport (Determines Cash Kiosks & VJW Wi-Fi)',
    departureDateLabel: 'Departure Date (90-Day Limit Check)',
    preferredPayoutLabel: 'Preferred Payout Method',
    heldCardsLabel: 'Cards Held (For DCC & Fee Conflict Alerts)',
    noCardLabel: 'No Personal Credit Card (or companion has no card)',
    fxRateLabel: 'FX Reference (1 JPY ≈ HKD)',
    payoutCard: 'Credit Card / Digital Wallet',
    payoutCash: 'Airport Cash Kiosk (Cash Japan / Self Tax Refund)',

    kpiTotalSpent: 'Total Tax-Incl. Spend',
    kpiGrossTax: 'Gross Consumption Tax',
    kpiEstNet: 'Est. Net Refund',
    kpiProgress: 'Customs & Payout Progress',
    kpiEligibleReceipts: 'Eligible Receipts',

    alertsTitle: 'Smart Alerts & Action Items',
    noAlertsTitle: 'No conflicts detected!',
    noAlertsBody: 'Remember on departure day: Clear customs (Green Light) BEFORE dropping checked bags.',

    platformOverviewTitle: '4 Major Refund Platforms Overview',
    receiptCountUnit: 'slips',
    openOfficialSite: 'Open Platform Web',
    appRequiredBadge: 'App Required',
    webOnlyBadge: 'Web Only (No App)',
    noCvvBadge: 'No CVV Needed',
    cvvRequiredBadge: 'CVV Required',

    receiptsTitle: 'Tax-Free Receipts Tracker',
    filterAll: 'All',
    quickPresetTitle: 'Tap a store preset to auto-fill platform & typical fee',
    formTitleNew: 'Add Tax-Free Receipt',
    formTitleEdit: 'Edit Receipt',
    storeNameLabel: 'Store Name',
    platformLabel: 'Refund Platform',
    purchaseDateLabel: 'Purchase Date',
    amountInclLabel: 'Tax-Inclusive Total (JPY)',
    taxRateLabel: 'Consumption Tax Rate',
    taxRate10: '10% (General Goods / Electronics / Cosmetics)',
    taxRate8: '8% (Food & Non-Alcoholic Beverages)',
    storeFeeLabel: 'Layer 1: Store / Platform Fee (%)',
    payoutMethodLabel: 'Target Payout Channel',
    payoutMethodCard: 'Credit Card Refund',
    payoutMethodCashAirport: 'Airport Cash Kiosk',
    payoutMethodCityCash: 'City-Center Cash (Global Blue Select Stores)',
    payoutMethodPieWallet: 'PIE Wallet Withdraw (PIE VAT)',
    receiptNoLabel: 'Slip ID / Ref Code (Optional)',
    notesLabel: 'Notes (Coupons / Which suitcase)',
    saveReceipt: 'Save Receipt',
    cancelEdit: 'Cancel',
    scanTitle: 'Scan / Upload Receipt (QR + OCR Auto-Fill)',
    scanPrivacy: '🔒 Photos are compressed and scanned locally in your browser—never uploaded.',
    scanCameraBtn: '📷 Take Receipt Photo',
    scanUploadBtn: '🖼️ Upload Receipt Image',
    scanRescanBtn: '✨ Re-scan Text (OCR)',
    scanRemovePhotoBtn: '🗑️ Remove Photo',
    viewPhotoBtn: '🖼️ View Receipt Photo',
    openQrLinkBtn: '🔗 Open Tax-Free QR Link ↗',
    scanReadingImg: 'Compressing receipt image…',
    scanQrChecking: 'Scanning for Tax-Free QR code…',
    scanOcrRunning: 'Running Japanese/English OCR',
    scanAutoFillDone: 'Auto-filled fields from receipt (please double-check)',
    scanPhotoSaved: 'Receipt photo attached & QR checked',
    scanOcrOffline: 'OCR engine unavailable offline—photo kept, please enter amount manually.',
    storageQuotaWarn: 'Browser storage full: saved receipt details without the photo.',
    livePreviewTitle: 'Live Refund Estimate',
    eligibleYes: 'Eligible (Pre-tax ≥ ¥5,000)',
    eligibleNo: 'Below Minimum (Pre-tax must be ≥ ¥5,000)',
    emptyReceiptsTitle: 'No receipts logged yet',
    emptyReceiptsBody: 'Tap "Add Receipt" to track a purchase, or "Load Demo Trip" to test conflict detection.',
    nextStepLabel: 'Next Action',
    revertStatusBtn: '← Previous Step',
    advanceStatusBtn: 'Complete & Next Step →',
    stepClickHint: '(Tap any step to jump or reverse)',
    statusFieldLabel: 'Current Refund Step',
    stepCautionLabel: 'Watch Out',
    stepNextPreviewLabel: 'Up Next',
    editBtn: 'Edit',
    deleteBtn: 'Delete',

    statusLabels: {
      purchased: '1. Purchased',
      registered: '2. Registered',
      customs_cleared: '3. Customs Cleared',
      refunded: '4. Paid / Refunded',
    },

    guideTitle: 'Nov 2026 Japan Tax-Free: Step-by-Step Guide',
    criticalWarningTitle: '⚠️ Golden Rule: Clear Customs BEFORE Checking Baggage!',
    criticalWarningBody: 'If you drop your bags first and trigger a Red Light customs inspection, you cannot show your items and will lose your refund!',
    customsSimTitle: 'Airport Customs Simulator (Tailored to Your Selected Airport)',
    greenLightBtn: '🟢 Green Light (Pass)',
    redLightBtn: '🔴 Red Light (Inspection)',
    greenLightDesc: 'Clear! Your export is confirmed electronically. Proceed to airline check-in to drop bags. If claiming cash, visit your supported kiosk airside after security.',
    redLightDesc: 'Stay calm—this is a routine random or high-value check. Take your passport, boarding pass, and unopened tax-free goods to the staffed customs counter for inspection BEFORE checking your bags.',
    platformChecklistTitle: 'Platform-Specific Registration Steps (Highlighted for Your Trip)',
    airsideKioskTitle: 'Airside Cash Kiosk Guide',
    guidePrevPhase: '← Previous Phase',
    guideNextPhase: 'Next Phase →',
    guideShowAll: 'Show All 5 Phases',
    guideFocusMode: 'Step-by-Step Mode (One Phase)',
    resetChecklistBtn: 'Reset Checklist',

    calcTitle: 'Two-Layer Fee Calculator (Card vs Airport Cash)',
    calcInputLabel: 'Tax-Inclusive Spend (JPY)',
    calcFeeLabel: 'Layer 1 Store / Platform Fee (%)',
    calcResultCard: 'Option A: Credit Card / Digital Payout',
    calcResultCash: 'Option B: Airport Cash Kiosk',
    platformTableTitle: '4-Platform Feature & Fee Comparison',
    airportMatrixTitle: 'Japan 8-Airport Cash Kiosk & VJW Wi-Fi Matrix',
    storeDirectoryTitle: 'Popular Stores, Platforms & Coupon Hints',
    searchStorePlaceholder: 'Search stores (Don Quijote, Bic, Department store...)',

    faqTitle: 'Troubleshooting & Pitfalls FAQ',
    searchFaqPlaceholder: 'Search FAQ (CVV, Haneda, Back button, DCC, Luggage...)',
    sourceFooter: 'Policy & practical reference: beurlife.com (Nov 2026 Japan Tax-Free & 4-Platform Guide) and Japan Customs guidelines. Always verify in-store fee notices.',
  },
};

function t(lang, key) {
  const dict = DICT[lang] || DICT.zh;
  return dict[key] !== undefined ? dict[key] : (DICT.zh[key] || key);
}

function pick(lang, obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.zh || obj.en || '';
}

// === src/calculator.js ===
const STATUS_ORDER = ['purchased', 'registered', 'customs_cleared', 'refunded'];


/**
 * Determine which airport cash kiosk system can dispense cash for a platform at an airport.
 * @returns {'Cash Japan' | 'Self Tax Refund' | null}
 */
function resolveCashKiosk(platformId, airportCode) {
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
function calculateRefund({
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
function daysBetween(dateStrA, dateStrB) {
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
function analyzeTripAlerts(trip, receipts = []) {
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
function getReceiptNextStep(receipt, airportCode, lang = 'zh') {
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
function stepReceiptStatus(currentStatus, delta) {
  const idx = STATUS_ORDER.indexOf(currentStatus);
  const safeIdx = idx === -1 ? 0 : idx;
  const nextIdx = Math.max(0, Math.min(STATUS_ORDER.length - 1, safeIdx + delta));
  return STATUS_ORDER[nextIdx];
}

/**
 * Structured, crystal-clear step details for each receipt card.
 */
function getReceiptStepDetail(receipt, airportCode, lang = 'zh') {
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

function summarizeTrip(trip, receipts = []) {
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

// === src/receiptParser.js ===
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

function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return /^https?:\/\/[^\s]+$/i.test(url.trim());
}

function detectPlatformFromUrl(url) {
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
function parseReceiptText(rawText = '', qrUrl = '', lang = 'zh') {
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

// === src/scanner.js ===
const loadedScripts = new Map();

function loadScriptOnce(src) {
  if (loadedScripts.has(src)) return loadedScripts.get(src);
  const promise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loadedScripts.delete(src);
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(s);
  });
  loadedScripts.set(src, promise);
  return promise;
}

function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid image format'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Resize and compress a receipt photo in the browser so it fits comfortably in localStorage
 * and produces crisp contrast for QR + OCR recognition.
 */
async function compressReceiptImage(file, maxWidth = 960, quality = 0.72) {
  const img = await fileToImage(file);
  const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const sizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);
  return { dataUrl, canvas, width, height, sizeKB };
}

/**
 * Detect a QR code from a canvas using native BarcodeDetector or lazy-loaded jsQR.
 */
async function detectQrFromCanvas(canvas) {
  try {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const codes = await detector.detect(canvas);
      if (codes && codes.length && codes[0].rawValue) {
        return String(codes[0].rawValue).trim();
      }
    }
  } catch {
    // Fall through to jsQR
  }

  try {
    if (typeof window !== 'undefined' && !window.jsQR) {
      await loadScriptOnce('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js');
    }
    if (typeof window !== 'undefined' && typeof window.jsQR === 'function') {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const qr = window.jsQR(imgData.data, imgData.width, imgData.height);
      if (qr && qr.data) return String(qr.data).trim();
    }
  } catch {
    // Ignore offline QR library load failures cleanly
  }

  return '';
}

/**
 * Run client-side Japanese + English OCR on a compressed receipt image via lazy-loaded Tesseract.js.
 */
async function recognizeReceiptOcr(dataUrl, onProgress) {
  if (typeof window !== 'undefined' && !window.Tesseract) {
    await loadScriptOnce('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
  }
  if (typeof window === 'undefined' || !window.Tesseract) {
    throw new Error('OCR engine unavailable');
  }

  const res = await window.Tesseract.recognize(dataUrl, 'jpn+eng', {
    logger: (m) => {
      if (m && m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });
  return res?.data?.text || '';
}

// === src/store.js ===
const STORAGE_KEY = 'jp_tax_refund_v1';

function createDefaultState() {
  return {
    lang: 'zh',
    currency: 'HKD',
    fxRate: 0.051, // 1 JPY ≈ 0.051 HKD
    activeTab: 'dashboard',
    trip: {
      tripName: '我的日本退稅行程',
      airportCode: 'NRT',
      departureDate: '2026-12-20',
      preferredPayout: 'card',
      heldCards: ['mastercard'],
      noCreditCard: false,
    },
    receipts: [],
    checklistDone: {},
  };
}

function loadState(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  const fallback = createDefaultState();
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const migratedFx = !parsed.currency && parsed.fxRate === 0.215 ? 0.051 : parsed.fxRate;
    return {
      ...fallback,
      ...parsed,
      currency: 'HKD',
      fxRate: Number(migratedFx) > 0 ? Number(migratedFx) : fallback.fxRate,
      trip: { ...fallback.trip, ...(parsed.trip || {}) },
      receipts: Array.isArray(parsed.receipts) ? parsed.receipts : [],
      checklistDone: parsed.checklistDone && typeof parsed.checklistDone === 'object' ? parsed.checklistDone : {},
    };
  } catch {
    return fallback;
  }
}

function saveState(state, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) return { ok: true };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return { ok: false, quotaExceeded: true, error: err };
  }
}

function createDemoState(currentState) {
  return {
    ...currentState,
    trip: structuredClone(DEMO_TRIP.trip),
    receipts: structuredClone(DEMO_TRIP.receipts),
  };
}

function validateImportedPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid backup JSON object');
  }
  if (!payload.trip || typeof payload.trip !== 'object') {
    throw new Error('Missing trip settings in backup JSON');
  }
  if (!Array.isArray(payload.receipts)) {
    throw new Error('Missing receipts array in backup JSON');
  }
  return {
    trip: payload.trip,
    receipts: payload.receipts,
    checklistDone: payload.checklistDone && typeof payload.checklistDone === 'object' ? payload.checklistDone : {},
    fxRate: Number(payload.fxRate) > 0 ? Number(payload.fxRate) : 0.051,
  };
}

// === src/main.js ===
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
})();
