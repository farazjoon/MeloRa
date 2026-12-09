'use strict';
/** ذخیره‌سازی محلی با اعتبارسنجی سخت‌گیرانه؛ داده خراب هرگز برنامه را نمی‌شکند. */
const { MAX_MEMBERS, normalizeMember } = require('./engine.js');

const STORAGE_KEY = 'family-meal-v0.1-state';

const defaultState = Object.freeze({
  members: [],
  pantry: [],
  shoppingEnabled: false, // پیش‌فرض: خاموش
  portions: 1,
  weekPlan: {},
  version: 1
});

function sanitizeMember(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.id !== 'string' || !raw.id) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  const m = normalizeMember(raw);
  return {
    id: m.id,
    name: m.name.trim().slice(0, 40),
    diet: m.diet,
    allergens: m.allergens.filter(a => typeof a === 'string'),
    dislikes: m.dislikes.filter(a => typeof a === 'string')
  };
}

function validateState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const members = Array.isArray(raw.members)
    ? raw.members.map(sanitizeMember).filter(Boolean).slice(0, MAX_MEMBERS)
    : [];
  const pantry = Array.isArray(raw.pantry) ? [...new Set(raw.pantry.filter(x => typeof x === 'string'))] : [];
  const weekPlan = raw.weekPlan && typeof raw.weekPlan === 'object' && !Array.isArray(raw.weekPlan) ? { ...raw.weekPlan } : {};
  return {
    members,
    pantry,
    shoppingEnabled: raw.shoppingEnabled === true,
    portions: Math.min(10, Math.max(1, Number(raw.portions) || 1)),
    weekPlan,
    version: 1
  };
}

function memoryStorage() {
  const map = new Map();
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) };
}

function loadState(storage) {
  try {
    if (!storage) return { ...defaultState };
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultState };
    return validateState(JSON.parse(raw)) || { ...defaultState };
  } catch (e) {
    return { ...defaultState };
  }
}

function saveState(storage, state) {
  try {
    if (!storage) return false;
    const clean = validateState(state);
    if (!clean) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch (e) {
    return false;
  }
}

function clearState(storage) {
  try { if (storage) storage.removeItem(STORAGE_KEY); return true; } catch (e) { return false; }
}

module.exports = { STORAGE_KEY, defaultState, validateState, sanitizeMember, memoryStorage, loadState, saveState, clearState };
