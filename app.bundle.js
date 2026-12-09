/* Melora browser bundle: local CommonJS modules, no Node runtime required. */
(function(){'use strict';
const modules={0:function(module,exports,__require){
'use strict';
/**
 * برنامه هفتگی — هر روز می‌تواند یک دستورپخت داشته باشد.
 * پیشنهاد خودکار: انتخاب دستورپخت‌های مجاز با بیشترین تنوع گروه غذایی و بدون تکرار.
 */
const { recipes } = __require(2);
const { ingredients } = __require(3);
const { recommendRecipes } = __require(1);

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

},1:function(module,exports,__require){
'use strict';
/**
 * موتور منطقی خالص (Pure Functions) — بدون هیچ وابستگی به DOM یا مرورگر.
 * قابل استفاده در Node.js (تست) و در مرورگر (پس از باندل شدن).
 * هر تابع ورودی می‌گیرد و خروجی برمی‌گرداند؛ state را تغییر نمی‌دهد.
 */
const { ingredients } = __require(3);
const { recipes } = __require(2);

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

},2:function(module,exports,__require){
'use strict';
/**
 * دستورپخت‌های نمونه.
 * baseIngredients : «پایه مشترک» — باید برای همه اعضا سازگار باشد.
 * optionalExtras  : «افزودنی‌های فردی» — فقط به اعضایی پیشنهاد می‌شود که با آن سازگارند.
 * nutrition       : تخمین ارزش غذایی برای یک پرس کامل (پایه + افزودنی‌های انتخاب‌شده توسط کاربر).
 *                   مقدارها آموزشی و غیرپزشکی هستند.
 * tags            : برچسب‌های نمایشی (صبحانه/ناهار/شام/سبک/سریع)
 */
const recipes = [
  {
    id: 'lentil-rice',
    title: 'عدس‌پلو ساده',
    description: 'غذای سنتی گیاهی با عدس و برنج، مناسب وعده ناهار یا شام',
    tags: ['ناهار', 'شام', 'گیاهی'],
    baseIngredients: ['rice', 'lentils', 'onion', 'tomato', 'oliveOil'],
    optionalExtras: [
      { id: 'yogurt', label: 'ماست کنار غذا' },
      { id: 'egg', label: 'تخم‌مرغ آب‌پز' }
    ],
    steps: [
      'عدس را از شب قبل خیس کنید و آبکش کنید.',
      'پیاز را نگینی خرد کرده و با روغن زیتون تفت دهید.',
      'عدس را اضافه کرده و با آب بپزید تا نرم شود.',
      'برنج را جداگانه بپزید و با عدس مخلوط کنید.',
      'گوجه‌فرنگی رنده شده را در انتها اضافه و مخلوط کنید.'
    ],
    nutrition: { calories: 420, protein: 16, carbs: 72, fat: 8, fiber: 9 }
  },
  {
    id: 'veggie-tofu-stirfry',
    title: 'استیر فرای توفو و سبزیجات',
    description: 'غذای سریع و مقوی گیاهی با توفو، قارچ و هویج',
    tags: ['شام', 'سریع', 'گیاهی'],
    baseIngredients: ['tofu', 'mushroom', 'carrot', 'onion', 'garlic', 'oliveOil'],
    optionalExtras: [
      { id: 'rice', label: 'برنج سفید' },
      { id: 'soysauce', label: 'سس سویا' }
    ],
    steps: [
      'توفو را مکعبی خرد کرده و در تابه تفت دهید.',
      'پیاز و سیر را اضافه کنید و تفت دهید.',
      'قارچ و هویج خرد شده را اضافه کنید.',
      'همه مواد را با هم مخلوط و تفت دهید تا نرم شوند.'
    ],
    nutrition: { calories: 310, protein: 18, carbs: 22, fat: 15, fiber: 6 }
  },
  {
    id: 'spinach-egg',
    title: 'املت اسفناج',
    description: 'املت مغذی با اسفناج تازه، مناسب صبحانه یا شام سبک',
    tags: ['صبحانه', 'سبک'],
    baseIngredients: ['egg', 'spinach', 'onion', 'oliveOil'],
    optionalExtras: [
      { id: 'tomato', label: 'گوجه‌فرنگی' },
      { id: 'wheatFlour', label: 'نان گندم' }
    ],
    steps: [
      'اسفناج را شسته و خرد کنید.',
      'پیاز را تفت داده و اسفناج را اضافه کنید.',
      'تخم‌مرغ‌ها را زده و به تابه اضافه کنید.',
      'تا آماده شدن کامل بپزید.'
    ],
    nutrition: { calories: 250, protein: 14, carbs: 8, fat: 18, fiber: 3 }
  },
  {
    id: 'baked-salmon',
    title: 'سالمون پخته با سبزیجات',
    description: 'ماهی سالمون پخته شده در فر با سیب‌زمینی و هویج',
    tags: ['شام', 'فر'],
    baseIngredients: ['salmon', 'potato', 'carrot', 'oliveOil'],
    optionalExtras: [
      { id: 'yogurt', label: 'سس ماست' },
      { id: 'spinach', label: 'اسفناج' }
    ],
    steps: [
      'فر را روی دمای ۱۸۰ درجه گرم کنید.',
      'سیب‌زمینی و هویج را برش زده و در سینی فر بچینید.',
      'ماهی سالمون را روی سبزیجات قرار دهید و با روغن زیتون بپزید.',
      'حدود ۲۵ دقیقه بپزید تا ماهی کاملاً پخته شود.'
    ],
    nutrition: { calories: 480, protein: 32, carbs: 38, fat: 21, fiber: 5 }
  },
  {
    id: 'chickpea-salad',
    title: 'سالاد نخود و گوجه‌فرنگی',
    description: 'سالاد خنک و مقوی گیاهی با نخود و گوجه‌فرنگی تازه',
    tags: ['سالاد', 'سبک', 'سریع'],
    baseIngredients: ['chickpeas', 'tomato', 'onion', 'oliveOil'],
    optionalExtras: [
      { id: 'spinach', label: 'اسفناج تازه' },
      { id: 'walnut', label: 'گردو' }
    ],
    steps: [
      'نخود را پخته و خنک کنید.',
      'گوجه‌فرنگی و پیاز را خرد کنید.',
      'همه مواد را با روغن زیتون مخلوط کنید.',
      'سالاد را خنک سرو کنید.'
    ],
    nutrition: { calories: 290, protein: 12, carbs: 35, fat: 12, fiber: 10 }
  }
];

module.exports = { recipes };

},3:function(module,exports,__require){
'use strict';
/**
 * دیتاست مواد اولیه — تنها منبع حقیقت برای نام، دسته، آلرژن‌ها و گروه غذایی.
 * برای افزودن ماده جدید فقط یک ردیف اینجا اضافه کنید؛ موتور و رابط کاربری خودکار آن را می‌بینند.
 * allergens: کلیدهای موجود در i18n/fa.js → allergensList
 * groups:    گروه‌های غذایی برای محاسبه «تنوع» در برنامه هفتگی (protein, grain, veg, dairy, fat, fruit, nut)
 */
const ingredients = {
  rice:       { id: 'rice',       name: 'برنج',            category: 'غلات',    allergens: [], groups: ['grain'] },
  lentils:    { id: 'lentils',    name: 'عدس',             category: 'حبوبات',  allergens: [], groups: ['protein'] },
  chickpeas:  { id: 'chickpeas',  name: 'نخود',            category: 'حبوبات',  allergens: [], groups: ['protein'] },
  tomato:     { id: 'tomato',     name: 'گوجه‌فرنگی',      category: 'سبزیجات', allergens: [], groups: ['veg'] },
  onion:      { id: 'onion',      name: 'پیاز',            category: 'سبزیجات', allergens: [], groups: ['veg'] },
  garlic:     { id: 'garlic',     name: 'سیر',             category: 'سبزیجات', allergens: [], groups: ['veg'] },
  oliveOil:   { id: 'oliveOil',   name: 'روغن زیتون',      category: 'روغن',    allergens: [], groups: ['fat'] },
  spinach:    { id: 'spinach',    name: 'اسفناج',          category: 'سبزیجات', allergens: [], groups: ['veg'] },
  yogurt:     { id: 'yogurt',     name: 'ماست',            category: 'لبنیات',  allergens: ['dairy'], groups: ['dairy', 'protein'] },
  egg:        { id: 'egg',        name: 'تخم‌مرغ',         category: 'پروتئین', allergens: ['eggs'], groups: ['protein'] },
  wheatFlour: { id: 'wheatFlour', name: 'آرد گندم',        category: 'غلات',    allergens: ['gluten'], groups: ['grain'] },
  walnut:     { id: 'walnut',     name: 'گردو',            category: 'خشکبار',  allergens: ['nuts'], groups: ['nut', 'fat'] },
  soysauce:   { id: 'soysauce',   name: 'سس سویا',         category: 'چاشنی',   allergens: ['soy', 'gluten'], groups: [] },
  tofu:       { id: 'tofu',       name: 'توفو',            category: 'پروتئین', allergens: ['soy'], groups: ['protein'] },
  salmon:     { id: 'salmon',     name: 'ماهی سالمون',     category: 'پروتئین', allergens: ['seafood'], groups: ['protein'] },
  potato:     { id: 'potato',     name: 'سیب‌زمینی',       category: 'سبزیجات', allergens: [], groups: ['veg'] },
  carrot:     { id: 'carrot',     name: 'هویج',            category: 'سبزیجات', allergens: [], groups: ['veg'] },
  mushroom:   { id: 'mushroom',   name: 'قارچ',            category: 'سبزیجات', allergens: [], groups: ['veg'] }
};

module.exports = { ingredients };

},4:function(module,exports,__require){
/* UI controller: intentionally separated from data and pure planning engine. */
'use strict';
const { fa } = __require(7);
const { ingredients } = __require(3);
const { recipes } = __require(2);
const { recommendRecipes, scaleNutrition, nutritionForMembers, MAX_MEMBERS } = __require(1);
const { loadState, saveState, defaultState } = __require(6);
const memberOps = __require(5);
let state=loadState(window.localStorage), tab='home', editing=null;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const t=(key)=>fa[key];
function persist(){saveState(localStorage,state)}
function button(label,fn,cls=''){return `<button type="button" class="btn ${cls}" data-action="${esc(fn)}">${esc(label)}</button>`}
function ingredientNames(ids){return (ids||[]).map(id=>ingredients[id]?.name||id).join('، ')||'—'}
function shell(){const tabs=[['home','خانه'],['members',fa.members],['pantry',fa.pantry],['recipes',fa.recipes]];document.querySelector('#app').innerHTML=`<header class="hero"><div class="hero-inner"><div class="logo">🍲</div><div><h1>${esc(fa.appName)}</h1><p>${esc(fa.tagline)}</p></div><span class="local">ذخیره محلی</span></div></header><nav class="tabs">${tabs.map(([id,name])=>`<button class="tab ${tab===id?'active':''}" data-tab="${id}">${esc(name)}</button>`).join('')}</nav><main>${tab==='home'?home():tab==='members'?membersView():tab==='pantry'?pantryView():recipesView()}</main><footer class="disclaimer">${esc(fa.safetyDisclaimer)}</footer>`;bind()}
function home(){const recs=recommendRecipes(state.members,state.pantry,state.shoppingEnabled);return `<section class="panel"><div class="row"><div><div class="eyebrow">برنامه‌ریزی ساده، برای همه</div><h2>میز شام خانواده</h2><p class="muted">اعضا، ترجیحات و موجودی خانه را تنظیم کنید تا پیشنهادها با همۀ افراد هماهنگ باشند.</p></div>${button('مدیریت اعضا','members','primary')}</div><div class="stats"><div><b>${state.members.length}</b><span>عضو خانواده</span></div><div><b>${Object.keys(ingredients).length}</b><span>مواد قابل انتخاب</span></div><div><b>${recs.length}</b><span>پیشنهاد سازگار</span></div></div><h3>پیشنهادهای امروز</h3>${state.members.length?recipeCards(recs.slice(0,3)):`<p class="empty">برای شروع، اعضای خانواده را اضافه کنید.</p>`}</section>`}
function membersView(){const old=state.members.find(m=>m.id===editing);return `<section class="panel"><div class="row"><div><h2>اعضای خانواده</h2><p class="muted">از ۱ تا ۳۰ نفر؛ هر عضو تنظیم رژیم، آلرژی و موارد ناپسند خود را دارد.</p></div><span class="count">${state.members.length} / ${MAX_MEMBERS}</span></div>${state.members.length?`<div class="member-list">${state.members.map(m=>`<article class="member"><div class="avatar">${esc((m.name||'?').slice(0,1))}</div><div class="member-info"><b>${esc(m.name)}</b><span>${esc(fa.diets[m.diet]||m.diet)} · حساسیت: ${esc((m.allergens||[]).map(a=>fa.allergensList[a]||a).join('، ')||'ندارد')}</span><small>پرهیز: ${esc(ingredientNames(m.dislikes))}</small></div><div class="actions">${button('ویرایش','edit:'+m.id)}${button('حذف','delete:'+m.id,'danger')}</div></article>`).join('')}</div>`:`<p class="empty">${esc(fa.noMembers)}</p>`}<h3>${old?'ویرایش عضو':'افزودن عضو'}</h3><form id="member-form"><div class="form-grid"><label>نام<input name="name" required maxlength="40" placeholder="مثلاً سارا" value="${esc(old?.name||'')}"></label><label>نوع رژیم<select name="diet">${Object.entries(fa.diets).map(([k,v])=>`<option value="${esc(k)}" ${old?.diet===k?'selected':''}>${esc(v)}</option>`).join('')}</select></label></div><fieldset><legend>آلرژی‌ها / حساسیت‌ها</legend><div class="checks">${Object.entries(fa.allergensList).map(([k,v])=>check(k,v,(old?.allergens||[]).includes(k),'allergens')).join('')}</div></fieldset><fieldset><legend>مواد غذایی ناپسند یا پرهیزشده</legend><div class="checks">${Object.values(ingredients).map(i=>check(i.id,i.name,(old?.dislikes||[]).includes(i.id),'dislikes')).join('')}</div></fieldset><div class="row form-actions"><button class="btn primary" type="submit">${old?'ذخیره تغییرات':'افزودن عضو'}</button>${old?button('انصراف','cancel-edit'):''}<span class="muted">نام خالی پذیرفته نمی‌شود؛ سقف خانواده ۳۰ نفر است.</span></div></form></section>`}
function check(value,label,checked,name){return `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked?'checked':''}><span>${esc(label)}</span></label>`}
function pantryView(){return `<section class="panel"><h2>انبار مواد غذایی</h2><p class="muted">مواد موجود در خانه را انتخاب کنید؛ پیشنهاد دستورها بر همین اساس فیلتر می‌شود.</p><div class="pantry-grid">${Object.values(ingredients).map(i=>`<label class="pantry-item"><input type="checkbox" data-pantry="${esc(i.id)}" ${state.pantry.includes(i.id)?'checked':''}><span>${esc(i.name)}</span><small>${esc(i.category)}</small></label>`).join('')}</div><label class="switch"><input type="checkbox" id="shopping" ${state.shoppingEnabled?'checked':''}><span><b>پیشنهاد خرید مواد مفقود</b><small>خاموش به‌صورت پیش‌فرض؛ با روشن کردن آن دستورهای قابل تهیه با خرید هم نشان داده می‌شوند.</small></span></label><p class="muted">${state.pantry.length} ماده انتخاب شده · خرید ${state.shoppingEnabled?'روشن':'خاموش'}</p></section>`}
function recipeCards(recs){if(!recs.length)return `<p class="empty">${state.members.length?esc(fa.noRecipesMatch):esc(fa.addMemberPrompt)}</p>`;return `<div class="recipe-grid">${recs.map(({recipe,evaluation:e})=>`<article class="recipe-card"><div class="recipe-icon">🥗</div><div class="tags">${recipe.tags.map(x=>`<span>${esc(x)}</span>`).join('')}</div><h3>${esc(recipe.title)}</h3><p>${esc(recipe.description)}</p><small>پایه مشترک: ${esc(ingredientNames(recipe.baseIngredients))}</small>${e.missing.length?`<small class="missing">نیاز به خرید: ${esc(ingredientNames(e.missing))}</small>`:`<small class="good">مواد پایه در انبار موجود است</small>`}${button('جزئیات و ارزش غذایی','recipe:'+recipe.id,'primary')}</article>`).join('')}</div>`}
function recipesView(){return `<section class="panel"><div class="row"><div><h2>دستورپخت‌های پیشنهادی</h2><p class="muted">فقط دستورهایی با پایه سازگار با رژیم، حساسیت و پرهیز تمام اعضا نمایش داده می‌شوند.</p></div><span class="pill">پیشنهاد خرید: ${state.shoppingEnabled?'روشن':'خاموش'}</span></div>${state.members.length?recipeCards(recommendRecipes(state.members,state.pantry,state.shoppingEnabled)):`<p class="empty">${esc(fa.addMemberPrompt)}</p>`}</section>`}
function bind(){document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;shell()});document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));document.querySelector('#member-form')?.addEventListener('submit',saveMember);document.querySelectorAll('[data-pantry]').forEach(c=>c.onchange=()=>{state=memberOps.togglePantry(state,c.dataset.pantry,c.checked);persist()});document.querySelector('#shopping')?.addEventListener('change',e=>{state=memberOps.setShopping(state,e.target.checked);persist();shell()})}
function saveMember(e){e.preventDefault();const fd=new FormData(e.currentTarget),input={name:String(fd.get('name')||'').trim(),diet:fd.get('diet'),allergens:fd.getAll('allergens'),dislikes:fd.getAll('dislikes')};if(!input.name){alert(fa.invalidName);return}let result=editing?memberOps.updateMember(state,editing,input):memberOps.addMember(state,input);if(!result.ok){alert(result.error==='maxMembers'?fa.memberLimitReached:fa.invalidName);return}state=result.state;editing=null;persist();shell()}
function action(a){if(a==='members'){tab='members';shell();return}if(a==='cancel-edit'){editing=null;shell();return}if(a.startsWith('edit:')){editing=a.slice(5);shell();return}if(a.startsWith('delete:')){const m=state.members.find(x=>x.id===a.slice(7));if(m&&confirm(`عضو «${m.name}» حذف شود؟`)){state=memberOps.removeMember(state,m.id).state;if(editing===m.id)editing=null;persist();shell()}return}if(a.startsWith('recipe:'))showRecipe(recipes.find(r=>r.id===a.slice(7)))}
function showRecipe(recipe){if(!recipe)return;const ev=__require(1).evaluateRecipe(recipe,state.members,state.pantry,state.shoppingEnabled);const extras={};const modal=document.querySelector('#modal');modal.innerHTML=`<div class="modal-head"><h2>${esc(recipe.title)}</h2><button class="close" aria-label="بستن">×</button></div><div class="modal-body"><p>${esc(recipe.description)}</p><h3>پایه مشترک برای همۀ اعضا</h3><p>${esc(ingredientNames(recipe.baseIngredients))}</p>${ev.missing.length?`<p class="missing">مواد نیازمند خرید: ${esc(ingredientNames(ev.missing))}</p>`:''}<h3>افزودنی‌های فردی سازگار</h3><p class="muted">انتخاب افزودنی فقط برای همان عضو اعمال می‌شود؛ سازگاری رژیم و آلرژی بررسی شده است.</p>${state.members.map(m=>{const ids=ev.extrasByMember[m.id]||[];extras[m.id]=[];return `<div class="extra-card"><b>${esc(m.name)} · ${esc(fa.diets[m.diet]||m.diet)}</b><div class="checks">${ids.length?ids.map(id=>check(id,ingredients[id]?.name||id,false,'extra-'+m.id)).join(''):'<span class="muted">افزودنی سازگار و موجودی یافت نشد.</span>'}</div></div>`}).join('')}<h3>برآورد ارزش غذایی هر عضو</h3><div id="nutrition-table"></div><p class="disclaimer inline">${esc(fa.nutritionDisclaimer)}</p><h3>مراحل آماده‌سازی</h3><ol>${recipe.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol></div>`;modal.showModal();function updateNutrition(){document.querySelector('#nutrition-table').innerHTML=`<div class="table-scroll"><table><thead><tr><th>عضو</th><th>کیلوکالری</th><th>پروتئین</th><th>کربوهیدرات</th><th>چربی</th><th>فیبر</th></tr></thead><tbody>${state.members.map(m=>{const ids=[...document.querySelectorAll(`[name="extra-${CSS.escape(m.id)}"]:checked`)].map(x=>x.value);const n=scaleNutrition(recipe,1,ids);return `<tr><td>${esc(m.name)}${ids.length?` (+${esc(ingredientNames(ids))})`:''}</td><td>${n.calories}</td><td>${n.protein} g</td><td>${n.carbs} g</td><td>${n.fat} g</td><td>${n.fiber} g</td></tr>`}).join('')}</tbody></table></div>`}updateNutrition();modal.querySelector('.close').onclick=()=>modal.close();modal.onchange=e=>{if(e.target.matches('input[type=checkbox]'))updateNutrition()}}
document.addEventListener('DOMContentLoaded',()=>{const d=document.createElement('dialog');d.id='modal';d.className='modal';document.body.append(d);shell()});

},5:function(module,exports,__require){
'use strict';
/**
 * سرویس اعضا — عملیات افزودن/ویرایش/حذف به‌صورت خالص (بدون DOM).
 * هر تابع یک state جدید برمی‌گرداند (immutable) تا تست‌پذیر و قابل بازگردانی باشد.
 */
const { MAX_MEMBERS } = __require(1);
const { sanitizeMember } = __require(6);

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

},6:function(module,exports,__require){
'use strict';
/** ذخیره‌سازی محلی با اعتبارسنجی سخت‌گیرانه؛ داده خراب هرگز برنامه را نمی‌شکند. */
const { MAX_MEMBERS, normalizeMember } = __require(1);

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

},7:function(module,exports,__require){
'use strict';
/** همه متن‌های رابط کاربری — برای تغییر زبان یا واژه‌ها فقط همین فایل را ویرایش کنید. */
const fa = {
  appName: 'برنامه‌ریز غذای خانواده',
  tagline: 'مدیریت وعده‌های غذایی، رژیم‌ها، آلرژی‌ها و انبار خانه — کاملاً محلی و بدون نیاز به اینترنت',
  members: 'اعضای خانواده',
  addMember: 'افزودن عضو جدید',
  saveMember: 'ذخیره تغییرات',
  name: 'نام',
  namePlaceholder: 'مثلاً: سارا',
  diet: 'رژیم غذایی',
  allergens: 'آلرژی‌ها / حساسیت‌ها',
  dislikes: 'مواد غذایی پرهیز‌شده (نپسندیدن)',
  actions: 'عملیات',
  edit: 'ویرایش',
  delete: 'حذف',
  save: 'ذخیره',
  cancel: 'انصراف',
  close: 'بستن',
  maxMembersNote: 'حداکثر ۳۰ عضو قابل تعریف است.',
  memberLimitReached: 'ظرفیت اعضا پر شده است (حداکثر ۳۰ نفر).',
  invalidName: 'نام عضو نمی‌تواند خالی باشد.',
  confirmDeleteMember: 'این عضو حذف شود؟',
  noMembers: 'هنوز عضوی ثبت نشده است.',

  diets: {
    omnivore: 'همه‌چیزخوار',
    flexitarian: 'فلکسی‌ترین (کم‌گوشت)',
    vegetarian: 'گیاه‌خوار (لاکتو-اوو)',
    vegan: 'وگان (کاملاً گیاهی)',
    pescatarian: 'پسکاتاریان (ماهی‌خوار)',
    keto: 'کتو / کم‌کربوهیدرات'
  },

  allergensList: {
    gluten: 'گلوتن / گندم',
    dairy: 'لبنیات / لاکتوز',
    nuts: 'آجیل و خشکبار',
    soy: 'سویا',
    eggs: 'تخم‌مرغ',
    seafood: 'آبزیان و ماهی'
  },

  pantry: 'انبار مواد غذایی (Pantry)',
  pantryDesc: 'موادی که در خانه دارید را علامت بزنید تا فقط دستورپخت‌های قابل طبخ پیشنهاد شوند.',
  shoppingToggle: 'پیشنهاد خرید مواد مفقود (اختیاری)',
  shoppingOnNote: 'روشن است: دستورپخت‌هایی که مواد مفقود دارند هم نمایش داده می‌شوند و به لیست خرید اضافه می‌شوند.',
  shoppingOffNote: 'خاموش است: فقط دستورپختی پیشنهاد می‌شود که تمام مواد پایه‌اش در انبار موجود باشد.',
  pantryCount: (n, total) => `${n} از ${total} ماده در انبار`,
  selectAll: 'انتخاب همه',
  clearAll: 'پاک کردن همه',

  recipes: 'دستورپخت‌های پیشنهادی',
  recipeDetails: 'جزئیات دستورپخت',
  cookingSteps: 'مراحل پخت',
  sharedBase: 'پایه مشترک (برای همه اعضا)',
  individualExtras: 'افزودنی‌های فردی سازگار',
  extrasHint: 'هر افزودنی فقط برای اعضایی نمایش داده می‌شود که با رژیم و آلرژی‌هایشان سازگار است.',
  noExtrasForMember: 'افزودنی مجاز و موجودی برای این عضو ندارد.',
  blockedForMember: 'غیرمجاز',
  reasonDislike: 'پرهیز',
  reasonAllergen: 'آلرژی',
  reasonDiet: 'رژیم',
  reasonNotInPantry: 'موجود نیست',
  nutrition: 'ارزش غذایی تقریبی',
  nutritionPerMember: 'ارزش غذایی هر عضو (یک پرس)',
  calories: 'کالری',
  protein: 'پروتئین',
  carbs: 'کربوهیدرات',
  fat: 'چربی',
  fiber: 'فیبر',
  gram: 'گرم',
  kcal: 'کیلوکالری',
  portions: 'تعداد پرس',
  missingItems: 'نیازمند تهیه',
  inPantry: 'در انبار موجود',
  addToShopping: 'افزودن به لیست خرید',
  shoppingList: 'لیست خرید',
  shoppingListEmpty: 'لیست خرید خالی است.',

  nutritionDisclaimer:
    'توجه: اعداد ارزش غذایی صرفاً تخمین آموزشی و تقریبی‌اند و غیرپزشکی هستند؛ مقدار واقعی به دستور پخت، برند مواد و اندازه پرس بستگی دارد.',

  safetyDisclaimer:
    'سلب مسئولیت مهم: این ابزار فقط یک دستیار برنامه‌ریزی آشپزی خانگی است و هیچ توصیه پزشکی، تشخیصی، دارویی یا بالینی ارائه نمی‌دهد. بررسی آلرژی بر پایه برچسب‌گذاری نمونه انجام می‌شود و جایگزین مشورت با پزشک یا متخصص تغذیه نیست. در صورت آلرژی شدید همیشه برچسب محصول را کنترل کنید.',

  tabs: {
    dashboard: 'داشبورد',
    members: 'اعضای خانواده',
    pantry: 'انبار مواد',
    recipes: 'دستورپخت‌ها',
    settings: 'راهنما و تنظیمات'
  },

  noRecipesMatch:
    'دستورپختی که با شرایط تمام اعضا و انبار مطابقت داشته باشد پیدا نشد. موجودی انبار را بررسی کنید یا پرهیزها را بازبینی کنید.',
  addMemberPrompt: 'برای شروع، حداقل یک عضو در بخش «اعضای خانواده» ثبت کنید.',
  goToMembers: 'رفتن به اعضای خانواده',
  statsMembers: 'اعضا',
  statsRecipes: 'دستورپخت قابل اجرا',
  statsPantry: 'مواد در انبار',
  statsShopping: 'خرید مواد مفقود',
  on: 'روشن',
  off: 'خاموش',
  weekPlan: 'برنامه هفتگی',
  autoPlan: 'پیشنهاد خودکار برنامه',
  days: { sat: 'شنبه', sun: 'یکشنبه', mon: 'دوشنبه', tue: 'سه‌شنبه', wed: 'چهارشنبه', thu: 'پنجشنبه', fri: 'جمعه' },
  clearData: 'پاک کردن همه داده‌ها',
  confirmClear: 'همه داده‌ها (اعضا، انبار و برنامه) پاک شود؟',
  dataCleared: 'داده‌ها پاک شد.',
  savedLocally: 'همه داده‌ها فقط در همین مرورگر ذخیره می‌شوند.',
  noDiet: 'بدون محدودیت',
  none: '—'
};

module.exports = { fa };

}};const cache={};function __require(id){if(cache[id])return cache[id].exports;const m=cache[id]={exports:{}};modules[id](m,m.exports,__require);return m.exports;}
__require(4);window.MeloraPlanner=__require(0);
})();
