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
