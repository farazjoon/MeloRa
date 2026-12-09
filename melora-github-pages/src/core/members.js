'use strict';
/**
 * سرویس اعضا — عملیات افزودن/ویرایش/حذف به‌صورت خالص (بدون DOM).
 * هر تابع یک state جدید برمی‌گرداند (immutable) تا تست‌پذیر و قابل بازگردانی باشد.
 */
const { MAX_MEMBERS } = require('./engine.js');
const { sanitizeMember } = require('./storage.js');

function makeId(seed) {
  const rnd = Math.random().toString(36).slice(2, 7);
  return 'm-' + (seed || Date.now()).toString(36) + rnd;
}

function upsertMember(state, input, id) {
  const clean = sanitizeMember({ ...input, id: id || input.id || makeId() });
  if (!clean) return { ok: false, error: 'invalid', state };
  const members = state.members.slice();
  const idx = members.findIndex(m => m.id === clean.id);
  if (idx === -1) {
    if (members.length >= MAX_MEMBERS) return { ok: false, error: 'maxMembers', state };
    members.push(clean);
  } else {
    members[idx] = clean;
  }
  return { ok: true, error: null, state: { ...state, members }, member: clean };
}

function addMember(state, input) { return upsertMember(state, input); }
function updateMember(state, id, input) { return upsertMember(state, input, id); }

function removeMember(state, id) {
  const members = state.members.filter(m => m.id !== id);
  const weekPlan = { ...state.weekPlan };
  for (const k of Object.keys(weekPlan)) if (weekPlan[k] === id) delete weekPlan[k];
  return { ok: members.length !== state.members.length, state: { ...state, members, weekPlan } };
}

function togglePantry(state, ingredientId, on) {
  const has = state.pantry.includes(ingredientId);
  const pantry = on === undefined ? (has ? state.pantry.filter(x => x !== ingredientId) : [...state.pantry, ingredientId])
                                  : (on ? [...new Set([...state.pantry, ingredientId])] : state.pantry.filter(x => x !== ingredientId));
  return { ...state, pantry };
}

function setShopping(state, enabled) { return { ...state, shoppingEnabled: enabled === true }; }

module.exports = { makeId, upsertMember, addMember, updateMember, removeMember, togglePantry, setShopping };
