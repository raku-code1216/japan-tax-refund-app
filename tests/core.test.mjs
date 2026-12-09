import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeTripAlerts,
  calculateRefund,
  daysBetween,
  getReceiptNextStep,
  resolveCashKiosk,
  summarizeTrip,
} from '../src/calculator.js';
import { DEMO_TRIP } from '../src/data/domain.js';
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
