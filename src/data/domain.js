// Authoritative Japan Nov 2026 "Pay First, Refund Later" Tax-Free Dataset
// Reference: beurlife.com (2026/11) & Japan Customs Nov 2026 Guidelines

export const TAX_FREE_THRESHOLD_JPY = 5000;
export const EXPORT_WINDOW_DAYS = 90;

export const PLATFORMS = {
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

export const AIRPORTS = {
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

export const STORE_PRESETS = [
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

export const GUIDE_PHASES = [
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

export const FAQS = [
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

export const DEMO_TRIP = {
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
