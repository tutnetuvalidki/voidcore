import type { JokeCategory, JokeRecord } from '../types';

export const JOKE_CATEGORIES: readonly JokeCategory[] = [
  'Programming',
  'Chess',
  'Minecraft',
  'Dev Life',
];

export interface StarterJoke extends JokeRecord {
  textRu: string;
  textKa: string;
}

export const STARTER_JOKES: readonly StarterJoke[] = [
  {
    id: 'seed_joke_1',
    category: 'Programming',
    text: 'There are only two hard things in computer science: cache invalidation, naming things, and off-by-one errors.',
    textRu: 'В программировании есть только две сложные вещи: инвалидация кэша, правильные имена и ошибки на единицу.',
    textKa: 'პროგრამირებაში მხოლოდ ორი რთული რამაა: ქეშის განახლება, სახელების დარქმევა და ერთით ცდომილება.',
    authorId: 'seed_voidcore',
    authorName: 'VOIDCORE',
    likesCount: 24,
    createdAt: '2026-12-20T10:00:00.000Z',
  },
  {
    id: 'seed_joke_2',
    category: 'Programming',
    text: 'A QA engineer walks into a bar. Orders a beer. Orders 0 beers. Orders 999999999 beers. Orders a lizard. Orders -1 beers. The first real customer walks in and asks where the bathroom is. The bar bursts into flames.',
    textRu: 'QA-инженер заходит в бар. Заказывает пиво. Заказывает 0 пива. Заказывает 9999999 пива. Заказывает -1 пиво. Потом заходит первый реальный клиент и спрашивает, где туалет. Бар сгорает.',
    textKa: 'QA ინჟინერი შედის ბარში. უკვეთავს 1, 0, 999999 და -1 ლუდს. შემდეგ შემოდის პირველი რეალური სტუმარი და ტუალეტს კითხულობს — ბარი იწვის.',
    authorId: 'seed_voidcore',
    authorName: 'VOIDCORE',
    likesCount: 31,
    createdAt: '2026-12-20T11:00:00.000Z',
  },
  {
    id: 'seed_joke_3',
    category: 'Chess',
    text: 'My chess strategy is simple: play a brilliant sacrifice, realize it hangs a queen, and immediately pretend it was a positional gambit.',
    textRu: 'Моя стратегия в шахматах проста: делаю гениальную жертву, замечаю что зевнул ферзя, и с умным видом говорю, что это позиционный гамбит.',
    textKa: 'ჩემი ჭადრაკის სტრატეგია მარტივია: ვაკეთებ მსხვერპლშეწირვას, ვხვდები რომ ლაზიერი დავტოვე და ვამბობ, რომ პოზიციური გამბიტია.',
    authorId: 'seed_voidcore',
    authorName: 'VOIDCORE',
    likesCount: 19,
    createdAt: '2026-12-21T09:00:00.000Z',
  },
  {
    id: 'seed_joke_4',
    category: 'Chess',
    text: 'Why do chess grandmasters hate elevators? They always prefer taking the stairs one file at a time — except knights.',
    textRu: 'Настоящий шахматист никогда не боится понедельника: это просто дебют, главное не получить детский мат до обеда.',
    textKa: 'ნამდვილი მოჭადრაკე ორშაბათის არ უშინდება — მთავარია სადილამდე შამათი არ მიიღოს.',
    authorId: 'seed_voidcore',
    authorName: 'VOIDCORE',
    likesCount: 14,
    createdAt: '2026-12-21T12:00:00.000Z',
  },
  {
    id: 'seed_joke_5',
    category: 'Minecraft',
    text: 'First rule of Minecraft and production servers: never dig straight down, and never push straight to main on Friday night.',
    textRu: 'Главное правило Майнкрафта и продакшена: никогда не копай прямо вниз и никогда не деплой в пятницу вечером.',
    textKa: 'მაინკრაფტისა და პროდაქშენის მთავარი წესი: არასდროს გათხარო პირდაპირ ქვემოთ და არასდროს გაუშვა დეპლოი პარასკევს საღამოს.',
    authorId: 'seed_voidcore',
    authorName: 'VOIDCORE',
    likesCount: 28,
    createdAt: '2026-12-21T15:00:00.000Z',
  },
  {
    id: 'seed_joke_6',
    category: 'Minecraft',
    text: 'Spent 6 hours automating a redstone sorting system just to avoid walking 4 blocks to a chest. Peak engineering mindset.',
    textRu: 'Потратил 6 часов на постройку редстоун-сортировки, чтобы не идти 4 блока до сундука. Настоящее инженерное мышление.',
    textKa: '6 საათი დავხარჯე რედსტოუნის სისტემაზე, რომ სკივრამდე 4 ბლოკი არ გამევლო — ნამდვილი ინჟინერია.',
    authorId: 'seed_voidcore',
    authorName: 'VOIDCORE',
    likesCount: 22,
    createdAt: '2026-12-22T07:00:00.000Z',
  },
  {
    id: 'seed_joke_7',
    category: 'Dev Life',
    text: '"It works on my machine." — "Great, then we will ship your machine to production."',
    textRu: '«У меня локально всё работает!» — «Отлично, значит упакуем твой ноутбук и отправим клиенту».',
    textKa: '„ჩემს კომპიუტერზე მუშაობს!“ — „მაშინ შენი ლეპტოპი გავუგზავნოთ კლიენტს“.',
    authorId: 'seed_voidcore',
    authorName: 'VOIDCORE',
    likesCount: 27,
    createdAt: '2026-12-22T08:00:00.000Z',
  },
];
