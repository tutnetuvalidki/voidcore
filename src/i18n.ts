import type { Language } from './types';

export interface Translations {
  brandSlogan: string;
  nav: {
    home: string;
    marketplace: string;
    software: string;
    articles: string;
    community: string;
    developers: string;
    services: string;
    games: string;
    search: string;
    signIn: string;
    register: string;
    cart: string;
    notifications: string;
    dashboard: string;
    upload: string;
    seller: string;
    wallet: string;
    admin: string;
    messages: string;
    settings: string;
    purchases: string;
    signOut: string;
  };
  hero: {
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    skipIntro: string;
    replayIntro: string;
  };
  sections: {
    popularSoftware: string;
    popularSoftwareSub: string;
    latestPublications: string;
    latestPublicationsSub: string;
    featuredAuthors: string;
    featuredAuthorsSub: string;
    categories: string;
    categoriesSub: string;
    recentDiscussions: string;
    recentDiscussionsSub: string;
    platformUpdates: string;
    viewAll: string;
  };
  marketplace: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    allPricing: string;
    freeOnly: string;
    paidOnly: string;
    openSourceOnly: string;
    freewareOnly: string;
    modeForSale: string;
    modeOpenSource: string;
    modeFree: string;
    pendingReview: string;
    sortPopular: string;
    sortNewest: string;
    sortRating: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    addToCart: string;
    addedToCart: string;
    emptyTitle: string;
    emptyBody: string;
    noCatalogTitle: string;
    noCatalogBody: string;
    resetFilters: string;
    viewRepository: string;
  };
  checkout: {
    title: string;
    testModeBannerTitle: string;
    testModeBannerBody: string;
    subtotal: string;
    platformFee: string;
    total: string;
    placeOrder: string;
    freeClaim: string;
  };
  wallet: {
    title: string;
    subtitle: string;
    noticeTitle: string;
    noticeBody: string;
    addCard: string;
    addCrypto: string;
    cardsTab: string;
    cryptoTab: string;
    savedMethods: string;
    emptyMethods: string;
    defaultBuy: string;
    defaultPayout: string;
    usageBuy: string;
    usagePayout: string;
    usageBoth: string;
    publicCheckout: string;
    connectBrowser: string;
    payoutDestination: string;
    selectPaymentMethod: string;
    linkNewMethod: string;
    noMethodLinked: string;
    sellerCryptoTitle: string;
    grossSales: string;
    netPayout: string;
    incomingSales: string;
    noSalesYet: string;
  };
  nft: {
    tabDiscussions: string;
    tabGifts: string;
    bannerTitle: string;
    bannerSubtitle: string;
    promoEndsIn: string;
    promoEnded: string;
    freeThisWeek: string;
    openVault: string;
    catalogTitle: string;
    catalogSubtitle: string;
    viewCatalog: string;
    viewCollection: string;
    allRarities: string;
    claimFree: string;
    claimed: string;
    giftMember: string;
    sendGift: string;
    sending: string;
    chooseRecipient: string;
    notePlaceholder: string;
    noteLabel: string;
    afterPromo: string;
    promoExpiredNotice: string;
    emptyCollection: string;
    giftsReceived: string;
    fromSender: string;
    signInToClaim: string;
    modalTitle: string;
    modalHint: string;
    editionLabel: string;
    honestNote: string;
    freeBadge: string;
    daySuffix: string;
    allThemes: string;
    createNft: string;
    createNftTitle: string;
    createNftHint: string;
    nftName: string;
    nftDesc: string;
    nftTheme: string;
    nftRarity: string;
    nftIcon: string;
    nftColor: string;
    nftPrice: string;
    nftSupply: string;
    submitForReview: string;
    pendingReview: string;
    approved: string;
    rejected: string;
    mySubmissions: string;
    noSubmissions: string;
    toyShelfTitle: string;
    toyShelfSubtitle: string;
    toyShelfEmpty: string;
    addToShelf: string;
    onShelf: string;
    shelfFull: string;
    saveShelf: string;
    shelfSaved: string;
    byCreator: string;
    availableToPlace: string;
  };
  jokes: {
    tabJokes: string;
    title: string;
    subtitle: string;
    postJoke: string;
    jokePlaceholder: string;
    allCategories: string;
    submitJoke: string;
    empty: string;
  };
  services: {
    title: string;
    subtitle: string;
    publishService: string;
    allCategories: string;
    serviceTitle: string;
    serviceCategory: string;
    serviceDesc: string;
    priceType: string;
    price: string;
    deliveryDays: string;
    contactNote: string;
    requestService: string;
    orderTitle: string;
    requirements: string;
    submitOrder: string;
    noServices: string;
    myServices: string;
    pause: string;
    resume: string;
    fixed: string;
    hourly: string;
    starting: string;
    days: string;
    incomingOrders: string;
    myRequests: string;
    accept: string;
    complete: string;
    cancel: string;
    honestNote: string;
  };
  footer: {
    rights: string;
    legal: string;
    platform: string;
    terms: string;
    privacy: string;
    cookies: string;
    refund: string;
    distribution: string;
    acceptableUse: string;
    dmca: string;
    reportAbuse: string;
    contact: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandSlogan: 'Beyond Code. Beyond Limits.',
    nav: {
      home: 'Home',
      marketplace: 'Marketplace',
      software: 'Software',
      articles: 'Publications',
      community: 'Community',
      developers: 'Developers',
      services: 'Services',
      games: 'Games',
      search: 'Search',
      signIn: 'Login',
      register: 'Register',
      cart: 'Cart',
      notifications: 'Notifications',
      dashboard: 'Dashboard',
      upload: 'Publish Software',
      seller: 'Seller Studio',
      wallet: 'Cards & Crypto',
      admin: 'Admin Console',
      messages: 'Messages',
      settings: 'Settings',
      purchases: 'Purchases',
      signOut: 'Logout',
    },
    hero: {
      title: 'The next generation of software.',
      subtitle: 'Discover software, explore independent projects and connect with developers building the future.',
      primaryCta: 'Explore Marketplace',
      secondaryCta: 'Join Community',
      skipIntro: 'Skip Intro',
      replayIntro: 'Replay Intro',
    },
    sections: {
      popularSoftware: 'Popular Software',
      popularSoftwareSub: 'Curated tools, utilities, and verified source packages from independent engineers.',
      latestPublications: 'Latest Publications',
      latestPublicationsSub: 'Technical articles, development logs, and architecture breakdowns.',
      featuredAuthors: 'Featured Developers',
      featuredAuthorsSub: 'Engineers maintaining open-source libraries and commercial utilities.',
      categories: 'Browse Categories',
      categoriesSub: 'Explore software across operating systems, security, automation, and extensions.',
      recentDiscussions: 'Recent Discussions',
      recentDiscussionsSub: 'Active technical conversations inside the VOIDCORE community.',
      platformUpdates: 'Platform Updates',
      viewAll: 'View All',
    },
    marketplace: {
      title: 'Software Marketplace',
      subtitle: 'Browse legal, license-checked software, developer tools, scripts, and source code.',
      searchPlaceholder: 'Search software, tags, or licenses...',
      allCategories: 'All Categories',
      allPricing: 'All Prices',
      freeOnly: 'All Free',
      paidOnly: 'For Sale',
      openSourceOnly: 'Open Source',
      freewareOnly: 'Free (Closed Source)',
      modeForSale: 'For Sale',
      modeOpenSource: 'Open Source',
      modeFree: 'Free Release',
      pendingReview: 'Pending Review',
      sortPopular: 'Most Popular',
      sortNewest: 'Newest',
      sortRating: 'Highest Rated',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      addToCart: 'Add to Cart',
      addedToCart: 'In Cart',
      emptyTitle: 'No matching software found',
      emptyBody: 'Adjust your category filter, distribution filter, or search phrase to view available listings.',
      noCatalogTitle: 'No software published yet',
      noCatalogBody: 'Register or sign in to publish your own program for sale, as open source, or as a free release — with or without an attached file.',
      resetFilters: 'Reset Filters',
      viewRepository: 'View Source / Link',
    },
    checkout: {
      title: 'Checkout & Order Summary',
      testModeBannerTitle: 'Payment Provider Not Configured — Test Mode',
      testModeBannerBody: 'No live payment gateway is attached yet. Paid orders are recorded as pending payment provider setup without charging any card.',
      subtotal: 'Subtotal',
      platformFee: 'Platform Fee (8%)',
      total: 'Total',
      placeOrder: 'Record Pending Test Order',
      freeClaim: 'Claim Free License',
    },
    wallet: {
      title: 'Cards & Crypto Wallets',
      subtitle: 'Link payment cards or public crypto addresses to buy software and receive 92% net seller payouts.',
      noticeTitle: 'Security & Provider Notice',
      noticeBody: 'For your safety, never enter full card numbers, CVVs, seed phrases, or private keys. Cards store only brand and last 4 digits; crypto wallets store public receiving addresses only. Automated card acquiring and on-chain payouts require linking a live payment provider via server secrets.',
      addCard: 'Link Bank Card',
      addCrypto: 'Link Crypto Wallet',
      cardsTab: 'Bank Card',
      cryptoTab: 'Crypto Wallet',
      savedMethods: 'Linked Methods',
      emptyMethods: 'No cards or crypto wallets linked yet.',
      defaultBuy: 'Default for buying',
      defaultPayout: 'Default for payouts',
      usageBuy: 'Purchases only',
      usagePayout: 'Payouts only',
      usageBoth: 'Buy & Payouts',
      publicCheckout: 'Show this public crypto address to buyers at checkout',
      connectBrowser: 'Detect Browser Wallet (EVM)',
      payoutDestination: 'Payout Destination',
      selectPaymentMethod: 'Select Payment Method',
      linkNewMethod: 'Link Card or Crypto Wallet',
      noMethodLinked: 'No payout method linked yet.',
      sellerCryptoTitle: 'Seller Public Crypto Receiving Address',
      grossSales: 'Gross Sales',
      netPayout: 'Your Payout (92%)',
      incomingSales: 'Incoming Sales & Payouts',
      noSalesYet: 'No sales recorded yet.',
    },
    nft: {
      tabDiscussions: 'Discussions',
      tabGifts: 'NFT Gifts (15 Free)',
      bannerTitle: 'Forum NFT Gifts — 15 Collectibles Free for 1 Week',
      bannerSubtitle: 'Claim all 15 limited VOIDCORE digital gifts free or send them to forum authors before the launch timer hits zero.',
      promoEndsIn: 'Free window ends in',
      promoEnded: '1-week free launch window has ended',
      freeThisWeek: 'FREE · 7-day drop',
      openVault: 'Open Gift Vault',
      catalogTitle: 'Forum NFT Gift Vault',
      catalogSubtitle: '15 limited-edition in-forum collectibles. Free to claim and gift during Launch Week; standard pricing activates automatically after 7 days.',
      viewCatalog: 'Gift Catalog (15)',
      viewCollection: 'My Collection',
      allRarities: 'All Rarities',
      claimFree: 'Claim Free',
      claimed: 'Claimed',
      giftMember: 'Send to Member',
      sendGift: 'Send Gift',
      sending: 'Sending...',
      chooseRecipient: 'Recipient',
      notePlaceholder: 'Add a short appreciation note (optional)...',
      noteLabel: 'Message (optional)',
      afterPromo: 'after promo',
      promoExpiredNotice: 'The 1-week free drop has ended. Paid NFT gift checkout requires a live payment provider.',
      emptyCollection: 'You have not claimed or received any NFT gifts yet.',
      giftsReceived: 'Forum NFT Gifts',
      fromSender: 'from',
      signInToClaim: 'Sign in to claim or gift NFT collectibles.',
      modalTitle: 'Send Forum NFT Gift',
      modalHint: 'Select one of the 15 limited collectibles to attach to this forum post.',
      editionLabel: 'Edition',
      honestNote: 'In-forum digital collectibles stored securely in VOIDCORE (no external blockchain minting required).',
      freeBadge: 'FREE',
      daySuffix: 'd',
      allThemes: 'All Themes',
      createNft: 'Create NFT',
      createNftTitle: 'Create Custom NFT',
      createNftHint: 'Design your own collectible toy. Every submission is reviewed by administrators before appearing in the public catalog.',
      nftName: 'NFT Name',
      nftDesc: 'Description',
      nftTheme: 'Theme',
      nftRarity: 'Rarity',
      nftIcon: 'Emblem',
      nftColor: 'Accent Color',
      nftPrice: 'Price after promo (USD)',
      nftSupply: 'Max Supply',
      submitForReview: 'Submit for Review',
      pendingReview: 'Pending Review',
      approved: 'Approved',
      rejected: 'Rejected',
      mySubmissions: 'My Custom NFTs',
      noSubmissions: 'You have not submitted any custom NFTs yet.',
      toyShelfTitle: 'NFT Toy Shelf',
      toyShelfSubtitle: 'Place and arrange up to 12 NFT collectibles from your vault on your cabinet podiums and public profile.',
      toyShelfEmpty: 'Claim or buy an NFT gift first, then place it on your display shelf.',
      addToShelf: 'Place on Shelf',
      onShelf: 'On Shelf',
      shelfFull: 'Maximum 12 NFTs on shelf.',
      saveShelf: 'Save Shelf',
      shelfSaved: 'Shelf layout saved.',
      byCreator: 'by',
      availableToPlace: 'Owned NFTs',
    },
    jokes: {
      tabJokes: 'Jokes',
      title: 'Community Jokes',
      subtitle: 'Clean developer, chess, and Minecraft humor from VOIDCORE members.',
      postJoke: 'Post Joke',
      jokePlaceholder: 'Share a clean dev, chess, or Minecraft joke...',
      allCategories: 'All Topics',
      submitJoke: 'Publish Joke',
      empty: 'No jokes in this topic yet.',
    },
    services: {
      title: 'Services Marketplace',
      subtitle: 'Hire developers, security auditors, Minecraft server builders, chess coaches, and designers — or sell your own services.',
      publishService: 'List a Service',
      allCategories: 'All Categories',
      serviceTitle: 'Service Title',
      serviceCategory: 'Category',
      serviceDesc: 'Scope & Details',
      priceType: 'Pricing Model',
      price: 'Price (USD)',
      deliveryDays: 'Delivery (days)',
      contactNote: 'Contact / Delivery Note (optional)',
      requestService: 'Request Service',
      orderTitle: 'Request Service',
      requirements: 'Describe your task or requirements',
      submitOrder: 'Send Request',
      noServices: 'No services listed in this category yet. Publish the first offer.',
      myServices: 'My Services',
      pause: 'Pause',
      resume: 'Activate',
      fixed: 'Fixed',
      hourly: 'Hourly',
      starting: 'From',
      days: 'days',
      incomingOrders: 'Incoming Service Orders',
      myRequests: 'My Service Requests',
      accept: 'Accept',
      complete: 'Mark Complete',
      cancel: 'Cancel',
      honestNote: 'Service requests are logged directly in Firestore for direct agreement; card/crypto payouts link through your Wallet settings.',
    },
    footer: {
      rights: 'VOIDCORE. Legal software marketplace and developer community.',
      legal: 'Legal & Trust',
      platform: 'Platform',
      terms: 'Terms of Service',
      privacy: 'Privacy Policy',
      cookies: 'Cookie Policy',
      refund: 'Refund Policy',
      distribution: 'Distribution Policy',
      acceptableUse: 'Acceptable Use',
      dmca: 'Copyright / DMCA',
      reportAbuse: 'Report Abuse',
      contact: 'Contact',
    },
  },
  ru: {
    brandSlogan: 'За гранью кода. За гранью пределов.',
    nav: {
      home: 'Главная',
      marketplace: 'Маркетплейс',
      software: 'Программы',
      articles: 'Публикации',
      community: 'Сообщество',
      developers: 'Разработчики',
      services: 'Услуги',
      games: 'Игры',
      search: 'Поиск',
      signIn: 'Войти',
      register: 'Регистрация',
      cart: 'Корзина',
      notifications: 'Уведомления',
      dashboard: 'Кабинет',
      upload: 'Загрузить ПО',
      seller: 'Продажи',
      wallet: 'Карты и крипто',
      admin: 'Админ-панель',
      messages: 'Сообщения',
      settings: 'Настройки',
      purchases: 'Покупки',
      signOut: 'Выйти',
    },
    hero: {
      title: 'Новое поколение программного обеспечения.',
      subtitle: 'Открывайте легальные программы, изучайте независимые проекты и общайтесь с разработчиками.',
      primaryCta: 'Открыть маркетплейс',
      secondaryCta: 'Войти в сообщество',
      skipIntro: 'Пропустить интро',
      replayIntro: 'Повторить интро',
    },
    sections: {
      popularSoftware: 'Популярные программы',
      popularSoftwareSub: 'Проверенные утилиты, инструменты разработки и исходные коды.',
      latestPublications: 'Последние публикации',
      latestPublicationsSub: 'Технические статьи, дневники разработки и разборы архитектуры.',
      featuredAuthors: 'Рекомендуемые авторы',
      featuredAuthorsSub: 'Инженеры, создающие open-source и коммерческие продукты.',
      categories: 'Популярные категории',
      categoriesSub: 'Выбирайте программы по ОС, безопасности, автоматизации и плагинам.',
      recentDiscussions: 'Последние обсуждения',
      recentDiscussionsSub: 'Активные технические дискуссии в сообществе VOIDCORE.',
      platformUpdates: 'Обновления платформы',
      viewAll: 'Смотреть все',
    },
    marketplace: {
      title: 'Каталог программ',
      subtitle: 'Легальные программы, инструменты разработчика, скрипты и исходный код с проверкой лицензий.',
      searchPlaceholder: 'Поиск программ, тегов или лицензий...',
      allCategories: 'Все категории',
      allPricing: 'Любая цена',
      freeOnly: 'Все бесплатные',
      paidOnly: 'В продаже',
      openSourceOnly: 'Open Source',
      freewareOnly: 'Бесплатно (без продажи)',
      modeForSale: 'В продаже',
      modeOpenSource: 'Open Source',
      modeFree: 'Бесплатно',
      pendingReview: 'На проверке',
      sortPopular: 'По популярности',
      sortNewest: 'Сначала новые',
      sortRating: 'По рейтингу',
      sortPriceAsc: 'Сначала дешевле',
      sortPriceDesc: 'Сначала дороже',
      addToCart: 'В корзину',
      addedToCart: 'В корзине',
      emptyTitle: 'Программы не найдены',
      emptyBody: 'Попробуйте изменить фильтр категории, типа распространения или поисковый запрос.',
      noCatalogTitle: 'Каталог пока пуст',
      noCatalogBody: 'Зарегистрируйтесь или войдите, чтобы добавить свою программу в продажу, в open source или бесплатно — с файлом или без него.',
      resetFilters: 'Сбросить фильтры',
      viewRepository: 'Открыть исходники / ссылку',
    },
    checkout: {
      title: 'Оформление заказа',
      testModeBannerTitle: 'Платёжный провайдер не подключён — тестовый режим',
      testModeBannerBody: 'Боевой платёжный шлюз пока не настроен. Платные заказы сохраняются со статусом ожидания без списания средств с карты.',
      subtotal: 'Сумма',
      platformFee: 'Комиссия платформы (8%)',
      total: 'Итого',
      placeOrder: 'Сохранить тестовый заказ',
      freeClaim: 'Получить бесплатную лицензию',
    },
    wallet: {
      title: 'Карты и криптокошельки',
      subtitle: 'Привяжите банковскую карту или публичный криптокошелёк, чтобы покупать программы и получать 92% с продаж.',
      noticeTitle: 'Безопасность и статус провайдера',
      noticeBody: 'Никогда не вводите полный номер карты, CVV, seed-фразу или приватный ключ. Для карт сохраняются только платёжная система и последние 4 цифры; для крипто — только публичный адрес получения. Автоматическое списание и выплаты включаются после подключения платёжного провайдера на сервере.',
      addCard: 'Привязать карту',
      addCrypto: 'Привязать криптокошелёк',
      cardsTab: 'Банковская карта',
      cryptoTab: 'Криптокошелёк',
      savedMethods: 'Привязанные способы',
      emptyMethods: 'Карты и криптокошельки пока не привязаны.',
      defaultBuy: 'Основной для покупок',
      defaultPayout: 'Основной для выплат',
      usageBuy: 'Только покупки',
      usagePayout: 'Только выплаты',
      usageBoth: 'Покупки и выплаты',
      publicCheckout: 'Показывать этот публичный крипто-адрес покупателям при оплате',
      connectBrowser: 'Определить кошелёк браузера (EVM)',
      payoutDestination: 'Куда придут деньги',
      selectPaymentMethod: 'Выберите способ оплаты',
      linkNewMethod: 'Привязать карту или кошелёк',
      noMethodLinked: 'Способ получения выплат ещё не указан.',
      sellerCryptoTitle: 'Публичный крипто-адрес продавца',
      grossSales: 'Сумма продаж',
      netPayout: 'Ваша выплата (92%)',
      incomingSales: 'Продажи и выплаты',
      noSalesYet: 'Продаж пока нет.',
    },
    nft: {
      tabDiscussions: 'Обсуждения',
      tabGifts: 'NFT-подарки (15 бесплатно)',
      bannerTitle: 'NFT-подарки на форуме — 15 штук бесплатно лишь 1 неделю',
      bannerSubtitle: 'Успейте бесплатно забрать все 15 лимитированных подарков VOIDCORE или подарить их авторам тем и ответов до конца таймера.',
      promoEndsIn: 'Бесплатный доступ закончится через',
      promoEnded: 'Недельная бесплатная раздача завершена',
      freeThisWeek: 'БЕСПЛАТНО · 7 дней',
      openVault: 'Открыть подарки',
      catalogTitle: 'Коллекция NFT-подарков форума',
      catalogSubtitle: '15 лимитированных цифровых подарков внутри форума. Бесплатно только первую неделю запуска, затем включается обычная цена.',
      viewCatalog: 'Каталог (15)',
      viewCollection: 'Моя коллекция',
      allRarities: 'Любая редкость',
      claimFree: 'Забрать бесплатно',
      claimed: 'Уже в коллекции',
      giftMember: 'Подарить участнику',
      sendGift: 'Подарить',
      sending: 'Отправка...',
      chooseRecipient: 'Получатель',
      notePlaceholder: 'Короткое сообщение получателю (необязательно)...',
      noteLabel: 'Сообщение (необязательно)',
      afterPromo: 'после акции',
      promoExpiredNotice: 'Недельная бесплатная раздача завершена. Оплата подарков станет доступна после подключения платёжного провайдера.',
      emptyCollection: 'В вашей коллекции пока нет полученных NFT-подарков.',
      giftsReceived: 'NFT-подарки на форуме',
      fromSender: 'от',
      signInToClaim: 'Войдите, чтобы забирать и дарить NFT-подарки.',
      modalTitle: 'Отправить NFT-подарок',
      modalHint: 'Выберите один из 15 лимитированных подарков — он закрепится за этим сообщением на форуме и в профиле автора.',
      editionLabel: 'Тираж',
      honestNote: 'Внутрифорумные цифровые коллекционные подарки VOIDCORE (без внешних блокчейн-комиссий).',
      freeBadge: 'БЕСПЛАТНО',
      daySuffix: 'д',
      allThemes: 'Все тематики',
      createNft: 'Создать NFT',
      createNftTitle: 'Создать свой NFT',
      createNftHint: 'Создайте свою коллекционную игрушку. Каждый NFT проходит модерацию администратора перед публикацией в каталоге.',
      nftName: 'Название NFT',
      nftDesc: 'Описание',
      nftTheme: 'Тематика',
      nftRarity: 'Редкость',
      nftIcon: 'Значок',
      nftColor: 'Цвет',
      nftPrice: 'Цена после акции (USD)',
      nftSupply: 'Тираж',
      submitForReview: 'Отправить на проверку',
      pendingReview: 'На проверке',
      approved: 'Одобрено',
      rejected: 'Отклонено',
      mySubmissions: 'Мои созданные NFT',
      noSubmissions: 'Вы ещё не отправляли свои NFT на проверку.',
      toyShelfTitle: 'Полка NFT-игрушек',
      toyShelfSubtitle: 'Расставьте до 12 взятых или купленных NFT на витрине вашего кабинета и публичного профиля.',
      toyShelfEmpty: 'Сначала заберите или купите NFT-подарок, чтобы поставить его на полку.',
      addToShelf: 'На полку',
      onShelf: 'На полке',
      shelfFull: 'На полке максимум 12 NFT.',
      saveShelf: 'Сохранить полку',
      shelfSaved: 'Расположение игрушек сохранено.',
      byCreator: 'автор:',
      availableToPlace: 'Ваши NFT',
    },
    jokes: {
      tabJokes: 'Шутки',
      title: 'Шутки сообщества',
      subtitle: 'Лёгкий юмор про программирование, шахматы, Майнкрафт и будни разработчиков.',
      postJoke: 'Добавить шутку',
      jokePlaceholder: 'Напишите шутку про код, шахматы или Майнкрафт...',
      allCategories: 'Все темы',
      submitJoke: 'Опубликовать',
      empty: 'В этой теме шуток пока нет.',
    },
    services: {
      title: 'Биржа услуг',
      subtitle: 'Продавайте и заказывайте услуги: разработку ПО, аудит безопасности, настройку серверов Minecraft, обучение шахматам, дизайн и DevOps.',
      publishService: 'Добавить услугу',
      allCategories: 'Все категории',
      serviceTitle: 'Название услуги',
      serviceCategory: 'Категория',
      serviceDesc: 'Что входит в услугу',
      priceType: 'Формат цены',
      price: 'Цена (USD)',
      deliveryDays: 'Срок (дней)',
      contactNote: 'Примечание для связи (необязательно)',
      requestService: 'Заказать',
      orderTitle: 'Заказ услуги',
      requirements: 'Опишите задачу и требования',
      submitOrder: 'Отправить заявку',
      noServices: 'В этой категории пока нет услуг. Станьте первым автором.',
      myServices: 'Мои услуги',
      pause: 'Пауза',
      resume: 'Включить',
      fixed: 'Фикс',
      hourly: 'В час',
      starting: 'От',
      days: 'дн.',
      incomingOrders: 'Входящие заказы услуг',
      myRequests: 'Мои заявки на услуги',
      accept: 'Принять',
      complete: 'Завершить',
      cancel: 'Отменить',
      honestNote: 'Заявки сохраняются в базе для прямого согласования; реквизиты выплат (карта / крипто) настраиваются в Кошельке.',
    },
    footer: {
      rights: 'VOIDCORE. Площадка легального ПО и сообщество разработчиков.',
      legal: 'Правовые документы',
      platform: 'Платформа',
      terms: 'Пользовательское соглашение',
      privacy: 'Политика конфиденциальности',
      cookies: 'Политика Cookie',
      refund: 'Политика возвратов',
      distribution: 'Правила распространения ПО',
      acceptableUse: 'Допустимое использование',
      dmca: 'Авторские права / DMCA',
      reportAbuse: 'Сообщить о нарушении',
      contact: 'Контакты',
    },
  },
  ka: {
    brandSlogan: 'კოდის მიღმა. საზღვრების მიღმა.',
    nav: {
      home: 'მთავარი',
      marketplace: 'მარკეტპლეისი',
      software: 'პროგრამები',
      articles: 'პუბლიკაციები',
      community: 'საზოგადოება',
      developers: 'დეველოპერები',
      services: 'სერვისები',
      games: 'თამაშები',
      search: 'ძებნა',
      signIn: 'შესვლა',
      register: 'რეგისტრაცია',
      cart: 'კალათა',
      notifications: 'შეტყობინებები',
      dashboard: 'კაბინეტი',
      upload: 'ატვირთვა',
      seller: 'გაყიდვები',
      wallet: 'ბარათები და კრიპტო',
      admin: 'ადმინ-პანელი',
      messages: 'შეტყობინებები',
      settings: 'პარამეტრები',
      purchases: 'შესყიდვები',
      signOut: 'გასვლა',
    },
    hero: {
      title: 'პროგრამული უზრუნველყოფის ახალი თაობა.',
      subtitle: 'აღმოაჩინეთ ლეგალური პროგრამები, დამოუკიდებელი პროექტები და შეუერთდით დეველოპერების საზოგადოებას.',
      primaryCta: 'მარკეტპლეისის ნახვა',
      secondaryCta: 'საზოგადოებაში გაწევრიანება',
      skipIntro: 'ინტროს გამოტოვება',
      replayIntro: 'ინტროს გამეორება',
    },
    sections: {
      popularSoftware: 'პოპულარული პროგრამები',
      popularSoftwareSub: 'დამოუკიდებელი ინჟინრების ინსტრუმენტები და უტილიტები.',
      latestPublications: 'უახლესი პუბლიკაციები',
      latestPublicationsSub: 'ტექნიკური სტატიები, დევლოგები და არქიტექტურული მიმოხილვები.',
      featuredAuthors: 'რჩეული დეველოპერები',
      featuredAuthorsSub: 'ინჟინრები, რომლებიც ქმნიან open-source და კომერციულ პროდუქტებს.',
      categories: 'კატეგორიები',
      categoriesSub: 'დაათვალიერეთ პროგრამები ოპერაციული სისტემებისა და უსაფრთხოების მიხედვით.',
      recentDiscussions: 'ბოლო დისკუსიები',
      recentDiscussionsSub: 'აქტიური ტექნიკური განხილვები VOIDCORE-ის საზოგადოებაში.',
      platformUpdates: 'პლატფორმის განახლებები',
      viewAll: 'ყველას ნახვა',
    },
    marketplace: {
      title: 'პროგრამების კატალოგი',
      subtitle: 'ლეგალური პროგრამები, დეველოპერის ხელსაწყოები, სკრიპტები და საწყისი კოდი.',
      searchPlaceholder: 'მოძებნეთ პროგრამა, თეგი ან ლიცენზია...',
      allCategories: 'ყველა კატეგორია',
      allPricing: 'ყველა ფასი',
      freeOnly: 'ყველა უფასო',
      paidOnly: 'გასაყიდი',
      openSourceOnly: 'Open Source',
      freewareOnly: 'უფასო (არაგასაყიდი)',
      modeForSale: 'გასაყიდი',
      modeOpenSource: 'Open Source',
      modeFree: 'უფასო',
      pendingReview: 'განხილვაშია',
      sortPopular: 'პოპულარობით',
      sortNewest: 'უახლესი',
      sortRating: 'რეიტინგით',
      sortPriceAsc: 'ფასი: ზრდადობით',
      sortPriceDesc: 'ფასი: კლებადობით',
      addToCart: 'კალათაში დამატება',
      addedToCart: 'კალათაშია',
      emptyTitle: 'პროგრამა ვერ მოიძებნა',
      emptyBody: 'შეცვალეთ ფილტრი ან საძიებო სიტყვა სხვა შედეგების სანახავად.',
      noCatalogTitle: 'კატალოგი ჯერ ცარიელია',
      noCatalogBody: 'დარეგისტრირდით ან შედით სისტემაში, რათა დაამატოთ საკუთარი პროგრამა გასაყიდად, open source-ში ან უფასოდ — ფაილით ან მის გარეშე.',
      resetFilters: 'ფილტრების გასუფთავება',
      viewRepository: 'წყაროს / ბმულის გახსნა',
    },
    checkout: {
      title: 'შეკვეთის შეჯამება',
      testModeBannerTitle: 'გადახდის პროვაიდერი არ არის ჩართული — სატესტო რეჟიმი',
      testModeBannerBody: 'გადახდის სისტემა ჯერ არ არის მიერთებული. ფასიანი შეკვეთები ინახება მოლოდინის სტატუსით ბარათიდან თანხის ჩამოჭრის გარეშე.',
      subtotal: 'ჯამი',
      platformFee: 'პლატფორმის საკომისიო (8%)',
      total: 'სულ',
      placeOrder: 'სატესტო შეკვეთის შენახვა',
      freeClaim: 'უფასო ლიცენზიის მიღება',
    },
    wallet: {
      title: 'ბარათები და კრიპტოსაფულეები',
      subtitle: 'მიაბით საბანკო ბარათი ან საჯარო კრიპტომისამართი პროგრამების შესაძენად და 92%-იანი გადახდების მისაღებად.',
      noticeTitle: 'უსაფრთხოება და პროვაიდერის სტატუსი',
      noticeBody: 'არასდროს შეიყვანოთ ბარათის სრული ნომერი, CVV, seed-ფრაზა ან პირადი გასაღები. ინახება მხოლოდ ბარათის ბრენდი და ბოლო 4 ციფრი ან კრიპტოს საჯარო მისამართი.',
      addCard: 'ბარათის მიბმა',
      addCrypto: 'კრიპტოსაფულის მიბმა',
      cardsTab: 'საბანკო ბარათი',
      cryptoTab: 'კრიპტოსაფულე',
      savedMethods: 'მიბმული მეთოდები',
      emptyMethods: 'ბარათები ან კრიპტოსაფულეები ჯერ არ არის მიბმული.',
      defaultBuy: 'ძირითადი შესყიდვებისთვის',
      defaultPayout: 'ძირითადი ჩარიცხვებისთვის',
      usageBuy: 'მხოლოდ შესყიდვები',
      usagePayout: 'მხოლოდ ჩარიცხვები',
      usageBoth: 'ყიდვა და ჩარიცხვები',
      publicCheckout: 'აჩვენე ეს საჯარო კრიპტომისამართი მყიდველებს',
      connectBrowser: 'ბრაუზერის საფულის დაკავშირება (EVM)',
      payoutDestination: 'ჩარიცხვის მისამართი',
      selectPaymentMethod: 'აირჩიეთ გადახდის მეთოდი',
      linkNewMethod: 'ბარათის ან საფულის მიბმა',
      noMethodLinked: 'ჩარიცხვის მეთოდი ჯერ არ არის მითითებული.',
      sellerCryptoTitle: 'გამყიდველის საჯარო კრიპტომისამართი',
      grossSales: 'გაყიდვების ჯამი',
      netPayout: 'თქვენი ჩარიცხვა (92%)',
      incomingSales: 'გაყიდვები და ჩარიცხვები',
      noSalesYet: 'გაყიდვები ჯერ არ არის.',
    },
    nft: {
      tabDiscussions: 'დისკუსიები',
      tabGifts: 'NFT საჩუქრები (15 უფასო)',
      bannerTitle: 'ფორუმის NFT საჩუქრები — 15 ცალი უფასოა მხოლოდ 1 კვირა',
      bannerSubtitle: 'მიიღეთ 15 ლიმიტირებული VOIDCORE საჩუქარი უფასოდ ან აჩუქეთ ფორუმის ავტორებს ტაიმერის ამოწურვამდე.',
      promoEndsIn: 'უფასო პერიოდი სრულდება',
      promoEnded: '1-კვირიანი უფასო პერიოდი დასრულდა',
      freeThisWeek: 'უფასო · 7 დღე',
      openVault: 'საჩუქრების ნახვა',
      catalogTitle: 'ფორუმის NFT საჩუქრების საცავი',
      catalogSubtitle: '15 ლიმიტირებული ციფრული საჩუქარი ფორუმისთვის. უფასოა მხოლოდ პირველი 1 კვირა.',
      viewCatalog: 'კატალოგი (15)',
      viewCollection: 'ჩემი კოლექცია',
      allRarities: 'ყველა იშვიათობა',
      claimFree: 'უფასოდ მიღება',
      claimed: 'კოლექციაშია',
      giftMember: 'წევრისთვის ჩუქება',
      sendGift: 'ჩუქება',
      sending: 'იგზავნება...',
      chooseRecipient: 'მიმღები',
      notePlaceholder: 'მოკლე შეტყობინება (არასავალდებულო)...',
      noteLabel: 'შეტყობინება (არასავალდებულო)',
      afterPromo: 'აქციის შემდეგ',
      promoExpiredNotice: '1-კვირიანი უფასო პერიოდი დასრულდა. გადახდა გააქტიურდება პროვაიდერის მიერთების შემდეგ.',
      emptyCollection: 'თქვენს კოლექციაში ჯერ არ არის NFT საჩუქრები.',
      giftsReceived: 'ფორუმის NFT საჩუქრები',
      fromSender: 'გამომგზავნი:',
      signInToClaim: 'შედით სისტემაში NFT საჩუქრების მისაღებად ან გასაგზავნად.',
      modalTitle: 'NFT საჩუქრის გაგზავნა',
      modalHint: 'აირჩიეთ 15-დან ერთ-ერთი ლიმიტირებული საჩუქარი.',
      editionLabel: 'ტირაჟი',
      honestNote: 'VOIDCORE ფორუმის ციფრული კოლექციური საჩუქრები (ბლოკჩეინ საკომისიოს გარეშე).',
      freeBadge: 'უფასო',
      daySuffix: 'დ',
      allThemes: 'ყველა თემა',
      createNft: 'NFT-ის შექმნა',
      createNftTitle: 'საკუთარი NFT-ის შექმნა',
      createNftHint: 'შექმენით საკუთარი კოლექციური NFT. გამოქვეყნებამდე გადის ადმინისტრაციის შემოწმებას.',
      nftName: 'NFT სახელი',
      nftDesc: 'აღწერა',
      nftTheme: 'თემატიკა',
      nftRarity: 'იშვიათობა',
      nftIcon: 'ემბლემა',
      nftColor: 'ფერი',
      nftPrice: 'ფასი (USD)',
      nftSupply: 'ტირაჟი',
      submitForReview: 'განხილვაზე გაგზავნა',
      pendingReview: 'მოლოდინშია',
      approved: 'დამტკიცებულია',
      rejected: 'უარყოფილია',
      mySubmissions: 'ჩემი NFT განაცხადები',
      noSubmissions: 'თქვენ ჯერ არ გაგიგზავნიათ საკუთარი NFT.',
      toyShelfTitle: 'NFT სათამაშოების თარო',
      toyShelfSubtitle: 'განალაგეთ 12-მდე NFT თქვენს კაბინეტსა და საჯარო პროფილზე.',
      toyShelfEmpty: 'ჯერ მიიღეთ ან შეიძინეთ NFT თაროზე დასადებად.',
      addToShelf: 'თაროზე დადება',
      onShelf: 'თაროზეა',
      shelfFull: 'მაქსიმუმ 12 NFT თაროზე.',
      saveShelf: 'თაროს შენახვა',
      shelfSaved: 'თარო შენახულია.',
      byCreator: 'ავტორი:',
      availableToPlace: 'თქვენი NFT-ები',
    },
    jokes: {
      tabJokes: 'ხუმრობები',
      title: 'საზოგადოების ხუმრობები',
      subtitle: 'იუმორი პროგრამირებაზე, ჭადრაკზე და მაინკრაფტზე.',
      postJoke: 'ხუმრობის დამატება',
      jokePlaceholder: 'დაწერეთ ხუმრობა...',
      allCategories: 'ყველა თემა',
      submitJoke: 'გამოქვეყნება',
      empty: 'ხუმრობები ჯერ არ არის.',
    },
    services: {
      title: 'სერვისების მარკეტი',
      subtitle: 'შესთავაზეთ ან შეუკვეთეთ დეველოპმენტი, აუდიტი, მაინკრაფტ სერვერები, ჭადრაკის ბოტები და დიზაინი.',
      publishService: 'სერვისის დამატება',
      allCategories: 'ყველა კატეგორია',
      serviceTitle: 'სერვისის სახელი',
      serviceCategory: 'კატეგორია',
      serviceDesc: 'დეტალები',
      priceType: 'ფასის ტიპი',
      price: 'ფასი (USD)',
      deliveryDays: 'ვადა (დღე)',
      contactNote: 'საკონტაქტო შენიშვნა',
      requestService: 'შეკვეთა',
      orderTitle: 'სერვისის შეკვეთა',
      requirements: 'აღწერეთ დავალება',
      submitOrder: 'გაგზავნა',
      noServices: 'სერვისები ჯერ არ არის.',
      myServices: 'ჩემი სერვისები',
      pause: 'პაუზა',
      resume: 'ჩართვა',
      fixed: 'ფიქს.',
      hourly: 'საათში',
      starting: '-დან',
      days: 'დღე',
      incomingOrders: 'შემოსული შეკვეთები',
      myRequests: 'ჩემი მოთხოვნები',
      accept: 'მიღება',
      complete: 'დასრულება',
      cancel: 'გაუქმება',
      honestNote: 'შეკვეთები ინახება Firestore-ში პირდაპირი შეთანხმებისთვის.',
    },
    footer: {
      rights: 'VOIDCORE. ლეგალური პროგრამული მარკეტპლეისი და დეველოპერების საზოგადოება.',
      legal: 'სამართლებრივი',
      platform: 'პლატფორმა',
      terms: 'მომსახურების პირობები',
      privacy: 'კონფიდენციალურობის პოლიტიკა',
      cookies: 'Cookie პოლიტიკა',
      refund: 'თანხის დაბრუნება',
      distribution: 'გავრცელების წესები',
      acceptableUse: 'დასაშვები გამოყენება',
      dmca: 'საავტორო უფლებები / DMCA',
      reportAbuse: 'დარღვევის შეტყობინება',
      contact: 'კონტაქტი',
    },
  },
};
