'use strict';
/**
 * برنامه هفتگی — هر روز می‌تواند یک دستورپخت داشته باشد.
 * پیشنهاد خودکار: انتخاب دستورپخت‌های مجاز با بیشترین تنوع گروه غذایی و بدون تکرار.
 */
const { recipes } = require('../data/recipes.js');
const { ingredients } = require('../data/ingredients.js');
const { recommendRecipes } = require('./engine.js');

const DAYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

function scoreRecipe(recipe) {
  const groups = new Set();
  for (const id of recipe.baseIngredients) for (const g of (ingredients[id] && ingredients[id].groups) || []) groups.add(g);
  return groups.size;
}

function autoPlanWeek(members, pantry, shoppingEnabled) {
  const allowed = recommendRecipes(members, pantry, shoppingEnabled).slice();
  allowed.sort((a, b) => scoreRecipe(b.recipe) - scoreRecipe(a.recipe));
  const plan = {};
  if (!allowed.length) return plan;
  DAYS.forEach((d, i) => { plan[d] = allowed[i % allowed.length].recipe.id; });
  return plan;
}

function planSummary(plan) {
  const used = Object.values(plan).filter(Boolean);
  const unique = new Set(used);
  return { assigned: used.length, unique: unique.size, days: DAYS.length };
}

module.exports = { DAYS, scoreRecipe, autoPlanWeek, planSummary, recipes };
