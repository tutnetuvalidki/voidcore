import type { Language } from '../types';

export interface GrowthCopy {
  // Navigation & Notifications
  roadmapNav: string;
  notifEmpty: string;
  notifViewAll: string;
  notifMarkRead: string;
  dmSearchPlaceholder: string;
  dmUnread: string;
  // Collections, Bundles & Promo Codes
  tabCatalog: string;
  tabCollections: string;
  collectionsTitle: string;
  collectionsSubtitle: string;
  createCollection: string;
  collectionNamePlaceholder: string;
  collectionDescPlaceholder: string;
  collectionEmpty: string;
  addToCollection: string;
  savedInCollection: string;
  bundlesTitle: string;
  createBundle: string;
  bundleAddCart: string;
  bundleSave: string;
  bundleEmpty: string;
  promoTitle: string;
  promoPlaceholder: string;
  promoApply: string;
  promoRemove: string;
  promoDiscount: string;
  promoCreateTitle: string;
  promoActiveList: string;
  promoInvalid: string;
  // Teams & XP Pass
  tabDevs: string;
  tabTeams: string;
  teamsTitle: string;
  teamsSubtitle: string;
  createTeam: string;
  teamNamePlaceholder: string;
  teamTagPlaceholder: string;
  teamDescPlaceholder: string;
  teamJoin: string;
  teamLeave: string;
  teamMembers: string;
  teamScore: string;
  teamEmpty: string;
  xpTitle: string;
  xpLevel: string;
  xpNext: string;
  xpRewardsTitle: string;
  xpUnlocked: string;
  xpLocked: string;
  // Referrals
  refTitle: string;
  refSubtitle: string;
  refCodeLabel: string;
  refLinkLabel: string;
  refCopy: string;
  refCopied: string;
  refInvitedCount: string;
  refBonusXp: string;
  refApplyPlaceholder: string;
  refApplyBtn: string;
  // Roadmap
  roadmapTitle: string;
  roadmapSubtitle: string;
  roadmapNewIdea: string;
  roadmapIdeaTitle: string;
  roadmapIdeaDesc: string;
  roadmapCategory: string;
  roadmapSubmit: string;
  roadmapAll: string;
  roadmapPlanned: string;
  roadmapInProgress: string;
  roadmapDone: string;
  roadmapVote: string;
  roadmapVoted: string;
  roadmapEmpty: string;
  // 3D NFT Showroom
  showroomTab: string;
  showroomTitle: string;
  showroomSubtitle: string;
  showroomLighting: string;
  showroomPodium: string;
  showroomMood: string;
  showroomSlots: string;
  showroomSave: string;
  showroomSaved: string;
  showroomDragHint: string;
  showroomEmptyHint: string;
}

export const GROWTH_COPY: Record<Language, GrowthCopy> = {
  en: {
    roadmapNav: 'Roadmap',
    notifEmpty: 'No notifications yet.',
    notifViewAll: 'Open all notifications',
    notifMarkRead: 'Mark all read',
    dmSearchPlaceholder: 'Search members...',
    dmUnread: 'New',
    tabCatalog: 'Catalog',
    tabCollections: 'Collections & Bundles',
    collectionsTitle: 'Software Collections & Wishlists',
    collectionsSubtitle: 'Organize favorite tools into custom lists and share discounted software bundles.',
    createCollection: 'Create Collection',
    collectionNamePlaceholder: 'Collection name (e.g. Dev Essentials)',
    collectionDescPlaceholder: 'Short note about this collection',
    collectionEmpty: 'No collections yet. Create your first curated list.',
    addToCollection: 'Save to collection',
    savedInCollection: 'Saved',
    bundlesTitle: 'Discounted Software Bundles',
    createBundle: 'Create Bundle',
    bundleAddCart: 'Add Bundle to Cart',
    bundleSave: 'Save',
    bundleEmpty: 'No bundles published yet.',
    promoTitle: 'Promo Code',
    promoPlaceholder: 'Enter code (e.g. VOID20)',
    promoApply: 'Apply',
    promoRemove: 'Remove',
    promoDiscount: 'Promo Discount',
    promoCreateTitle: 'Seller Promo Codes & Bundles',
    promoActiveList: 'Active Promo Codes',
    promoInvalid: 'Promo code is invalid, expired, or does not apply to items in your cart.',
    tabDevs: 'Developers',
    tabTeams: 'Teams & Studios',
    teamsTitle: 'Developer Teams & Studios',
    teamsSubtitle: 'Form a team, pool reputation and arcade scores, and climb the studio ranking.',
    createTeam: 'Create Team',
    teamNamePlaceholder: 'Studio name',
    teamTagPlaceholder: 'TAG (2–6)',
    teamDescPlaceholder: 'What does your team build?',
    teamJoin: 'Join',
    teamLeave: 'Leave',
    teamMembers: 'members',
    teamScore: 'Studio Score',
    teamEmpty: 'No teams yet. Start the first studio on VOIDCORE.',
    xpTitle: 'Seasonal XP Pass & Rewards',
    xpLevel: 'Level',
    xpNext: 'to next level',
    xpRewardsTitle: 'Reward Track',
    xpUnlocked: 'Unlocked',
    xpLocked: 'Lvl',
    refTitle: 'Referral Program',
    refSubtitle: 'Share your invite link to earn +150 XP and bonus reputation for every developer who joins.',
    refCodeLabel: 'Your Invite Code',
    refLinkLabel: 'Personal Link',
    refCopy: 'Copy Link',
    refCopied: 'Copied',
    refInvitedCount: 'Invited Members',
    refBonusXp: 'Bonus XP Earned',
    refApplyPlaceholder: 'Enter friend invite code (VC-...)',
    refApplyBtn: 'Apply Code',
    roadmapTitle: 'Ideas Board & Public Roadmap',
    roadmapSubtitle: 'Propose new features, vote for priorities, and track what ships next.',
    roadmapNewIdea: 'Submit Idea',
    roadmapIdeaTitle: 'Feature title',
    roadmapIdeaDesc: 'Describe why this helps the community',
    roadmapCategory: 'Category',
    roadmapSubmit: 'Publish Idea',
    roadmapAll: 'All',
    roadmapPlanned: 'Planned',
    roadmapInProgress: 'In Progress',
    roadmapDone: 'Done',
    roadmapVote: 'Vote',
    roadmapVoted: 'Voted',
    roadmapEmpty: 'No ideas in this status yet.',
    showroomTab: '3D Showroom',
    showroomTitle: 'Interactive 3D NFT Showroom',
    showroomSubtitle: 'Arrange up to 6 owned 3D NFTs on pedestals with custom lighting, materials, and atmosphere.',
    showroomLighting: 'Lighting',
    showroomPodium: 'Podium',
    showroomMood: 'Atmosphere',
    showroomSlots: 'Pedestal Slots',
    showroomSave: 'Save Showroom',
    showroomSaved: 'Showroom saved to profile.',
    showroomDragHint: 'Drag to orbit · Scroll to zoom',
    showroomEmptyHint: 'Claim or win NFTs in the catalog to place them onto pedestals.',
  },
  ru: {
    roadmapNav: 'Идеи',
    notifEmpty: 'Пока нет уведомлений.',
    notifViewAll: 'Все уведомления',
    notifMarkRead: 'Прочитать все',
    dmSearchPlaceholder: 'Поиск участников...',
    dmUnread: 'Новое',
    tabCatalog: 'Каталог',
    tabCollections: 'Подборки и комплекты',
    collectionsTitle: 'Подборки софта и списки желаемого',
    collectionsSubtitle: 'Собирайте любимые программы в тематические списки и покупайте наборы со скидкой.',
    createCollection: 'Создать подборку',
    collectionNamePlaceholder: 'Название (например, Инструменты Dev)',
    collectionDescPlaceholder: 'Короткое описание подборки',
    collectionEmpty: 'Подборок пока нет. Создайте свой первый список.',
    addToCollection: 'В подборку',
    savedInCollection: 'Сохранено',
    bundlesTitle: 'Комплекты софта со скидкой',
    createBundle: 'Создать комплект',
    bundleAddCart: 'Добавить комплект',
    bundleSave: 'Скидка',
    bundleEmpty: 'Комплекты пока не опубликованы.',
    promoTitle: 'Промокод',
    promoPlaceholder: 'Введите код (например, VOID20)',
    promoApply: 'Применить',
    promoRemove: 'Убрать',
    promoDiscount: 'Скидка по промокоду',
    promoCreateTitle: 'Промокоды и комплекты продавца',
    promoActiveList: 'Активные промокоды',
    promoInvalid: 'Промокод не найден, истёк или не подходит к товарам в корзине.',
    tabDevs: 'Разработчики',
    tabTeams: 'Команды и студии',
    teamsTitle: 'Команды и студии разработчиков',
    teamsSubtitle: 'Объединяйтесь в команды, суммируйте репутацию и очки игр, поднимайтесь в рейтинге.',
    createTeam: 'Создать команду',
    teamNamePlaceholder: 'Название студии',
    teamTagPlaceholder: 'ТЕГ (2–6)',
    teamDescPlaceholder: 'Чем занимается команда?',
    teamJoin: 'Вступить',
    teamLeave: 'Выйти',
    teamMembers: 'участников',
    teamScore: 'Рейтинг студии',
    teamEmpty: 'Команд пока нет. Основайте первую студию на VOIDCORE.',
    xpTitle: 'Шкала уровней и награды',
    xpLevel: 'Уровень',
    xpNext: 'до следующего уровня',
    xpRewardsTitle: 'Лента наград',
    xpUnlocked: 'Открыто',
    xpLocked: 'Ур.',
    refTitle: 'Реферальная программа',
    refSubtitle: 'Делитесь ссылкой приглашения и получайте +150 XP за каждого нового участника.',
    refCodeLabel: 'Ваш код приглашения',
    refLinkLabel: 'Личная ссылка',
    refCopy: 'Скопировать',
    refCopied: 'Скопировано',
    refInvitedCount: 'Приглашено',
    refBonusXp: 'Бонус XP',
    refApplyPlaceholder: 'Код друга (VC-...)',
    refApplyBtn: 'Применить код',
    roadmapTitle: 'Доска идей и Roadmap',
    roadmapSubtitle: 'Предлагайте функции, голосуйте за приоритеты и следите за статусом разработки.',
    roadmapNewIdea: 'Предложить идею',
    roadmapIdeaTitle: 'Название идеи',
    roadmapIdeaDesc: 'Почему это полезно для сообщества',
    roadmapCategory: 'Категория',
    roadmapSubmit: 'Опубликовать',
    roadmapAll: 'Все',
    roadmapPlanned: 'В планах',
    roadmapInProgress: 'В работе',
    roadmapDone: 'Готово',
    roadmapVote: 'Поддержать',
    roadmapVoted: 'Голос учтён',
    roadmapEmpty: 'В этом статусе идей пока нет.',
    showroomTab: '3D-комната',
    showroomTitle: 'Интерактивная 3D-комната NFT',
    showroomSubtitle: 'Расставьте до 6 своих 3D NFT на подиумы, выберите свет, материал и атмосферу зала.',
    showroomLighting: 'Освещение',
    showroomPodium: 'Подиум',
    showroomMood: 'Атмосфера',
    showroomSlots: 'Подиумы',
    showroomSave: 'Сохранить 3D-зал',
    showroomSaved: 'Настройки 3D-комнаты сохранены.',
    showroomDragHint: 'Тяните для вращения · Колёсико — масштаб',
    showroomEmptyHint: 'Заберите бесплатные или редкие NFT в каталоге, чтобы выставить их на подиум.',
  },
  ka: {
    roadmapNav: 'გეგმა',
    notifEmpty: 'შეტყობინებები არ არის.',
    notifViewAll: 'ყველა შეტყობინება',
    notifMarkRead: 'ყველას წაკითხვა',
    dmSearchPlaceholder: 'წევრების ძიება...',
    dmUnread: 'ახალი',
    tabCatalog: 'კატალოგი',
    tabCollections: 'კოლექციები და პაკეტები',
    collectionsTitle: 'პროგრამების კოლექციები',
    collectionsSubtitle: 'დააჯგუფეთ რჩეული პროგრამები და შეიძინეთ ფასდაკლებული პაკეტები.',
    createCollection: 'კოლექციის შექმნა',
    collectionNamePlaceholder: 'დასახელება',
    collectionDescPlaceholder: 'მოკლე აღწერა',
    collectionEmpty: 'კოლექციები ჯერ არ არის.',
    addToCollection: 'კოლექციაში',
    savedInCollection: 'შენახულია',
    bundlesTitle: 'ფასდაკლებული პაკეტები',
    createBundle: 'პაკეტის შექმნა',
    bundleAddCart: 'კალათაში დამატება',
    bundleSave: 'ფასდაკლება',
    bundleEmpty: 'პაკეტები ჯერ არ არის.',
    promoTitle: 'პრომოკოდი',
    promoPlaceholder: 'კოდი (მაგ. VOID20)',
    promoApply: 'გამოყენება',
    promoRemove: 'წაშლა',
    promoDiscount: 'პრომო ფასდაკლება',
    promoCreateTitle: 'პრომოკოდები და პაკეტები',
    promoActiveList: 'აქტიური პრომოკოდები',
    promoInvalid: 'პრომოკოდი არასწორია ან ვადაგასულია.',
    tabDevs: 'დეველოპერები',
    tabTeams: 'გუნდები და სტუდიები',
    teamsTitle: 'დეველოპერების გუნდები',
    teamsSubtitle: 'შექმენით სტუდია, დააგროვეთ ქულები და ადით რეიტინგში.',
    createTeam: 'გუნდის შექმნა',
    teamNamePlaceholder: 'სტუდიის სახელი',
    teamTagPlaceholder: 'ტეგი (2–6)',
    teamDescPlaceholder: 'მოკლე აღწერა',
    teamJoin: 'შეერთება',
    teamLeave: 'დატოვება',
    teamMembers: 'წევრი',
    teamScore: 'სტუდიის ქულა',
    teamEmpty: 'გუნდები ჯერ არ არის.',
    xpTitle: 'XP დონეები და ჯილდოები',
    xpLevel: 'დონე',
    xpNext: 'შემდეგ დონემდე',
    xpRewardsTitle: 'ჯილდოები',
    xpUnlocked: 'გახსნილია',
    xpLocked: 'დონე',
    refTitle: 'რეფერალური პროგრამა',
    refSubtitle: 'გააზიარეთ მოწვევის ბმული და მიიღეთ +150 XP თითოეულ ახალ წევრზე.',
    refCodeLabel: 'თქვენი კოდი',
    refLinkLabel: 'პირადი ბმული',
    refCopy: 'კოპირება',
    refCopied: 'დაკოპირდა',
    refInvitedCount: 'მოწვეული',
    refBonusXp: 'ბონუს XP',
    refApplyPlaceholder: 'მეგობრის კოდი (VC-...)',
    refApplyBtn: 'გამოყენება',
    roadmapTitle: 'იდეების დაფა და Roadmap',
    roadmapSubtitle: 'შესთავაზეთ ფუნქციები, ხმა მიეცით პრიორიტეტებს და თვალყური ადევნეთ პროგრესს.',
    roadmapNewIdea: 'იდეის დამატება',
    roadmapIdeaTitle: 'იდეის სათაური',
    roadmapIdeaDesc: 'რატომ არის ეს მნიშვნელოვანი',
    roadmapCategory: 'კატეგორია',
    roadmapSubmit: 'გამოქვეყნება',
    roadmapAll: 'ყველა',
    roadmapPlanned: 'დაგეგმილი',
    roadmapInProgress: 'პროცესშია',
    roadmapDone: 'დასრულებული',
    roadmapVote: 'ხმა',
    roadmapVoted: 'ხმა მიცემულია',
    roadmapEmpty: 'იდეები ჯერ არ არის.',
    showroomTab: '3D ოთახი',
    showroomTitle: 'ინტერაქტიული 3D NFT ოთახი',
    showroomSubtitle: 'განალაგეთ 6-მდე NFT პოდიუმზე და აირჩიეთ განათება და მასალა.',
    showroomLighting: 'განათება',
    showroomPodium: 'პოდიუმი',
    showroomMood: 'ატმოსფერო',
    showroomSlots: 'პოდიუმები',
    showroomSave: 'შენახვა',
    showroomSaved: '3D ოთახი შენახულია.',
    showroomDragHint: 'გადაათრიეთ მოსაბრუნებლად · გორგოლაჭი — მასშტაბი',
    showroomEmptyHint: 'მიიღეთ NFT-ები კატალოგში პოდიუმზე განსათავსებლად.',
  },
};
