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
