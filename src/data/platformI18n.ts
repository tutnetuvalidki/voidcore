import type { Language, ServiceOrderStatus } from '../types';

export interface PlatformCopy {
  // 1. Tournaments & Leaderboards
  leaderboardTitle: string;
  tournamentBadge: string;
  tournamentHint: string;
  seasonLabel: string;
  noScoresYet: string;
  rankReward: (xp: number) => string;
  scoreUnitPoints: string;
  scoreUnitHits: string;
  scoreUnitMoves: string;

  // 2. Daily Challenges & Duels
  challengesTitle: string;
  challengesSubtitle: string;
  streakLabel: (n: number) => string;
  challengeSolved: string;
  challengeWrong: string;
  challengeCopyDuel: string;
  challengeDuelCopied: string;
  challengeKinds: Record<'chess' | 'code' | 'security', string>;

  // 3. Forum Nested Replies, Images & Trending Digest
  replyToComment: string;
  replyingTo: string;
  imageAttachmentLabel: string;
  imageAttachmentPlaceholder: string;
  invalidImageUrl: string;
  tabTrending: string;
  trendingTitle: string;
  trendingSubtitle: string;
  trendingTopics: string;
  trendingJokes: string;
  trendingGames: string;
  subscribeSection: string;
  subscribedSection: string;
  followingAuthorsOnly: string;
  noFollowingTopics: string;

  // 4. NFT Secondary Market & Auctions
  marketTab: string;
  marketTitle: string;
  marketSubtitle: string;
  listNftBtn: string;
  listNftTitle: string;
  saleTypeFixed: string;
  saleTypeAuction: string;
  startPriceLabel: string;
  durationHoursLabel: string;
  publishListingBtn: string;
  cancelListingBtn: string;
  buyNowBtn: string;
  placeBidBtn: string;
  currentBidLabel: string;
  bidsCountLabel: (n: number) => string;
  auctionEndedLabel: string;
  noMarketListings: string;
  selectOwnedNftLabel: string;
  filterAllListings: string;
  bidTooLow: string;
  listingCreated: string;
  bidPlaced: string;
  fixedOrderCreated: string;
  listingCancelled: string;

  // 5. Profile Customization & Showcase
  customizeTitle: string;
  avatarFrameLabel: string;
  bannerThemeLabel: string;
  statusTextLabel: string;
  statusPlaceholder: string;
  achievementsTitle: string;
  showcaseBestAnswers: string;
  showcaseGames: string;
  showcaseNfts: string;

  // 6. Services Escrow, Disputes & Reviews
  escrowTitle: string;
  escrowBadge: string;
  escrowStatus: Record<ServiceOrderStatus, string>;
  actionAccept: string;
  actionStartWork: string;
  actionSendReview: string;
  actionApproveComplete: string;
  actionOpenDispute: string;
  actionCancel: string;
  actionAdminResolveComplete: string;
  actionAdminRefundCancel: string;
  actionAdminResume: string;
  disputePrompt: string;
  leaveReviewTitle: string;
  submitReviewBtn: string;
  trustScoreLabel: string;
  verifiedDealsLabel: (n: number) => string;
  reviewsHeading: string;
  noReviewsYet: string;
}

export const PLATFORM_COPY: Record<Language, PlatformCopy> = {
  en: {
    leaderboardTitle: 'Seasonal Leaderboard',
    tournamentBadge: 'Active Tournament',
    tournamentHint: 'Top 3 players in each mini-game win bonus XP and profile medals at season close.',
    seasonLabel: 'Season',
    noScoresYet: 'Play a mini-game above to claim #1 on the leaderboard.',
    rankReward: (xp) => `+${xp} XP`,
    scoreUnitPoints: 'pts',
    scoreUnitHits: 'hits',
    scoreUnitMoves: 'moves',

    challengesTitle: 'Daily Challenges & Duels',
    challengesSubtitle: 'Solve chess tactics, coding puzzles, and security checks to build your streak and share duels.',
    streakLabel: (n) => `${n} day streak`,
    challengeSolved: 'Correct! XP awarded.',
    challengeWrong: 'Not quite — try another answer.',
    challengeCopyDuel: 'Copy duel link',
    challengeDuelCopied: 'Duel link copied!',
    challengeKinds: { chess: 'Chess', code: 'Code', security: 'Security' },

    replyToComment: 'Reply',
    replyingTo: 'Replying to',
    imageAttachmentLabel: 'Image URL (optional, https://)',
    imageAttachmentPlaceholder: 'https://example.com/screenshot.png',
    invalidImageUrl: 'Image URL must start with https://',
    tabTrending: 'Hot This Week',
    trendingTitle: 'Hot This Week',
    trendingSubtitle: 'Top discussions, jokes, and developer games ranked by community activity.',
    trendingTopics: 'Trending Topics',
    trendingJokes: 'Top Jokes',
    trendingGames: 'Trending Games',
    subscribeSection: 'Subscribe',
    subscribedSection: 'Subscribed',
    followingAuthorsOnly: 'Following only',
    noFollowingTopics: 'Follow developers or subscribe to sections to personalize your feed.',

    marketTab: 'Market & Auctions',
    marketTitle: 'NFT Market & Auctions',
    marketSubtitle: 'Resell collectibles from your shelf at a fixed price or host timed community auctions.',
    listNftBtn: 'List My NFT',
    listNftTitle: 'Create Market Listing',
    saleTypeFixed: 'Fixed Price',
    saleTypeAuction: 'Auction',
    startPriceLabel: 'Price / Starting Bid (USD)',
    durationHoursLabel: 'Auction Duration (hours)',
    publishListingBtn: 'Publish Listing',
    cancelListingBtn: 'Cancel',
    buyNowBtn: 'Buy Now',
    placeBidBtn: 'Place Bid',
    currentBidLabel: 'Current Bid',
    bidsCountLabel: (n) => `${n} ${n === 1 ? 'bid' : 'bids'}`,
    auctionEndedLabel: 'Ended',
    noMarketListings: 'No active listings yet. Be the first to list a collectible!',
    selectOwnedNftLabel: 'Select an owned NFT',
    filterAllListings: 'All Listings',
    bidTooLow: 'Bid must exceed the current bid by at least $1.',
    listingCreated: 'Listing published to the NFT market.',
    bidPlaced: 'Bid placed successfully!',
    fixedOrderCreated: 'Order recorded as pending payment provider.',
    listingCancelled: 'Listing cancelled.',

    customizeTitle: 'Profile Appearance',
    avatarFrameLabel: 'Avatar Frame',
    bannerThemeLabel: 'Profile Banner',
    statusTextLabel: 'Custom Status',
    statusPlaceholder: 'Building with Rust & Three.js...',
    achievementsTitle: 'Achievements',
    showcaseBestAnswers: 'Best Answers',
    showcaseGames: 'Published Games',
    showcaseNfts: 'NFT Showcase',

    escrowTitle: 'Protected Deal Progress',
    escrowBadge: 'Escrow Protected',
    escrowStatus: {
      requested: 'Requested',
      accepted: 'Accepted',
      in_progress: 'In Progress',
      in_review: 'In Review',
      completed: 'Completed',
      disputed: 'Disputed',
      cancelled: 'Cancelled',
    },
    actionAccept: 'Accept Deal',
    actionStartWork: 'Start Work',
    actionSendReview: 'Send for Review',
    actionApproveComplete: 'Approve & Complete',
    actionOpenDispute: 'Open Dispute',
    actionCancel: 'Cancel',
    actionAdminResolveComplete: 'Resolve: Complete',
    actionAdminRefundCancel: 'Resolve: Refund / Cancel',
    actionAdminResume: 'Resume Work',
    disputePrompt: 'Describe the issue for the Services Moderator:',
    leaveReviewTitle: 'Leave Verified Review',
    submitReviewBtn: 'Submit Review',
    trustScoreLabel: 'Trust Score',
    verifiedDealsLabel: (n) => `${n} reviews`,
    reviewsHeading: 'Client Reviews',
    noReviewsYet: 'No client reviews yet.',
  },
  ru: {
    leaderboardTitle: 'Сезонная таблица лидеров',
    tournamentBadge: 'Активный турнир',
    tournamentHint: 'Топ-3 игрока в каждой мини-игре получают бонусный опыт и медали профиля в конце сезона.',
    seasonLabel: 'Сезон',
    noScoresYet: 'Сыграйте в мини-игру выше, чтобы занять #1 в рейтинге.',
    rankReward: (xp) => `+${xp} XP`,
    scoreUnitPoints: 'очк.',
    scoreUnitHits: 'попад.',
    scoreUnitMoves: 'ход.',

    challengesTitle: 'Ежедневные челленджи и дуэли',
    challengesSubtitle: 'Решайте шахматные задачи, задачки по коду и безопасности, копите серию и зовите друзей на дуэль.',
    streakLabel: (n) => `Серия: ${n} дн.`,
    challengeSolved: 'Верно! Опыт начислен.',
    challengeWrong: 'Не совсем — попробуйте другой вариант.',
    challengeCopyDuel: 'Скопировать дуэль',
    challengeDuelCopied: 'Ссылка на дуэль скопирована!',
    challengeKinds: { chess: 'Шахматы', code: 'Код', security: 'Безопасность' },

    replyToComment: 'Ответить',
    replyingTo: 'Ответ для',
    imageAttachmentLabel: 'Ссылка на картинку (https://, необязательно)',
    imageAttachmentPlaceholder: 'https://example.com/screenshot.png',
    invalidImageUrl: 'Ссылка на картинку должна начинаться с https://',
    tabTrending: 'Горячее за неделю',
    trendingTitle: 'Горячее за неделю',
    trendingSubtitle: 'Лучшие темы, шутки и игры разработчиков по активности сообщества.',
    trendingTopics: 'Топ тем',
    trendingJokes: 'Лучшие шутки',
    trendingGames: 'Популярные игры',
    subscribeSection: 'Подписаться',
    subscribedSection: 'Вы подписаны',
    followingAuthorsOnly: 'Только подписки',
    noFollowingTopics: 'Подпишитесь на авторов или разделы, чтобы собрать свою ленту.',

    marketTab: 'Рынок и аукционы',
    marketTitle: 'Рынок NFT и аукционы',
    marketSubtitle: 'Выставляйте свои NFT из коллекции на перепродажу по фиксированной цене или устраивайте аукционы.',
    listNftBtn: 'Выставить NFT',
    listNftTitle: 'Создать лот на рынке',
    saleTypeFixed: 'Фикс. цена',
    saleTypeAuction: 'Аукцион',
    startPriceLabel: 'Цена / стартовая ставка (USD)',
    durationHoursLabel: 'Длительность аукциона (часы)',
    publishListingBtn: 'Опубликовать лот',
    cancelListingBtn: 'Отменить',
    buyNowBtn: 'Купить',
    placeBidBtn: 'Сделать ставку',
    currentBidLabel: 'Текущая ставка',
    bidsCountLabel: (n) => `${n} став.`,
    auctionEndedLabel: 'Завершён',
    noMarketListings: 'Активных лотов пока нет. Выставьте свой первый NFT!',
    selectOwnedNftLabel: 'Выберите NFT из коллекции',
    filterAllListings: 'Все лоты',
    bidTooLow: 'Ставка должна быть выше текущей минимум на $1.',
    listingCreated: 'Лот опубликован на рынке NFT.',
    bidPlaced: 'Ставка принята!',
    fixedOrderCreated: 'Заказ сохранён (ожидает платёжный шлюз).',
    listingCancelled: 'Лот снят с продажи.',

    customizeTitle: 'Оформление профиля',
    avatarFrameLabel: 'Рамка аватара',
    bannerThemeLabel: 'Баннер профиля',
    statusTextLabel: 'Статус',
    statusPlaceholder: 'Пишу на Rust и Three.js...',
    achievementsTitle: 'Достижения',
    showcaseBestAnswers: 'Лучшие ответы',
    showcaseGames: 'Игры',
    showcaseNfts: 'Витрина NFT',

    escrowTitle: 'Защищённая сделка (Гарант)',
    escrowBadge: 'Гарант сделки',
    escrowStatus: {
      requested: 'Заявка',
      accepted: 'Принято',
      in_progress: 'В работе',
      in_review: 'На проверке',
      completed: 'Готово',
      disputed: 'Спор',
      cancelled: 'Отменено',
    },
    actionAccept: 'Принять',
    actionStartWork: 'Взять в работу',
    actionSendReview: 'На проверку',
    actionApproveComplete: 'Принять и завершить',
    actionOpenDispute: 'Открыть спор',
    actionCancel: 'Отменить',
    actionAdminResolveComplete: 'Решить: готово',
    actionAdminRefundCancel: 'Решить: возврат',
    actionAdminResume: 'Вернуть в работу',
    disputePrompt: 'Опишите причину спора для модератора услуг:',
    leaveReviewTitle: 'Оставить отзыв',
    submitReviewBtn: 'Отправить отзыв',
    trustScoreLabel: 'Рейтинг доверия',
    verifiedDealsLabel: (n) => `${n} отз.`,
    reviewsHeading: 'Отзывы клиентов',
    noReviewsYet: 'Пока нет отзывов.',
  },
  ka: {
    leaderboardTitle: 'სეზონური ლიდერბორდი',
    tournamentBadge: 'აქტიური ტურნირი',
    tournamentHint: 'თითოეული თამაშის ტოპ-3 მოთამაშე იღებს XP-ს და მედალს.',
    seasonLabel: 'სეზონი',
    noScoresYet: 'ითამაშეთ მინი-თამაში პირველი ადგილისთვის.',
    rankReward: (xp) => `+${xp} XP`,
    scoreUnitPoints: 'ქულა',
    scoreUnitHits: 'მოხვ.',
    scoreUnitMoves: 'სვლა',

    challengesTitle: 'ყოველდღიური გამოწვევები',
    challengesSubtitle: 'ამოხსენით ჭადრაკის, კოდისა და უსაფრთხოების ამოცანები.',
    streakLabel: (n) => `სერია: ${n} დღე`,
    challengeSolved: 'სწორია! XP დაემატა.',
    challengeWrong: 'სცადეთ სხვა პასუხი.',
    challengeCopyDuel: 'დუელის ბმული',
    challengeDuelCopied: 'ბმული დაკოპირდა!',
    challengeKinds: { chess: 'ჭადრაკი', code: 'კოდი', security: 'უსაფრთხოება' },

    replyToComment: 'პასუხი',
    replyingTo: 'პასუხი მომხმარებელს',
    imageAttachmentLabel: 'სურათის ბმული (https://)',
    imageAttachmentPlaceholder: 'https://example.com/screenshot.png',
    invalidImageUrl: 'ბმული უნდა იწყებოდეს https://-ით',
    tabTrending: 'კვირის ტრენდები',
    trendingTitle: 'კვირის ცხელი თემები',
    trendingSubtitle: 'საუკეთესო თემები, ხუმრობები და თამაშები.',
    trendingTopics: 'პოპულარული თემები',
    trendingJokes: 'საუკეთესო ხუმრობები',
    trendingGames: 'პოპულარული თამაშები',
    subscribeSection: 'გამოწერა',
    subscribedSection: 'გამოწერილია',
    followingAuthorsOnly: 'მხოლოდ გამოწერები',
    noFollowingTopics: 'გამოიწერეთ ავტორები ან განყოფილებები.',

    marketTab: 'ბაზარი და აუქციონი',
    marketTitle: 'NFT ბაზარი და აუქციონები',
    marketSubtitle: 'გაყიდეთ ან გამოიტანეთ აუქციონზე თქვენი NFT-ები.',
    listNftBtn: 'NFT-ის დადება',
    listNftTitle: 'განცხადების შექმნა',
    saleTypeFixed: 'ფიქს. ფასი',
    saleTypeAuction: 'აუქციონი',
    startPriceLabel: 'ფასი / საწყისი ფსონი (USD)',
    durationHoursLabel: 'ხანგრძლივობა (საათი)',
    publishListingBtn: 'გამოქვეყნება',
    cancelListingBtn: 'გაუქმება',
    buyNowBtn: 'ყიდვა',
    placeBidBtn: 'ფსონი',
    currentBidLabel: 'მიმდინარე ფსონი',
    bidsCountLabel: (n) => `${n} ფსონი`,
    auctionEndedLabel: 'დასრულდა',
    noMarketListings: 'აქტიური განცხადებები ჯერ არ არის.',
    selectOwnedNftLabel: 'აირჩიეთ NFT',
    filterAllListings: 'ყველა',
    bidTooLow: 'ფსონი უნდა აღემატებოდეს მიმდინარეს მინ. $1-ით.',
    listingCreated: 'განცხადება დაემატა.',
    bidPlaced: 'ფსონი მიღებულია!',
    fixedOrderCreated: 'შეკვეთა შენახულია.',
    listingCancelled: 'განცხადება გაუქმდა.',

    customizeTitle: 'პროფილის დიზაინი',
    avatarFrameLabel: 'ავატარის ჩარჩო',
    bannerThemeLabel: 'ბანერი',
    statusTextLabel: 'სტატუსი',
    statusPlaceholder: 'Rust & Three.js...',
    achievementsTitle: 'მიღწევები',
    showcaseBestAnswers: 'საუკეთესო პასუხები',
    showcaseGames: 'თამაშები',
    showcaseNfts: 'NFT ვიტრინა',

    escrowTitle: 'დაცული გარიგება',
    escrowBadge: 'გარანტი',
    escrowStatus: {
      requested: 'მოთხოვნა',
      accepted: 'მიღებულია',
      in_progress: 'მუშაობაში',
      in_review: 'შემოწმებაზე',
      completed: 'დასრულებულია',
      disputed: 'დავა',
      cancelled: 'გაუქმებულია',
    },
    actionAccept: 'მიღება',
    actionStartWork: 'დაწყება',
    actionSendReview: 'შემოწმებაზე',
    actionApproveComplete: 'დადასტურება',
    actionOpenDispute: 'დავის გახსნა',
    actionCancel: 'გაუქმება',
    actionAdminResolveComplete: 'დასრულება',
    actionAdminRefundCancel: 'დაბრუნება',
    actionAdminResume: 'გაგრძელება',
    disputePrompt: 'აღწერეთ პრობლემა მოდერატორისთვის:',
    leaveReviewTitle: 'შეფასების დატოვება',
    submitReviewBtn: 'გაგზავნა',
    trustScoreLabel: 'ნდობის რეიტინგი',
    verifiedDealsLabel: (n) => `${n} შეფასება`,
    reviewsHeading: 'კლიენტების შეფასებები',
    noReviewsYet: 'შეფასებები ჯერ არ არის.',
  },
};
