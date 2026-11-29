export const AUTH_LOGIN_URL = '/auth.html';
export const AUTH_REGISTER_URL = '/auth.html?tab=register';
export const DEFAULT_PRODUCT_IMAGE = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600';

export const CATEGORY_LABELS = {
    all: 'Все десерты',
    cakes: 'Торты',
    eclairs: 'Эклеры и профитроли',
    macarons: 'Макаронс',
    cheesecakes: 'Чизкейки',
    cupcakes: 'Капкейки и маффины',
    tarts: 'Тарталетки с ягодами',
    mousse: 'Муссовые пирожные',
    rolls: 'Рулеты и штрудели',
    chocolate: 'Ручной шоколад'
};

export const CATALOG_CATEGORIES = [
    { slug: 'cakes', title: 'Торты', img: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500' },
    { slug: 'eclairs', title: 'Эклеры и профитроли', img: 'https://images.unsplash.com/photo-1612203985729-70726954388c?w=500' },
    { slug: 'macarons', title: 'Макаронс', img: 'https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=500' },
    { slug: 'cheesecakes', title: 'Чизкейки', img: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=500' },
    { slug: 'cupcakes', title: 'Капкейки и маффины', img: 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?w=500' },
    { slug: 'tarts', title: 'Тарталетки с ягодами', img: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=500' },
    { slug: 'mousse', title: 'Муссовые пирожные', img: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=500' },
    { slug: 'rolls', title: 'Рулеты и штрудели', img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500' },
    { slug: 'chocolate', title: 'Ручной шоколад', img: 'https://images.unsplash.com/photo-1549007994-cb92caebd54b?w=500' },
    { slug: 'all', title: 'Все десерты сразу', img: 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=500' }
];

export const ROLE_LABELS = {
    user: 'Покупатель',
    seller: 'Продавец',
    admin: 'Админ'
};

export const PROFILE_ROLE_LABELS = {
    user: 'Покупатель',
    seller: 'Продавец-кондитер',
    admin: 'Администратор'
};

export const GLAZE_COLORS = [0xefd4d4, 0xdceeb1, 0xc5b0f4, 0xc8e6cd, 0xf3c9b6];
export const SWATCH_HEXES = ['#efd4d4', '#dceeb1', '#c5b0f4', '#c8e6cd', '#f3c9b6'];

export const FILLINGS_DATA = {
    berry: {
        tag: 'Хит витрины',
        name: 'Клубника и базилик',
        summary: 'Лёгкий ванильный бисквит, воздушный сливочный мусс на маскарпоне и яркое конфи из садовой клубники со свежей нотой базилика.',
        sweetness: 'Умеренная · 4/10',
        weight: 'От 1.2 кг (6–8 порций)',
        preset: 'berry',
        layers: [
            { color: '#f4ecd6', label: 'Ванильный шифоновый бисквит на фермерских яйцах' },
            { color: '#efd4d4', label: 'Мусс на маскарпоне и сливках 33%' },
            { color: '#ff3d8b', label: 'Клубничное конфи с измельчённым свежим базиликом' },
            { color: '#c8e6cd', label: 'Лёгкое крем-чиз покрытие в пастельном тоне' }
        ]
    },
    pistachio: {
        tag: 'Выбор шефа',
        name: 'Фисташка и малина',
        summary: 'Насыщенный ореховый бисквит на пасте сицилийской фисташки, нежный заварной крем и кислинка свежей малины.',
        sweetness: 'Сбалансированная · 5/10',
        weight: 'От 1.5 кг (8–10 порций)',
        preset: 'pistachio',
        layers: [
            { color: '#dceeb1', label: 'Фисташковый бисквит с дроблёным орехом' },
            { color: '#c8e6cd', label: 'Взбитый ганаш с натуральной фисташковой пастой' },
            { color: '#efd4d4', label: 'Малиновый кули с цельными ягодами' },
            { color: '#f4ecd6', label: 'Глянцевая пастельная глазурь' }
        ]
    },
    lilac: {
        tag: 'Вечерняя коллекция',
        name: 'Лаванда и черника',
        summary: 'Деликатный цветочный аромат горной лаванды в сливочном креме, сочный лимонный бисквит и лесная черника.',
        sweetness: 'Нежная · 4/10',
        weight: 'От 1.2 кг (6–8 порций)',
        preset: 'lilac',
        layers: [
            { color: '#f4ecd6', label: 'Лимонно-миндальный бисквит' },
            { color: '#c5b0f4', label: 'Сливочный крем, настоянный на цветах лаванды' },
            { color: '#1f1d3d', label: 'Компоте из дикой черники и ежевики' },
            { color: '#efd4d4', label: 'Сиреневый шоколадный велюр' }
        ]
    },
    coral: {
        tag: 'Лёгкий тропик',
        name: 'Персик и маракуйя',
        summary: 'Солнечный вкус спелого персика и тропической кислинки маракуйи на тонком миндальном бисквите дакуаз.',
        sweetness: 'Освежающая · 3/10',
        weight: 'От 1.2 кг (6–8 порций)',
        preset: 'coral',
        layers: [
            { color: '#f4ecd6', label: 'Миндальный бисквит дакуаз' },
            { color: '#f3c9b6', label: 'Мусс из пюре белого персика' },
            { color: '#dceeb1', label: 'Тропическое желе маракуйя–манго' },
            { color: '#efd4d4', label: 'Коралловая зеркальная глазурь' }
        ]
    }
};
