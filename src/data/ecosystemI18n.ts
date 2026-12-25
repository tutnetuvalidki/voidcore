import type { Language } from '../types';

export interface EcosystemCopy {
  // NFT Forge & Daily Capsule
  forgeTab: string;
  capsuleTitle: string;
  capsuleSubtitle: string;
  capsuleOpen: string;
  capsuleNextIn: string;
  capsuleWon: string;
  forgeTitle: string;
  forgeSubtitle: string;
  forgeSelectHint: string;
  forgeBtn: string;
  forgeSuccess: string;
  forgeHistory: string;
  forgeEmptyHistory: string;
  forgeMaxRarity: string;
  forgeMismatch: string;
  // Hackathons
  hackathonsTab: string;
  hackathonsTitle: string;
  hackathonsSubtitle: string;
  hackathonCreate: string;
  hackathonSubmitEntry: string;
  hackathonSubmissions: string;
  hackathonEndsIn: string;
  hackathonVote: string;
  hackathonVoted: string;
  hackathonPrize: string;
  hackathonEmpty: string;
  // Team Trophy Hall
  teamOpenHall: string;
  teamBack: string;
  teamTrophyTitle: string;
  teamRoster: string;
  teamProjects: string;
  teamAwards: string;
  teamNoProjects: string;
  // Bounties
  servicesTab: string;
  bountiesTab: string;
  bountiesTitle: string;
  bountiesSubtitle: string;
  bountyCreate: string;
  bountyApply: string;
  bountyApplications: string;
  bountyAssign: string;
  bountyComplete: string;
  bountyReward: string;
  bountyOpen: string;
  bountyInProgress: string;
  bountyCompleted: string;
  bountyEmpty: string;
  // Software Changelog & Release Subscriptions
  changelogTitle: string;
  changelogSubscribe: string;
  changelogSubscribed: string;
  changelogAdd: string;
  changelogVersion: string;
  changelogReleaseTitle: string;
  changelogNotes: string;
  changelogEmpty: string;
  updatesFeedTitle: string;
  updatesFeedEmpty: string;
  // Code Snippets & Sandbox
  articlesTab: string;
  snippetsTab: string;
  snippetsTitle: string;
  snippetsSubtitle: string;
  snippetCreate: string;
  snippetCopy: string;
  snippetCopied: string;
  snippetPreview: string;
  snippetHidePreview: string;
  snippetSearchPlaceholder: string;
  snippetEmpty: string;
  // Achievements & Analytics
  analyticsTitle: string;
  achievementsTitle: string;
  exportJson: string;
  exportDone: string;
  activityChartTitle: string;
  unlockedLabel: string;
}

export const ECOSYSTEM_COPY: Record<Language, EcosystemCopy> = {
  en: {
    forgeTab: 'Forge & Capsule',
    capsuleTitle: 'Daily Free NFT Capsule',
    capsuleSubtitle: 'Open one free collectible capsule every 24 hours with a chance at Rare, Epic, Legendary, or Mythic drops.',
    capsuleOpen: 'Open Daily Capsule',
    capsuleNextIn: 'Next capsule in',
    capsuleWon: 'Dropped from capsule',
    forgeTitle: 'NFT Forge (3 → 1 Upgrade)',
    forgeSubtitle: 'Combine 3 owned NFTs of the same rarity to forge 1 higher-tier 3D collectible.',
    forgeSelectHint: 'Select 3 NFTs of identical rarity (Common → Rare → Epic → Legendary → Mythic).',
    forgeBtn: 'Forge Higher Rarity',
    forgeSuccess: 'Forged successfully',
    forgeHistory: 'Craft History',
    forgeEmptyHistory: 'No crafted items yet.',
    forgeMaxRarity: 'Mythic NFTs are already at maximum rarity.',
    forgeMismatch: 'All 3 selected NFTs must have the same rarity.',
    hackathonsTab: 'Hackathons',
    hackathonsTitle: 'Developer Challenges & Hackathons',
    hackathonsSubtitle: 'Join timed community sprints, submit projects with your studio tag, vote, and earn trophy crests.',
    hackathonCreate: 'New Hackathon',
    hackathonSubmitEntry: 'Submit Project',
    hackathonSubmissions: 'Submissions',
    hackathonEndsIn: 'Ends in',
    hackathonVote: 'Vote',
    hackathonVoted: 'Voted',
    hackathonPrize: 'Prize Badge',
    hackathonEmpty: 'No hackathons active right now.',
    teamOpenHall: 'Open Trophy Hall',
    teamBack: 'Back to Teams',
    teamTrophyTitle: 'Studio 3D Trophy Hall',
    teamRoster: 'Members',
    teamProjects: 'Team Software',
    teamAwards: 'Hackathon Entries & Awards',
    teamNoProjects: 'No software published by members yet.',
    servicesTab: 'Services',
    bountiesTab: 'Bounties & Tasks',
    bountiesTitle: 'Open Bounties & Tasks',
    bountiesSubtitle: 'Post funded bug-bounties or feature requests with USD & XP rewards, review pitches, and assign builders.',
    bountyCreate: 'Post Bounty',
    bountyApply: 'Apply',
    bountyApplications: 'Proposals',
    bountyAssign: 'Assign',
    bountyComplete: 'Mark Completed',
    bountyReward: 'Reward',
    bountyOpen: 'Open',
    bountyInProgress: 'In Progress',
    bountyCompleted: 'Completed',
    bountyEmpty: 'No bounties match this filter.',
    changelogTitle: 'Release History & Changelog',
    changelogSubscribe: 'Subscribe to Releases',
    changelogSubscribed: 'Subscribed',
    changelogAdd: 'Publish Release Note',
    changelogVersion: 'Version (e.g. 2.1.0)',
    changelogReleaseTitle: 'Release headline',
    changelogNotes: 'What changed in this release?',
    changelogEmpty: 'No structured release notes published yet.',
    updatesFeedTitle: 'Subscribed Software Updates',
    updatesFeedEmpty: 'Subscribe to any program in the marketplace to track its new releases here.',
    articlesTab: 'Articles',
    snippetsTab: 'Code Snippets',
    snippetsTitle: 'Code Snippets & Live Sandbox',
    snippetsSubtitle: 'Share reusable code fragments with 1-click copy, likes, and instant browser preview for HTML, CSS & JS.',
    snippetCreate: 'Publish Snippet',
    snippetCopy: 'Copy',
    snippetCopied: 'Copied',
    snippetPreview: 'Live Preview',
    snippetHidePreview: 'Hide Preview',
    snippetSearchPlaceholder: 'Search snippets or tags...',
    snippetEmpty: 'No snippets match your search.',
    analyticsTitle: 'Activity Analytics & Export',
    achievementsTitle: 'Achievements',
    exportJson: 'Export My Data (JSON)',
    exportDone: 'Export downloaded.',
    activityChartTitle: 'Platform Contribution Breakdown',
    unlockedLabel: 'Unlocked',
  },
  ru: {
    forgeTab: 'Крафт и капсула',
    capsuleTitle: 'Ежедневная бесплатная капсула NFT',
    capsuleSubtitle: 'Открывайте одну бесплатную капсулу каждые 24 часа с шансом выбить Rare, Epic, Legendary или Mythic.',
    capsuleOpen: 'Открыть капсулу',
    capsuleNextIn: 'Следующая капсула через',
    capsuleWon: 'Выпало из капсулы',
    forgeTitle: 'Крафт NFT (3 → 1 улучшение)',
    forgeSubtitle: 'Объедините 3 своих NFT одинаковой редкости, чтобы создать 1 более редкую 3D-модель.',
    forgeSelectHint: 'Выберите 3 NFT одной редкости (Common → Rare → Epic → Legendary → Mythic).',
    forgeBtn: 'Скрафтить редкий NFT',
    forgeSuccess: 'Крафт завершён',
    forgeHistory: 'История крафта',
    forgeEmptyHistory: 'Вы ещё ничего не крафтили.',
    forgeMaxRarity: 'Mythic NFT уже максимальной редкости.',
    forgeMismatch: 'Все 3 выбранных NFT должны быть одной редкости.',
    hackathonsTab: 'Хакатоны',
    hackathonsTitle: 'Челленджи и хакатоны',
    hackathonsSubtitle: 'Участвуйте в спринтах с таймером, подавайте проекты от себя или студии и голосуйте за лучшие работы.',
    hackathonCreate: 'Создать хакатон',
    hackathonSubmitEntry: 'Подать проект',
    hackathonSubmissions: 'Работы',
    hackathonEndsIn: 'Осталось',
    hackathonVote: 'Голосовать',
    hackathonVoted: 'Голос учтён',
    hackathonPrize: 'Призовой бейдж',
    hackathonEmpty: 'Активных хакатонов пока нет.',
    teamOpenHall: 'Зал трофеев',
    teamBack: 'К списку команд',
    teamTrophyTitle: '3D-зал трофеев студии',
    teamRoster: 'Участники',
    teamProjects: 'Проекты команды',
    teamAwards: 'Участие и награды',
    teamNoProjects: 'Участники команды ещё не опубликовали ПО.',
    servicesTab: 'Услуги',
    bountiesTab: 'Баунти и задачи',
    bountiesTitle: 'Биржа задач и баунти',
    bountiesSubtitle: 'Публикуйте задачи и баг-баунти с наградой в USD и XP, принимайте отклики и назначайте исполнителей.',
    bountyCreate: 'Создать баунти',
    bountyApply: 'Откликнуться',
    bountyApplications: 'Отклики',
    bountyAssign: 'Назначить',
    bountyComplete: 'Завершить',
    bountyReward: 'Награда',
    bountyOpen: 'Открыто',
    bountyInProgress: 'В работе',
    bountyCompleted: 'Готово',
    bountyEmpty: 'Задач по этому фильтру пока нет.',
    changelogTitle: 'История версий и Changelog',
    changelogSubscribe: 'Следить за релизами',
    changelogSubscribed: 'Вы подписаны',
    changelogAdd: 'Добавить релиз',
    changelogVersion: 'Версия (напр. 2.1.0)',
    changelogReleaseTitle: 'Заголовок обновления',
    changelogNotes: 'Что изменилось в этой версии?',
    changelogEmpty: 'Записей обновлений пока нет.',
    updatesFeedTitle: 'Обновления подписок',
    updatesFeedEmpty: 'Подпишитесь на любую программу в каталоге, чтобы видеть её релизы здесь.',
    articlesTab: 'Статьи',
    snippetsTab: 'Сниппеты',
    snippetsTitle: 'Библиотека код-сниппетов и песочница',
    snippetsSubtitle: 'Готовые фрагменты кода с копированием в один клик, лайками и живым превью HTML, CSS и JS.',
    snippetCreate: 'Добавить сниппет',
    snippetCopy: 'Копировать',
    snippetCopied: 'Скопировано',
    snippetPreview: 'Живое превью',
    snippetHidePreview: 'Скрыть превью',
    snippetSearchPlaceholder: 'Поиск сниппетов или тегов...',
    snippetEmpty: 'Сниппеты не найдены.',
    analyticsTitle: 'Аналитика активности и экспорт',
    achievementsTitle: 'Достижения',
    exportJson: 'Экспорт данных (JSON)',
    exportDone: 'Файл экспорта скачан.',
    activityChartTitle: 'Вклад на платформе',
    unlockedLabel: 'Открыто',
  },
  ka: {
    forgeTab: 'კრაფტი და კაფსულა',
    capsuleTitle: 'ყოველდღიური უფასო NFT კაფსულა',
    capsuleSubtitle: 'გახსენით ერთი უფასო კაფსულა 24 საათში ერთხელ Rare, Epic, Legendary ან Mythic შანსით.',
    capsuleOpen: 'კაფსულის გახსნა',
    capsuleNextIn: 'შემდეგი კაფსულა',
    capsuleWon: 'ამოვიდა კაფსულიდან',
    forgeTitle: 'NFT კრაფტი (3 → 1)',
    forgeSubtitle: 'გააერთიანეთ ერთი და იმავე იშვიათობის 3 NFT უფრო იშვიათი მოდელის მისაღებად.',
    forgeSelectHint: 'აირჩიეთ 3 ერთნაირი იშვიათობის NFT.',
    forgeBtn: 'გაუმჯობესება',
    forgeSuccess: 'წარმატებით შეიქმნა',
    forgeHistory: 'კრაფტის ისტორია',
    forgeEmptyHistory: 'ისტორია ცარიელია.',
    forgeMaxRarity: 'Mythic NFT უკვე მაქსიმალურია.',
    forgeMismatch: 'სამივე NFT ერთნაირი იშვიათობის უნდა იყოს.',
    hackathonsTab: 'ჰაკათონები',
    hackathonsTitle: 'ჩელენჯები და ჰაკათონები',
    hackathonsSubtitle: 'მიიღეთ მონაწილეობა სპრინტებში, წარადგინეთ პროექტები და მიეცით ხმა.',
    hackathonCreate: 'ახალი ჰაკათონი',
    hackathonSubmitEntry: 'პროექტის გაგზავნა',
    hackathonSubmissions: 'ნამუშევრები',
    hackathonEndsIn: 'დარჩა',
    hackathonVote: 'ხმა',
    hackathonVoted: 'ხმა მიცემულია',
    hackathonPrize: 'ჯილდო',
    hackathonEmpty: 'აქტიური ჰაკათონები არ არის.',
    teamOpenHall: 'ტროფეების დარბაზი',
    teamBack: 'გუნდებთან დაბრუნება',
    teamTrophyTitle: 'სტუდიის 3D ტროფეების დარბაზი',
    teamRoster: 'წევრები',
    teamProjects: 'გუნდის პროექტები',
    teamAwards: 'ჯილდოები და ნამუშევრები',
    teamNoProjects: 'პროექტები ჯერ არ არის.',
    servicesTab: 'სერვისები',
    bountiesTab: 'ბაუნთი და ამოცანები',
    bountiesTitle: 'ბაუნთი და ღია ამოცანები',
    bountiesSubtitle: 'გამოაქვეყნეთ ამოცანები USD და XP ჯილდოთი და აირჩიეთ შემსრულებელი.',
    bountyCreate: 'დამატება',
    bountyApply: 'გამოხმაურება',
    bountyApplications: 'განაცხადები',
    bountyAssign: 'მინიჭება',
    bountyComplete: 'დასრულება',
    bountyReward: 'ჯილდო',
    bountyOpen: 'ღიაა',
    bountyInProgress: 'პროცესშია',
    bountyCompleted: 'დასრულებულია',
    bountyEmpty: 'ამოცანები არ არის.',
    changelogTitle: 'ვერსიების ისტორია',
    changelogSubscribe: 'გამოწერა',
    changelogSubscribed: 'გამოწერილია',
    changelogAdd: 'რელიზის დამატება',
    changelogVersion: 'ვერსია (მაგ. 2.1.0)',
    changelogReleaseTitle: 'სათაური',
    changelogNotes: 'რა შეიცვალა?',
    changelogEmpty: 'განახლებები ჯერ არ არის.',
    updatesFeedTitle: 'გამოწერილი განახლებები',
    updatesFeedEmpty: 'გამოიწერეთ პროგრამა განახლებების სანახავად.',
    articlesTab: 'სტატიები',
    snippetsTab: 'სნიპეტები',
    snippetsTitle: 'კოდის სნიპეტები და სენდბოქსი',
    snippetsSubtitle: 'გააზიარეთ კოდის ფრაგმენტები ერთი კლიკით კოპირებით და HTML/CSS/JS პრევიუთი.',
    snippetCreate: 'დამატება',
    snippetCopy: 'კოპირება',
    snippetCopied: 'დაკოპირდა',
    snippetPreview: 'პრევიუ',
    snippetHidePreview: 'დამალვა',
    snippetSearchPlaceholder: 'ძიება...',
    snippetEmpty: 'სნიპეტები ვერ მოიძებნა.',
    analyticsTitle: 'ანალიტიკა და ექსპორტი',
    achievementsTitle: 'მიღწევები',
    exportJson: 'მონაცემების ექსპორტი (JSON)',
    exportDone: 'ფაილი ჩამოიტვირთა.',
    activityChartTitle: 'აქტივობის დიაგრამა',
    unlockedLabel: 'გახსნილია',
  },
};
