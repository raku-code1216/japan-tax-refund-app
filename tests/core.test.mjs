import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeTripAlerts,
  calculateRefund,
  daysBetween,
  getReceiptNextStep,
  getReceiptStepDetail,
  stepReceiptStatus,
  resolveCashKiosk,
  summarizeTrip,
} from '../src/calculator.js';
import { DEMO_TRIP } from '../src/data/domain.js';
import { detectPlatformFromUrl, isSafeHttpUrl, parseReceiptText } from '../src/receiptParser.js';
import { createDefaultState, createDemoState, validateImportedPayload } from '../src/store.js';

test('calculateRefund handles 10% tax and ¥5,000 pre-tax eligibility threshold', () => {
  // ¥5,500 incl 10% tax => ¥5,000 pre-tax => eligible
  const ok = calculateRefund({
    amountIncl: 5500,
    taxRate: 0.1,
    platformId: 'jtaxrefund',
    storeFeePct: 0,
    payoutMethod: 'card',
    airportCode: 'NRT',
  });
  assert.equal(ok.preTax, 5000);
  assert.equal(ok.grossTax, 500);
  assert.equal(ok.eligible, true);
  assert.equal(ok.netRefund, 500);

  // ¥5,499 incl 10% tax => ¥4,999 pre-tax => NOT eligible
  const tooLow = calculateRefund({
    amountIncl: 5499,
    taxRate: 0.1,
    platformId: 'jtaxrefund',
    storeFeePct: 0,
    payoutMethod: 'card',
    airportCode: 'NRT',
  });
  assert.equal(tooLow.preTax, 4999);
  assert.equal(tooLow.eligible, false);
  assert.equal(tooLow.netRefund, 0);
});

test('calculateRefund handles 8% reduced tax rate and layer 1 store fees', () => {
  // ¥10,800 incl 8% => ¥10,000 pre-tax, ¥800 tax, 1% store fee = ¥100 => ¥700 net
  const res = calculateRefund({
    amountIncl: 10800,
    taxRate: 0.08,
    platformId: 'jtaxrefund',
    storeFeePct: 1,
    payoutMethod: 'card',
    airportCode: 'KIX',
  });
  assert.equal(res.preTax, 10000);
  assert.equal(res.grossTax, 800);
  assert.equal(res.layer1Fee, 100);
  assert.equal(res.netRefund, 700);
});

test('resolveCashKiosk enforces airport & platform compatibility', () => {
  assert.equal(resolveCashKiosk('globalblue', 'NRT'), 'Cash Japan');
  assert.equal(resolveCashKiosk('globalblue', 'KIX'), 'Cash Japan');
  assert.equal(resolveCashKiosk('globalblue', 'HND'), null);
  assert.equal(resolveCashKiosk('globalblue', 'OKA'), null);
  assert.equal(resolveCashKiosk('jtaxrefund', 'HND'), 'Self Tax Refund');
  assert.equal(resolveCashKiosk('jtaxrefund', 'KIX'), 'Cash Japan');
  assert.equal(resolveCashKiosk('pievat', 'NRT'), null);
  assert.equal(resolveCashKiosk('jtaxrefund', 'OTHER'), null);
});

test('calculateRefund applies Self Tax Refund (~1.1%) vs Cash Japan (~10% of tax) rounding to ¥10', () => {
  const selfRes = calculateRefund({
    amountIncl: 55000,
    taxRate: 0.1,
    platformId: 'jtaxrefund',
    storeFeePct: 0,
    payoutMethod: 'cash_airport',
    airportCode: 'HND',
  });
  assert.equal(selfRes.cashSupported, true);
  assert.equal(selfRes.kioskSystem, 'Self Tax Refund');
  assert.equal(selfRes.netRefund % 10, 0);
  assert.ok(selfRes.netRefund < 5000 && selfRes.netRefund > 4000);

  const cjRes = calculateRefund({
    amountIncl: 55000,
    taxRate: 0.1,
    platformId: 'globalblue',
    storeFeePct: 2.3,
    payoutMethod: 'cash_airport',
    airportCode: 'KIX',
  });
  assert.equal(cjRes.cashSupported, true);
  assert.equal(cjRes.kioskSystem, 'Cash Japan');
  assert.equal(cjRes.netRefund % 10, 0);

  const unsupported = calculateRefund({
    amountIncl: 55000,
    taxRate: 0.1,
    platformId: 'globalblue',
    storeFeePct: 2.3,
    payoutMethod: 'cash_airport',
    airportCode: 'HND',
  });
  assert.equal(unsupported.cashSupported, false);
  assert.equal(unsupported.netRefund, 0);
});

test('analyzeTripAlerts detects HND+GlobalBlue cash conflict, 90-day limit, and PIE VAT cash conflict', () => {
  const alerts = analyzeTripAlerts(DEMO_TRIP.trip, DEMO_TRIP.receipts);
  const ids = alerts.map((a) => a.id);
  assert.ok(ids.includes('alert-airport-cash-demo-2'), 'Should detect Global Blue cash conflict at HND');
  assert.ok(ids.includes('alert-unreg-demo-4'), 'Should detect pending PIE VAT registration');

  const edgeTrip = {
    airportCode: 'NRT',
    departureDate: '2027-04-01',
    heldCards: ['visa'],
    noCreditCard: false,
  };
  const edgeReceipts = [
    {
      id: 'r1',
      storeName: 'Outlet',
      platformId: 'pievat',
      purchaseDate: '2026-12-01', // > 90 days before 2027-04-01
      amountIncl: 4400, // < 5000 pre-tax
      taxRate: 0.1,
      storeFeePct: 2.5,
      payoutMethod: 'cash_airport',
      status: 'customs_cleared',
    },
    {
      id: 'r2',
      storeName: 'Isetan',
      platformId: 'globalblue',
      purchaseDate: '2027-03-20',
      amountIncl: 55000,
      taxRate: 0.1,
      storeFeePct: 2.2,
      payoutMethod: 'card',
      status: 'registered',
    },
  ];
  const edgeAlerts = analyzeTripAlerts(edgeTrip, edgeReceipts);
  const edgeIds = edgeAlerts.map((a) => a.id);
  assert.ok(edgeIds.includes('alert-visa-only'));
  assert.ok(edgeIds.includes('alert-min-r1'));
  assert.ok(edgeIds.includes('alert-pie-cash-r1'));
  assert.ok(edgeIds.includes('alert-90d-r1'));
  assert.ok(edgeIds.includes('alert-pie-withdraw-r1'));
  assert.ok(edgeIds.includes('alert-gb-dcc-r2'));
});

test('summarizeTrip & getReceiptNextStep & store helpers behave accurately', () => {
  const summary = summarizeTrip(DEMO_TRIP.trip, DEMO_TRIP.receipts);
  assert.equal(summary.totalSpentIncl, 33000 + 88000 + 11000 + 55000);
  assert.equal(summary.eligibleCount, 4);
  assert.equal(summary.customsClearedOrDone, 0);

  const stepZh = getReceiptNextStep(DEMO_TRIP.receipts[1], 'HND', 'zh');
  assert.ok(stepZh.includes('HND'));

  const base = createDefaultState();
  const demo = createDemoState(base);
  assert.equal(demo.receipts.length, 4);
  assert.equal(daysBetween('2026-12-01', '2026-12-10'), 9);

  assert.throws(() => validateImportedPayload({}), /Missing trip/);
  const valid = validateImportedPayload({ trip: demo.trip, receipts: demo.receipts });
  assert.equal(valid.receipts.length, 4);
});

test('detectPlatformFromUrl & isSafeHttpUrl validate safe links and detect 4 platforms', () => {
  assert.equal(isSafeHttpUrl('https://j-taxrefund.com/abc'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(detectPlatformFromUrl('https://j-taxrefund.com/r/123'), 'jtaxrefund');
  assert.equal(detectPlatformFromUrl('https://jprefund.com/tax?id=9'), 'jprefund');
  assert.equal(detectPlatformFromUrl('https://www.globalblue.com/refund/xyz'), 'globalblue');
  assert.equal(detectPlatformFromUrl('https://pievat.com/receipt/55'), 'pievat');
  assert.equal(detectPlatformFromUrl('javascript:alert(1)'), null);
});

test('parseReceiptText extracts Japanese store, tax-inclusive total, Reiwa/ISO dates, and QR priority', () => {
  const donki = parseReceiptText(`
    ドン・キホーテ 新宿歌舞伎町店
    2026年12月8日 19:42
    No. 882910
    小計 ¥30,000
    消費税10% ¥3,000
    税込合計 ¥33,000
    お預り ¥35,000
  `);
  assert.equal(donki.storePresetId, 'donki');
  assert.equal(donki.platformId, 'jtaxrefund');
  assert.equal(donki.storeFeePct, 0);
  assert.equal(donki.amountIncl, 33000);
  assert.equal(donki.purchaseDate, '2026-12-08');
  assert.equal(donki.taxRate, 0.1);
  assert.equal(donki.receiptNo, '882910');

  const foodReiwa = parseReceiptText(`
    マツモトキヨシ 渋谷店
    令和8年12月9日
    8% 軽減税率対象
    合計 6,480円
  `, 'https://jprefund.com/slip/999');
  assert.equal(foodReiwa.storePresetId, 'matsukiyo');
  assert.equal(foodReiwa.platformId, 'jprefund'); // QR URL overrides store preset default
  assert.equal(foodReiwa.amountIncl, 6480);
  assert.equal(foodReiwa.purchaseDate, '2026-12-09');
  assert.equal(foodReiwa.taxRate, 0.08);
  assert.equal(foodReiwa.qrUrl, 'https://jprefund.com/slip/999');
});

test('stepReceiptStatus moves forward & backward and clamps cleanly', () => {
  assert.equal(stepReceiptStatus('purchased', 1), 'registered');
  assert.equal(stepReceiptStatus('registered', -1), 'purchased');
  assert.equal(stepReceiptStatus('purchased', -1), 'purchased');
  assert.equal(stepReceiptStatus('refunded', 1), 'refunded');
  assert.equal(stepReceiptStatus('refunded', -1), 'customs_cleared');
});

test('getReceiptStepDetail returns structured step number, action, caution, and preview', () => {
  const d = getReceiptStepDetail(DEMO_TRIP.receipts[0], 'HND', 'zh');
  assert.equal(d.stepNumber, 2);
  assert.equal(d.totalSteps, 4);
  assert.ok(d.title.includes('2／4'));
  assert.ok(d.caution.includes('託運行李'));
});
