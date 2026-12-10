import { DEMO_TRIP } from './data/domain.js';

export const STORAGE_KEY = 'jp_tax_refund_v1';

export function createDefaultState() {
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

export function loadState(storage = typeof window !== 'undefined' ? window.localStorage : null) {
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

export function saveState(state, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) return { ok: true };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return { ok: false, quotaExceeded: true, error: err };
  }
}

export function createDemoState(currentState) {
  return {
    ...currentState,
    trip: structuredClone(DEMO_TRIP.trip),
    receipts: structuredClone(DEMO_TRIP.receipts),
  };
}

export function validateImportedPayload(payload) {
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
