import { DEFAULT_PRODUCT_IMAGE } from '../config/constants.js';

export const FALLBACK_PRODUCTS = [
    {
        id: 101,
        category: 'cakes',
        title: 'Клубничный муссовый торт',
        description: 'Нежный ягодный мусс с зеркальной глазурью и ванильным шифоновым бисквитом.',
        price: 2400,
        old_price: 2890,
        weight_grams: 1200,
        image_url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800',
        model_3d_url: '',
        isDemo: true
    },
    {
        id: 102,
        category: 'cakes',
        title: 'Фисташка и малина',
        description: 'Нежный ореховый бисквит, фисташковый ганаш и малиновое конфи с цельными ягодами.',
        price: 2850,
        old_price: 3250,
        weight_grams: 1400,
        image_url: 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=800',
        model_3d_url: '',
        isDemo: true
    },
    {
        id: 103,
        category: 'mousse',
        title: 'Лаванда и черника',
        description: 'Аромат горной лаванды, лимонно-миндальный бисквит и дикая лесная черника.',
        price: 2600,
        old_price: 0,
        weight_grams: 1250,
        image_url: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800',
        model_3d_url: '',
        isDemo: true
    },
    {
        id: 104,
        category: 'eclairs',
        title: 'Фисташковый эклер',
        description: 'Хрустящее заварное тесто кракелин с кремом на иранской фисташке.',
        price: 350,
        old_price: 420,
        weight_grams: 110,
        image_url: 'https://images.unsplash.com/photo-1612203985729-70726954388c?w=800',
        model_3d_url: '',
        isDemo: true
    },
    {
        id: 105,
        category: 'macarons',
        title: 'Сет Макаронс «Париж» (12 шт)',
        description: 'Лаванда, фисташка, малина, маракуйя и солёная карамель в подарочной коробке.',
        price: 1490,
        old_price: 1790,
        weight_grams: 240,
        image_url: 'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=800',
        model_3d_url: '',
        isDemo: true
    },
    {
        id: 106,
        category: 'cheesecakes',
        title: 'Чизкейк Сан-Себастьян',
        description: 'Баскский обожжённый чизкейк с карамельной корочкой и нежной кремовой сердцевиной.',
        price: 1990,
        old_price: 2300,
        weight_grams: 950,
        image_url: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=800',
        model_3d_url: '',
        isDemo: true
    }
];

const CATEGORY_EXTRA_PHOTOS = {
    cakes: [
        'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800',
        'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=800'
    ],
    eclairs: [
        'https://images.unsplash.com/photo-1558326567-98ae2405596b?w=800',
        'https://images.unsplash.com/photo-1612203985729-70726954388c?w=800'
    ],
    macarons: [
        'https://images.unsplash.com/photo-1558326567-98ae2405596b?w=800',
        'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=800'
    ],
    cheesecakes: [
        'https://images.unsplash.com/photo-1524351199678-941a58a3df50?w=800',
        'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=800'
    ],
    mousse: [
        'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=800',
        'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800'
    ]
};

const CATEGORY_NUTRITION = {
    cakes: { protein: '5.4 г', fat: '16.2 г', carbs: '31.8 г', kcal: '295 ккал' },
    eclairs: { protein: '6.1 г', fat: '19.5 г', carbs: '28.4 г', kcal: '314 ккал' },
    macarons: { protein: '7.2 г', fat: '14.8 г', carbs: '46.0 г', kcal: '346 ккал' },
    cheesecakes: { protein: '6.8 г', fat: '21.4 г', carbs: '22.5 г', kcal: '310 ккал' },
    mousse: { protein: '4.6 г', fat: '15.0 г', carbs: '27.9 г', kcal: '265 ккал' }
};

const CATEGORY_COMPOSITIONS = {
    cakes: [
        'Сливки пастеризованные 33% и сливочный сыр маскарпоне',
        'Пшеничная мука высшего сорта, фермерские яйца, тростниковый сахар',
        'Свежее ягодное пюре и бельгийский белый/молочный шоколад',
        'Натуральная стручковая ваниль, пектин яблочный, без искусственных красителей'
    ],
    eclairs: [
        'Заварное тесто на сливочном масле 82.5%',
        'Натуральная фисташковая паста / сливочная карамель',
        'Молоко фермерское, желток яичный, крахмал кукурузный',
        'Шоколадная глазурь с хрустящей крошкой кракелин'
    ],
    macarons: [
        'Миндальная мука тонкого помола, сахарная пудра, яичный белок',
        'Ганаш на бельгийском шоколаде и натуральном фруктовом пюре',
        'Лаванда горная, фисташка сицилийская, малина сублимированная'
    ],
    cheesecakes: [
        'Творожный сливочный сыр, сливки 33%, фермерские яйца',
        'Сахар мелкий кристаллический, стручковая ваниль',
        'Щепотка морской соли для сбалансированного послевкусия'
    ],
    mousse: [
        'Воздушный сливочный мусс на белом шоколаде и маскарпоне',
        'Миндальный бисквит дакуаз и ягодное конфи',
        'Зеркальная глазурь на натуральном фруктовом пюре и желатине'
    ]
};

const DEFAULT_REVIEWS = [
    {
        author: 'Анна Морозова',
        date: '14 ноября 2026',
        rating: 5,
        text: 'Очень нежная текстура и чистый натуральный вкус. Заказывали к семейному ужину — приехал в идеальном состоянии и точно ко времени.'
    },
    {
        author: 'Дмитрий Соколов',
        date: '08 ноября 2026',
        rating: 5,
        text: 'Сбалансированная сладость, крем лёгкий и не приторный. Отлично смотрится на столе и легко режется.'
    },
    {
        author: 'Екатерина Белова',
        date: '02 ноября 2026',
        rating: 5,
        text: 'Уже третий раз берём десерты в SweetShop. Стабильное качество и очень аккуратная упаковка в термобоксе.'
    }
];

export function buildProductDetails(product) {
    const cat = product.category || 'cakes';
    const primaryImg = product.image_url || DEFAULT_PRODUCT_IMAGE;
    const extras = CATEGORY_EXTRA_PHOTOS[cat] || CATEGORY_EXTRA_PHOTOS.cakes;
    const gallery = Array.from(new Set([primaryImg, ...extras]));

    const weight = Number(product.weight_grams) || 1000;
    const servings = Math.max(1, Math.round(weight / 150));

    return {
        ...product,
        category: cat,
        gallery,
        sku: `SS-${String(product.id).padStart(4, '0')}`,
        manufacturer: 'SweetShop Atelier · Москва',
        servings: weight >= 600 ? `${servings}–${servings + 2} порций` : `${Math.max(1, Math.round(weight / 90))} порц.`,
        nutrition: CATEGORY_NUTRITION[cat] || CATEGORY_NUTRITION.cakes,
        composition: CATEGORY_COMPOSITIONS[cat] || CATEGORY_COMPOSITIONS.cakes,
        reviews: DEFAULT_REVIEWS
    };
}
