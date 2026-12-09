'use strict';
/**
 * موتور منطقی خالص (Pure Functions) — بدون هیچ وابستگی به DOM یا مرورگر.
 * قابل استفاده در Node.js (تست) و در مرورگر (پس از باندل شدن).
 * هر تابع ورودی می‌گیرد و خروجی برمی‌گرداند؛ state را تغییر نمی‌دهد.
 */
const { ingredients } = require('../data/ingredients.js');
const { recipes } = require('../data/recipes.js');

const MAX_MEMBERS = 30;

/** قوانین رژیم بر اساس «گروه غذایی» هر ماده؛ برای افزودن ماده جدید نیازی به تغییر این جدول نیست. */
const DIET_POLICY = {
  vegan:       { allow: ['grain', 'veg', 'protein', 'fat', 'nut'], forbidAnimal: true, forbidAnimalProducts: true },
  vegetarian:  { allow: ['grain', 'veg', 'protein', 'fat', 'nut', 'dairy'], forbidMeat: true },
  pescatarian: { allow: ['grain', 'veg', 'protein', 'fat', 'nut', 'dairy'], forbidMeat: true },
  flexitarian: { allow: ['grain', 'veg', 'protein', 'fat', 'nut', 'dairy'] },
  keto:        { allow: ['veg', 'protein', 'fat', 'nut', 'dairy'], forbidMeat: false },
  omnivore:    { allow: ['grain', 'veg', 'protein', 'fat', 'nut', 'dairy'] }
};

/** گروه‌های «گوشت/ماهی» که گیاه‌خوار و پسکاتاریان نمی‌توانند بخورند (سالمون ماهی است). */
const MEAT_IDS = ['salmon', 'chicken', 'beef', 'lamb', 'tuna', 'shrimp'];
const ANIMAL_PRODUCT_IDS = ['yogurt', 'egg', 'cheese', 'milk', 'butter', 'honey'];

function normalizeMember(member) {
  return {
    id: member.id,
    name: member.name,
    diet: member.diet || 'omnivore',
    allergens: Array.isArray(member.allergens) ? member.allergens : [],
    dislikes: Array.isArray(member.dislikes) ? member.dislikes : (member.excluded || [])
  };
}

/** آیا ماده اولیه با رژیم/آلرژی/پرهیز یک عضو سازگار است؟ (محافظه‌کارانه: ماده ناشناخته = ناسازگار) */
function isIngredientCompatible(ingredientId, member) {
  if (!member) return true;
  const m = normalizeMember(member);
  const ing = ingredients[ingredientId];
  if (!ing) return false;
  if (m.dislikes.includes(ingredientId)) return false;
  if (ing.allergens.some(a => m.allergens.includes(a))) return false;

  const policy = DIET_POLICY[m.diet] || DIET_POLICY.omnivore;
  const groups = ing.groups || [];
  if (policy.forbidAnimal && MEAT_IDS.includes(ingredientId)) return false;
  if (policy.forbidAnimalProducts && ANIMAL_PRODUCT_IDS.includes(ingredientId)) return false;
  if (policy.forbidMeat && MEAT_IDS.includes(ingredientId)) return false;
  if (m.diet === 'keto' && ['rice','lentils','chickpeas','wheatFlour','potato','carrot'].includes(ingredientId)) return false;
  if (groups.length && !groups.every(g => policy.allow.includes(g))) return false;
  return true;
}

function areIngredientsCompatible(ingredientIds, members) {
  return ingredientIds.every(id => members.every(m => isIngredientCompatible(id, m)));
}

/** دلیل ناسازگاری یک ماده با یک عضو (برای نمایش شفاف در رابط کاربری) */
function incompatibilityReason(ingredientId, member) {
  if (!member) return null;
  const m = normalizeMember(member);
  const ing = ingredients[ingredientId];
  if (!ing) return 'unknown';
  if (m.dislikes.includes(ingredientId)) return 'dislike';
  const hit = ing.allergens.find(a => m.allergens.includes(a));
  if (hit) return 'allergen:' + hit;
  if (!isIngredientCompatible(ingredientId, m)) return 'diet';
  return null;
}

/**
 * ارزیابی یک دستورپخت برای همه اعضا و انبار.
 * shoppingEnabled=false (پیش‌فرض): فقط دستورپختی مجاز است که همه مواد پایه‌اش در انبار باشد.
 * shoppingEnabled=true: مواد مفقود به‌عنوان «لیست خرید» پیشنهاد می‌شوند.
 */
function evaluateRecipe(recipe, members, pantryIds, shoppingEnabled) {
  const pantry = Array.isArray(pantryIds) ? pantryIds : [];
  const shopping = shoppingEnabled === true;
  const base = recipe.baseIngredients;
  const compatible = areIngredientsCompatible(base, members);
  const missing = base.filter(id => !pantry.includes(id));
  const cookable = missing.length === 0;
  const allowed = compatible && (shopping || cookable);

  const extrasByMember = {};
  const blockedByMember = {};
  for (const raw of members) {
    const m = normalizeMember(raw);
    const ok = [];
    const blocked = [];
    for (const ex of recipe.optionalExtras) {
      const extraId = typeof ex === 'string' ? ex : ex.id;
      const reason = incompatibilityReason(extraId, m);
      if (reason) { blocked.push({ id: extraId, reason }); continue; }
      if (!shopping && !pantry.includes(extraId)) { blocked.push({ id: extraId, reason: 'notInPantry' }); continue; }
      ok.push(extraId);
    }
    extrasByMember[m.id] = ok;
    blockedByMember[m.id] = blocked;
  }

  return {
    recipeId: recipe.id,
    compatible,
    missing,
    cookable,
    allowed,
    extrasByMember,
    blockedByMember,
    incompatibleMembers: members.filter(m => !areIngredientsCompatible(base, [m])).map(m => m.id)
  };
}

function recommendRecipes(members, pantryIds, shoppingEnabled) {
  if (!members || members.length === 0) return [];
  return recipes
    .map(r => ({ recipe: r, evaluation: evaluateRecipe(r, members, pantryIds, shoppingEnabled) }))
    .filter(item => item.evaluation.allowed);
}

/** مواد لازم برای خرید یک دستورپخت (پایه + افزودنی‌های مجاز اعضا) */
function shoppingList(recipe, members, pantryIds) {
  const pantry = Array.isArray(pantryIds) ? pantryIds : [];
  const ids = new Set(recipe.baseIngredients);
  for (const m of members) {
    for (const ex of recipe.optionalExtras) {
      const extraId = typeof ex === 'string' ? ex : ex.id;
      if (isIngredientCompatible(extraId, m)) ids.add(extraId);
    }
  }
  return [...ids].filter(id => !pantry.includes(id));
}

/** ارزش غذایی یک پرس + افزودنی‌ها (تخمین آموزشی، غیرپزشکی) */
function scaleNutrition(recipe, portions, extraIds) {
  const p = Math.max(1, Number(portions) || 1);
  const n = recipe.nutrition || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  const extras = (extraIds || []).map(id => ingredients[id]).filter(Boolean);
  const extraMacros = extras.reduce((acc, ing) => {
    const e = ing.nutrition || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    for (const k of ['calories', 'protein', 'carbs', 'fat', 'fiber']) acc[k] += e[k] || 0;
    return acc;
  }, { calories: 22, protein: 2, carbs: 2, fat: 1, fiber: 0 });
  return {
    calories: Math.round((n.calories + extraMacros.calories) * p),
    protein: Math.round((n.protein + extraMacros.protein) * p),
    carbs: Math.round((n.carbs + extraMacros.carbs) * p),
    fat: Math.round((n.fat + extraMacros.fat) * p),
    fiber: Math.round((n.fiber + extraMacros.fiber) * p),
    portions: p,
    extras: extras.map(e => e.id)
  };
}

function nutritionForMembers(recipe, members, extrasByMember, portions) {
  return members.map(m => ({
    memberId: m.id,
    name: m.name,
    extras: (extrasByMember && extrasByMember[m.id]) || [],
    nutrition: scaleNutrition(recipe, portions, (extrasByMember && extrasByMember[m.id]) || [])
  }));
}

module.exports = {
  MAX_MEMBERS,
  DIET_POLICY,
  normalizeMember,
  isIngredientCompatible,
  areIngredientsCompatible,
  incompatibilityReason,
  evaluateRecipe,
  recommendRecipes,
  shoppingList,
  scaleNutrition,
  nutritionForMembers
};
