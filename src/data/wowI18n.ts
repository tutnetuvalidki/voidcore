import type { Language } from '../types';

export interface WowCopy {
  // 3D Universe
  universeTab: string;
  universeTitle: string;
  universeSubtitle: string;
  universeHint: string;
  universeOpen: string;
  universeLegendDev: string;
  universeLegendTeam: string;
  universeLegendSw: string;
  // NFT Arena
  arenaTab: string;
  arenaTitle: string;
  arenaSubtitle: string;
  arenaStart: string;
  arenaRematch: string;
  arenaMoveStrike: string;
  arenaMovePulse: string;
  arenaMoveGuard: string;
  arenaVictory: string;
  arenaDefeat: string;
  arenaSelectFighter: string;
  // Web Audio Synth
  synthLabel: string;
  synthPlay: string;
  synthPause: string;
  synthModeAmbient: string;
  synthModeLofi: string;
  synthModeCyber: string;
  // Dev Terminal
  terminalBtn: string;
  terminalHint: string;
  // Activity Pulse
  pulseTitle: string;
  pulseSubtitle: string;
  pulseEmpty: string;
  // Badge Exporter & Secrets
  badgeTitle: string;
  badgeSubtitle: string;
  badgeDownloadSvg: string;
  badgeDownloadPng: string;
  secretsTitle: string;
  secretsUnlocked: string;
  secretFoundToast: string;
}

export const WOW_COPY: Record<Language, WowCopy> = {
  en: {
    universeTab: '3D Universe',
    universeTitle: 'VOIDCORE 3D Universe',
    universeSubtitle: 'Rotate the live constellation of developers, studios, and software linked by real collaborations.',
    universeHint: 'Drag to orbit · Scroll to zoom · Click any glowing node',
    universeOpen: 'Open Node',
    universeLegendDev: 'Developer',
    universeLegendTeam: 'Team / Studio',
    universeLegendSw: 'Software',
    arenaTab: '3D Arena',
    arenaTitle: 'NFT Arena Duels',
    arenaSubtitle: 'Pit two 3D artifacts in a tactical turn-based duel with rarity stats, critical strikes, and XP rewards.',
    arenaStart: 'Enter Arena',
    arenaRematch: 'New Duel',
    arenaMoveStrike: 'Strike',
    arenaMovePulse: 'Pulse',
    arenaMoveGuard: 'Guard',
    arenaVictory: 'Victory! +60 XP',
    arenaDefeat: 'Defeated — Try again',
    arenaSelectFighter: 'Choose your fighter',
    synthLabel: 'Synth',
    synthPlay: 'Play',
    synthPause: 'Pause',
    synthModeAmbient: 'Ambient',
    synthModeLofi: 'Lofi',
    synthModeCyber: 'Cyber',
    terminalBtn: 'CLI',
    terminalHint: 'Press Ctrl+~ anytime · Type "help" to start',
    pulseTitle: 'Live Platform Pulse',
    pulseSubtitle: 'Fresh crafts, bounties, hackathon entries, high scores, snippets, and discussions in real time.',
    pulseEmpty: 'No recent activity yet.',
    badgeTitle: 'Creator Badge Card Exporter',
    badgeSubtitle: 'Generate a shareable VOIDCORE creator card with live stats and QR pass for Discord, Telegram, or GitHub.',
    badgeDownloadSvg: 'Download SVG',
    badgeDownloadPng: 'Download PNG',
    secretsTitle: 'Hidden Artifacts & Easter Eggs',
    secretsUnlocked: 'Unlocked',
    secretFoundToast: 'Secret artifact unlocked',
  },
  ru: {
    universeTab: '3D-Вселенная',
    universeTitle: '3D-Вселенная VOIDCORE',
    universeSubtitle: 'Вращайте живую галактику разработчиков, команд и программ, связанных реальными проектами.',
    universeHint: 'Тяните для вращения · Колёсико для зума · Кликните по звезде',
    universeOpen: 'Открыть',
    universeLegendDev: 'Разработчик',
    universeLegendTeam: 'Команда',
    universeLegendSw: 'Программа',
    arenaTab: '3D-Арена',
    arenaTitle: 'NFT-дуэли на арене',
    arenaSubtitle: 'Пошаговые 3D-бои артефактов со статами по редкости, критами, защитой и наградой в XP.',
    arenaStart: 'На арену',
    arenaRematch: 'Новый бой',
    arenaMoveStrike: 'Удар',
    arenaMovePulse: 'Импульс',
    arenaMoveGuard: 'Щит',
    arenaVictory: 'Победа! +60 XP',
    arenaDefeat: 'Поражение — попробуйте ещё',
    arenaSelectFighter: 'Выберите бойца',
    synthLabel: 'Синт',
    synthPlay: 'Играть',
    synthPause: 'Пауза',
    synthModeAmbient: 'Эмбиент',
    synthModeLofi: 'Lofi',
    synthModeCyber: 'Кибер',
    terminalBtn: 'CLI',
    terminalHint: 'Открыть в любой момент: Ctrl+~ · Введите «help»',
    pulseTitle: 'Живой пульс платформы',
    pulseSubtitle: 'Свежие крафты NFT, баунти, заявки на хакатоны, рекорды, сниппеты и обсуждения.',
    pulseEmpty: 'Событий пока нет.',
    badgeTitle: 'Конструктор визиток (SVG / PNG)',
    badgeSubtitle: 'Скачайте красивую карточку разработчика со статистикой и QR-кодом для Discord, Telegram и GitHub.',
    badgeDownloadSvg: 'Скачать SVG',
    badgeDownloadPng: 'Скачать PNG',
    secretsTitle: 'Тайные артефакты и пасхалки',
    secretsUnlocked: 'Найдено',
    secretFoundToast: 'Открыт тайный артефакт',
  },
  ka: {
    universeTab: '3D სამყარო',
    universeTitle: 'VOIDCORE 3D სამყარო',
    universeSubtitle: 'დაატრიალეთ დეველოპერების, გუნდების და პროგრამების ცოცხალი გალაქტიკა.',
    universeHint: 'გადაათრიეთ · დააზუმეთ · დააკლიკეთ კვანძზე',
    universeOpen: 'გახსნა',
    universeLegendDev: 'დეველოპერი',
    universeLegendTeam: 'გუნდი',
    universeLegendSw: 'პროგრამა',
    arenaTab: '3D არენა',
    arenaTitle: 'NFT არენის დუელები',
    arenaSubtitle: 'ტაქტიკური 3D ბრძოლა იშვიათობის სტატებით და XP ჯილდოთი.',
    arenaStart: 'არენაზე',
    arenaRematch: 'ახალი დუელი',
    arenaMoveStrike: 'დარტყმა',
    arenaMovePulse: 'იმპულსი',
    arenaMoveGuard: 'ფარი',
    arenaVictory: 'გამარჯვება! +60 XP',
    arenaDefeat: 'მარცხი',
    arenaSelectFighter: 'აირჩიეთ მებრძოლი',
    synthLabel: 'სინტი',
    synthPlay: 'ჩართვა',
    synthPause: 'პაუზა',
    synthModeAmbient: 'ემბიენტი',
    synthModeLofi: 'Lofi',
    synthModeCyber: 'კიბერ',
    terminalBtn: 'CLI',
    terminalHint: 'Ctrl+~ · ჩაწერეთ "help"',
    pulseTitle: 'პლატფორმის პულსი',
    pulseSubtitle: 'უახლესი კრაფტი, ბაუნთი, ჰაკათონები, რეკორდები და სნიპეტები.',
    pulseEmpty: 'აქტივობა ჯერ არ არის.',
    badgeTitle: 'ბეიჯის ექსპორტი (SVG / PNG)',
    badgeSubtitle: 'გადმოწერეთ VOIDCORE ბარათი სტატისტიკით და QR კოდით.',
    badgeDownloadSvg: 'SVG გადმოწერა',
    badgeDownloadPng: 'PNG გადმოწერა',
    secretsTitle: 'საიდუმლო არტეფაქტები',
    secretsUnlocked: 'ნაპოვნია',
    secretFoundToast: 'საიდუმლო არტეფაქტი გაიხსნა',
  },
};
