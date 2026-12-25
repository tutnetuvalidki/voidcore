import type { DiscussionSection, ForumReactionKind, Language } from '../types';
import type { ForumQuestId, MemberRankKey } from '../utils/forumLogic';

export interface ForumCopy {
  title: string;
  subtitle: string;
  tabLiveChat: string;
  newDiscussion: string;
  closeEditor: string;
  backToCommunity: string;
  allSections: string;
  sections: Record<DiscussionSection, string>;
  searchPlaceholder: string;
  searchAria: string;
  sortLabel: string;
  sortNewest: string;
  sortLiked: string;
  sortDiscussed: string;
  sortUnanswered: string;
  statusAll: string;
  statusSolved: string;
  statusPoll: string;
  statusSaved: string;
  popularTags: string;
  clearTag: string;
  emptyFiltered: string;
  pinnedBadge: string;
  lockedBadge: string;
  solvedBadge: string;
  pollBadge: string;
  bestAnswerBadge: string;
  likesLabel: string;
  repliesLabel: string;
  repliesHeading: string;
  noRepliesYet: string;
  postReplyHeading: string;
  replyPlaceholder: string;
  replyPlaceholderSignedOut: string;
  postReplyBtn: string;
  postingBtn: string;
  loginToReplyBtn: string;
  lockedNotice: string;
  quoteTopic: string;
  quote: string;
  quoting: string;
  clear: string;
  report: string;
  messageAuthor: string;
  bookmarkAdd: string;
  bookmarkSaved: string;
  pinTopic: string;
  unpinTopic: string;
  lockTopic: string;
  unlockTopic: string;
  deleteTopic: string;
  deleteReply: string;
  moveSectionLabel: string;
  markBestAnswer: string;
  unmarkBestAnswer: string;
  confirmDeleteTopic: string;
  confirmDeleteReply: string;
  topicTitleLabel: string;
  topicTitlePlaceholder: string;
  sectionLabel: string;
  tagsLabel: string;
  tagsPlaceholder: string;
  bodyPlaceholder: string;
  publishTopic: string;
  publishing: string;
  addPollToggle: string;
  removePollToggle: string;
  pollQuestionLabel: string;
  pollQuestionPlaceholder: string;
  pollOptionPlaceholder: (n: number) => string;
  addPollOption: string;
  pollVotes: (n: number) => string;
  pollSignInToVote: string;
  pollVoted: string;
  pollHeading: string;
  pollErrorQuestion: string;
  pollErrorOptions: string;
  pollErrorDuplicate: string;
  toolbarCodeBlock: string;
  toolbarInlineCode: string;
  toolbarQuote: string;
  toolbarMention: string;
  mentionPickerTitle: string;
  copyCode: string;
  copiedCode: string;
  reactions: Record<ForumReactionKind, string>;
  ranks: Record<MemberRankKey, string>;
  rankCardTitle: string;
  levelLabel: (n: number) => string;
  xpLabel: (cur: number, max: number) => string;
  maxLevelLabel: string;
  questsTitle: string;
  questClaim: string;
  questClaimed: string;
  questLabels: Record<ForumQuestId, string>;
  notifyPublished: string;
  notifyInvalidTopic: string;
  notifyReplyPosted: string;
  notifyBookmarked: string;
  notifyUnbookmarked: string;
  notifyPinned: string;
  notifyUnpinned: string;
  notifyLocked: string;
  notifyUnlocked: string;
  notifySolved: string;
  notifyUnsolved: string;
  notifyTopicDeleted: string;
  notifyReplyDeleted: string;
  notifyPollVoted: string;
  notifyQuestClaimed: (xp: number) => string;
  notifyMovedSection: string;
  notifySignInAction: string;
}

export const FORUM_COPY: Record<Language, ForumCopy> = {
  en: {
    title: 'Community Forum',
    subtitle: 'Engineering discussions, polls, code snippets, daily quests, and open-source collaboration.',
    tabLiveChat: 'Live Chat',
    newDiscussion: 'New Discussion',
    closeEditor: 'Close Editor',
    backToCommunity: 'Back to Community',
    allSections: 'All',
    sections: {
      'General Discussion': 'General Discussion',
      Programming: 'Programming',
      'Software Development': 'Software Development',
      Cybersecurity: 'Cybersecurity',
      'Open Source': 'Open Source',
      'Project Showcase': 'Project Showcase',
      'Help & Support': 'Help & Support',
      Announcements: 'Announcements',
    },
    searchPlaceholder: 'Search titles, code, authors, or #tags...',
    searchAria: 'Filter discussions',
    sortLabel: 'Sort',
    sortNewest: 'Newest',
    sortLiked: 'Most liked',
    sortDiscussed: 'Most discussed',
    sortUnanswered: 'Unanswered',
    statusAll: 'All',
    statusSolved: 'Solved',
    statusPoll: 'With Polls',
    statusSaved: 'Saved',
    popularTags: 'Popular tags',
    clearTag: 'Clear tag',
    emptyFiltered: 'No discussions match these filters yet.',
    pinnedBadge: 'Pinned',
    lockedBadge: 'Locked',
    solvedBadge: 'Solved',
    pollBadge: 'Poll',
    bestAnswerBadge: 'Best Answer',
    likesLabel: 'likes',
    repliesLabel: 'replies',
    repliesHeading: 'Replies',
    noRepliesYet: 'No replies yet. Start the technical conversation below.',
    postReplyHeading: 'Post a Reply',
    replyPlaceholder: 'Write a clear reply. Use ```code``` blocks, `inline code`, or @username mentions...',
    replyPlaceholderSignedOut: 'Sign in to reply.',
    postReplyBtn: 'Post Reply',
    postingBtn: 'Posting...',
    loginToReplyBtn: 'Login to Reply',
    lockedNotice: 'This discussion is locked by moderators. New replies are closed.',
    quoteTopic: 'Quote Topic',
    quote: 'Quote',
    quoting: 'Quoting',
    clear: 'Clear',
    report: 'Report',
    messageAuthor: 'Message',
    bookmarkAdd: 'Save',
    bookmarkSaved: 'Saved',
    pinTopic: 'Pin',
    unpinTopic: 'Unpin',
    lockTopic: 'Lock',
    unlockTopic: 'Unlock',
    deleteTopic: 'Delete topic',
    deleteReply: 'Delete',
    moveSectionLabel: 'Section',
    markBestAnswer: 'Mark Best Answer',
    unmarkBestAnswer: 'Unmark',
    confirmDeleteTopic: 'Delete this discussion permanently?',
    confirmDeleteReply: 'Delete this reply?',
    topicTitleLabel: 'Topic Title',
    topicTitlePlaceholder: 'Clear, specific question or project title',
    sectionLabel: 'Section',
    tagsLabel: 'Tags (comma-separated, up to 5)',
    tagsPlaceholder: 'rust, security, chess, minecraft',
    bodyPlaceholder: 'Describe your question or idea. Supports ```ts code blocks```, `inline code`, https:// links, and @mentions.',
    publishTopic: 'Publish Topic',
    publishing: 'Publishing...',
    addPollToggle: 'Add Poll',
    removePollToggle: 'Remove Poll',
    pollQuestionLabel: 'Poll Question',
    pollQuestionPlaceholder: 'What should the community vote on?',
    pollOptionPlaceholder: (n) => `Option ${n}`,
    addPollOption: 'Add option',
    pollVotes: (n) => `${n} ${n === 1 ? 'vote' : 'votes'}`,
    pollSignInToVote: 'Sign in to vote in this poll.',
    pollVoted: 'Vote recorded',
    pollHeading: 'Community Poll',
    pollErrorQuestion: 'Poll question must be at least 4 characters.',
    pollErrorOptions: 'Add at least 2 poll options.',
    pollErrorDuplicate: 'Poll options must be unique.',
    toolbarCodeBlock: 'Code block',
    toolbarInlineCode: 'Inline',
    toolbarQuote: 'Quote',
    toolbarMention: 'Mention',
    mentionPickerTitle: 'Insert member mention',
    copyCode: 'Copy',
    copiedCode: 'Copied',
    reactions: { like: 'Like', fire: 'Hot', idea: 'Insight', gem: 'Gem' },
    ranks: {
      newcomer: 'Newcomer',
      contributor: 'Contributor',
      engineer: 'Engineer',
      architect: 'Architect',
      legend: 'Legend',
    },
    rankCardTitle: 'Forum Rank',
    levelLabel: (n) => `Level ${n}`,
    xpLabel: (cur, max) => `${cur} / ${max} XP`,
    maxLevelLabel: 'Max rank reached',
    questsTitle: 'Daily Quests',
    questClaim: 'Claim',
    questClaimed: 'Done',
    questLabels: {
      create_topic: 'Start 1 discussion',
      post_reply: 'Post 2 replies',
      give_reaction: 'React to 2 posts',
      vote_or_bookmark: 'Vote in a poll or save a topic',
    },
    notifyPublished: 'Discussion topic published.',
    notifyInvalidTopic: 'Enter a clear title (4+ chars) and discussion body (10+ chars).',
    notifyReplyPosted: 'Reply posted.',
    notifyBookmarked: 'Topic saved to bookmarks.',
    notifyUnbookmarked: 'Removed from bookmarks.',
    notifyPinned: 'Topic pinned.',
    notifyUnpinned: 'Topic unpinned.',
    notifyLocked: 'Topic locked.',
    notifyUnlocked: 'Topic unlocked.',
    notifySolved: 'Marked as Best Answer.',
    notifyUnsolved: 'Best Answer cleared.',
    notifyTopicDeleted: 'Discussion deleted.',
    notifyReplyDeleted: 'Reply deleted.',
    notifyPollVoted: 'Your vote has been counted.',
    notifyQuestClaimed: (xp) => `Daily quest completed! +${xp} XP`,
    notifyMovedSection: 'Topic moved to new section.',
    notifySignInAction: 'Sign in to use this forum action.',
  },
  ru: {
    title: 'Форум сообщества',
    subtitle: 'Технические обсуждения, опросы, блоки кода, ежедневные задания и совместные проекты.',
    tabLiveChat: 'Общий чат',
    newDiscussion: 'Новая тема',
    closeEditor: 'Закрыть редактор',
    backToCommunity: 'Назад к форуму',
    allSections: 'Все разделы',
    sections: {
      'General Discussion': 'Общие обсуждения',
      Programming: 'Программирование',
      'Software Development': 'Разработка ПО',
      Cybersecurity: 'Кибербезопасность',
      'Open Source': 'Открытый код',
      'Project Showcase': 'Витрина проектов',
      'Help & Support': 'Помощь и вопросы',
      Announcements: 'Объявления',
    },
    searchPlaceholder: 'Поиск по названию, коду, автору или #тегу...',
    searchAria: 'Поиск по темам',
    sortLabel: 'Сортировка',
    sortNewest: 'Сначала новые',
    sortLiked: 'Популярные',
    sortDiscussed: 'Обсуждаемые',
    sortUnanswered: 'Без ответов',
    statusAll: 'Все',
    statusSolved: 'Решённые',
    statusPoll: 'С опросами',
    statusSaved: 'Сохранённые',
    popularTags: 'Популярные теги',
    clearTag: 'Сбросить тег',
    emptyFiltered: 'По выбранным фильтрам тем пока нет.',
    pinnedBadge: 'Закреплено',
    lockedBadge: 'Закрыта',
    solvedBadge: 'Решено',
    pollBadge: 'Опрос',
    bestAnswerBadge: 'Лучший ответ',
    likesLabel: 'лайков',
    repliesLabel: 'ответов',
    repliesHeading: 'Ответы',
    noRepliesYet: 'Ответов пока нет. Начните обсуждение ниже.',
    postReplyHeading: 'Написать ответ',
    replyPlaceholder: 'Напишите ответ. Поддерживаются ```блоки кода```, `инлайн-код` и @упоминания...',
    replyPlaceholderSignedOut: 'Войдите в аккаунт, чтобы ответить.',
    postReplyBtn: 'Отправить ответ',
    postingBtn: 'Отправка...',
    loginToReplyBtn: 'Войти для ответа',
    lockedNotice: 'Тема закрыта модератором. Добавление новых ответов недоступно.',
    quoteTopic: 'Цитировать тему',
    quote: 'Цитировать',
    quoting: 'Цитата',
    clear: 'Очистить',
    report: 'Жалоба',
    messageAuthor: 'Написать',
    bookmarkAdd: 'Сохранить',
    bookmarkSaved: 'Сохранено',
    pinTopic: 'Закрепить',
    unpinTopic: 'Открепить',
    lockTopic: 'Закрыть',
    unlockTopic: 'Открыть',
    deleteTopic: 'Удалить тему',
    deleteReply: 'Удалить',
    moveSectionLabel: 'Раздел',
    markBestAnswer: 'Лучший ответ',
    unmarkBestAnswer: 'Снять отметку',
    confirmDeleteTopic: 'Удалить эту тему навсегда?',
    confirmDeleteReply: 'Удалить этот ответ?',
    topicTitleLabel: 'Заголовок темы',
    topicTitlePlaceholder: 'Понятный вопрос или название проекта',
    sectionLabel: 'Раздел',
    tagsLabel: 'Теги (через запятую, до 5)',
    tagsPlaceholder: 'rust, безопасность, шахматы, minecraft',
    bodyPlaceholder: 'Опишите вопрос или идею. Можно вставлять ```код```, `короткий код`, ссылки https:// и @упоминания.',
    publishTopic: 'Опубликовать тему',
    publishing: 'Публикация...',
    addPollToggle: 'Добавить опрос',
    removePollToggle: 'Убрать опрос',
    pollQuestionLabel: 'Вопрос опроса',
    pollQuestionPlaceholder: 'За что должно проголосовать сообщество?',
    pollOptionPlaceholder: (n) => `Вариант ${n}`,
    addPollOption: 'Добавить вариант',
    pollVotes: (n) => `${n} голос(ов)`,
    pollSignInToVote: 'Войдите, чтобы проголосовать.',
    pollVoted: 'Голос учтён',
    pollHeading: 'Опрос сообщества',
    pollErrorQuestion: 'Вопрос опроса должен быть не короче 4 символов.',
    pollErrorOptions: 'Добавьте минимум 2 варианта ответа.',
    pollErrorDuplicate: 'Варианты ответа не должны повторяться.',
    toolbarCodeBlock: 'Блок кода',
    toolbarInlineCode: 'Код',
    toolbarQuote: 'Цитата',
    toolbarMention: 'Упомянуть',
    mentionPickerTitle: 'Вставить упоминание участника',
    copyCode: 'Копировать',
    copiedCode: 'Скопировано',
    reactions: { like: 'Нравится', fire: 'Топ', idea: 'Полезно', gem: 'Редко' },
    ranks: {
      newcomer: 'Новичок',
      contributor: 'Участник',
      engineer: 'Инженер',
      architect: 'Архитектор',
      legend: 'Легенда',
    },
    rankCardTitle: 'Ранг форума',
    levelLabel: (n) => `Уровень ${n}`,
    xpLabel: (cur, max) => `${cur} / ${max} XP`,
    maxLevelLabel: 'Максимальный ранг',
    questsTitle: 'Задания дня',
    questClaim: 'Забрать',
    questClaimed: 'Готово',
    questLabels: {
      create_topic: 'Создать 1 тему',
      post_reply: 'Оставить 2 ответа',
      give_reaction: 'Поставить 2 реакции',
      vote_or_bookmark: 'Проголосовать или сохранить тему',
    },
    notifyPublished: 'Тема опубликована на форуме.',
    notifyInvalidTopic: 'Введите заголовок (от 4 символов) и текст (от 10 символов).',
    notifyReplyPosted: 'Ответ опубликован.',
    notifyBookmarked: 'Тема добавлена в сохранённые.',
    notifyUnbookmarked: 'Тема удалена из сохранённых.',
    notifyPinned: 'Тема закреплена.',
    notifyUnpinned: 'Тема откреплена.',
    notifyLocked: 'Тема закрыта от новых ответов.',
    notifyUnlocked: 'Тема снова открыта.',
    notifySolved: 'Ответ отмечен как лучший.',
    notifyUnsolved: 'Отметка лучшего ответа снята.',
    notifyTopicDeleted: 'Тема удалена.',
    notifyReplyDeleted: 'Ответ удалён.',
    notifyPollVoted: 'Ваш голос засчитан.',
    notifyQuestClaimed: (xp) => `Задание выполнено! +${xp} XP`,
    notifyMovedSection: 'Тема перенесена в другой раздел.',
    notifySignInAction: 'Войдите в аккаунт для этого действия.',
  },
  ka: {
    title: 'საზოგადოების ფორუმი',
    subtitle: 'ტექნიკური დისკუსიები, გამოკითხვები, კოდის ბლოკები, ყოველდღიური დავალებები და პროექტები.',
    tabLiveChat: 'საერთო ჩატი',
    newDiscussion: 'ახალი თემა',
    closeEditor: 'რედაქტორის დახურვა',
    backToCommunity: 'ფორუმზე დაბრუნება',
    allSections: 'ყველა განყოფილება',
    sections: {
      'General Discussion': 'ზოგადი განხილვა',
      Programming: 'პროგრამირება',
      'Software Development': 'პროგრამების შექმნა',
      Cybersecurity: 'კიბერუსაფრთხოება',
      'Open Source': 'ღია კოდი',
      'Project Showcase': 'პროექტების ჩვენება',
      'Help & Support': 'დახმარება',
      Announcements: 'განცხადებები',
    },
    searchPlaceholder: 'ძიება სათაურით, კოდით, ავტორით ან #თეგით...',
    searchAria: 'თემების ფილტრი',
    sortLabel: 'სორტირება',
    sortNewest: 'ჯერ ახალი',
    sortLiked: 'პოპულარული',
    sortDiscussed: 'აქტიური',
    sortUnanswered: 'უპასუხო',
    statusAll: 'ყველა',
    statusSolved: 'გადაჭრილი',
    statusPoll: 'გამოკითხვით',
    statusSaved: 'შენახული',
    popularTags: 'პოპულარული თეგები',
    clearTag: 'თეგის გასუფთავება',
    emptyFiltered: 'არჩეული ფილტრებით თემები არ მოიძებნა.',
    pinnedBadge: 'მიმაგრებული',
    lockedBadge: 'დახურულია',
    solvedBadge: 'გადაჭრილია',
    pollBadge: 'გამოკითხვა',
    bestAnswerBadge: 'საუკეთესო პასუხი',
    likesLabel: 'მოწონება',
    repliesLabel: 'პასუხი',
    repliesHeading: 'პასუხები',
    noRepliesYet: 'პასუხები ჯერ არ არის. დაიწყეთ განხილვა ქვემოთ.',
    postReplyHeading: 'პასუხის დაწერა',
    replyPlaceholder: 'დაწერეთ პასუხი. მხარდაჭერილია ```კოდი```, `ინლაინ კოდი` და @მომხმარებელი...',
    replyPlaceholderSignedOut: 'პასუხისთვის შედით ანგარიშში.',
    postReplyBtn: 'პასუხის გაგზავნა',
    postingBtn: 'იგზავნება...',
    loginToReplyBtn: 'შესვლა პასუხისთვის',
    lockedNotice: 'თემა დახურულია მოდერატორის მიერ. ახალი პასუხები გათიშულია.',
    quoteTopic: 'თემის ციტირება',
    quote: 'ციტირება',
    quoting: 'ციტატა',
    clear: 'გასუფთავება',
    report: 'საჩივარი',
    messageAuthor: 'მიწერა',
    bookmarkAdd: 'შენახვა',
    bookmarkSaved: 'შენახულია',
    pinTopic: 'მიმაგრება',
    unpinTopic: 'მოხსნა',
    lockTopic: 'დახურვა',
    unlockTopic: 'გახსნა',
    deleteTopic: 'თემის წაშლა',
    deleteReply: 'წაშლა',
    moveSectionLabel: 'განყოფილება',
    markBestAnswer: 'საუკეთესო პასუხი',
    unmarkBestAnswer: 'მოხსნა',
    confirmDeleteTopic: 'წაიშალოს ეს თემა სამუდამოდ?',
    confirmDeleteReply: 'წაიშალოს ეს პასუხი?',
    topicTitleLabel: 'თემის სათაური',
    topicTitlePlaceholder: 'ნათელი კითხვა ან პროექტის სახელი',
    sectionLabel: 'განყოფილება',
    tagsLabel: 'თეგები (მძიმით, მაქს. 5)',
    tagsPlaceholder: 'rust, უსაფრთხოება, ჭადრაკი, minecraft',
    bodyPlaceholder: 'აღწერეთ კითხვა ან იდეა. მხარდაჭერილია ```კოდი```, `კოდი`, https:// ბმულები და @ხსენებები.',
    publishTopic: 'თემის გამოქვეყნება',
    publishing: 'ქვეყნდება...',
    addPollToggle: 'გამოკითხვის დამატება',
    removePollToggle: 'გამოკითხვის მოშორება',
    pollQuestionLabel: 'გამოკითხვის კითხვა',
    pollQuestionPlaceholder: 'რისთვის მისცეს ხმა საზოგადოებამ?',
    pollOptionPlaceholder: (n) => `ვარიანტი ${n}`,
    addPollOption: 'ვარიანტის დამატება',
    pollVotes: (n) => `${n} ხმა`,
    pollSignInToVote: 'ხმის მისაცემად შედით ანგარიშში.',
    pollVoted: 'ხმა ჩაითვალა',
    pollHeading: 'საზოგადოების გამოკითხვა',
    pollErrorQuestion: 'კითხვა უნდა იყოს მინიმუმ 4 სიმბოლო.',
    pollErrorOptions: 'დაამატეთ მინიმუმ 2 ვარიანტი.',
    pollErrorDuplicate: 'ვარიანტები უნიკალური უნდა იყოს.',
    toolbarCodeBlock: 'კოდის ბლოკი',
    toolbarInlineCode: 'კოდი',
    toolbarQuote: 'ციტატა',
    toolbarMention: 'მონიშვნა',
    mentionPickerTitle: 'მომხმარებლის ჩასმა',
    copyCode: 'კოპირება',
    copiedCode: 'დაკოპირდა',
    reactions: { like: 'მომწონს', fire: 'ცეცხლი', idea: 'იდეა', gem: 'საოცარია' },
    ranks: {
      newcomer: 'ახალბედა',
      contributor: 'მონაწილე',
      engineer: 'ინჟინერი',
      architect: 'არქიტექტორი',
      legend: 'ლეგენდა',
    },
    rankCardTitle: 'ფორუმის რანგი',
    levelLabel: (n) => `დონე ${n}`,
    xpLabel: (cur, max) => `${cur} / ${max} XP`,
    maxLevelLabel: 'მაქსიმალური რანგი',
    questsTitle: 'დღის დავალებები',
    questClaim: 'აღება',
    questClaimed: 'მზადაა',
    questLabels: {
      create_topic: 'შექმენით 1 თემა',
      post_reply: 'დატოვეთ 2 პასუხი',
      give_reaction: 'დააყენეთ 2 რეაქცია',
      vote_or_bookmark: 'მიეცით ხმა ან შეინახეთ თემა',
    },
    notifyPublished: 'თემა გამოქვეყნდა.',
    notifyInvalidTopic: 'შეიყვანეთ სათაური (4+ სიმბოლო) და ტექსტი (10+ სიმბოლო).',
    notifyReplyPosted: 'პასუხი გამოქვეყნდა.',
    notifyBookmarked: 'თემა შეინახა.',
    notifyUnbookmarked: 'თემა ამოიშალა შენახულებიდან.',
    notifyPinned: 'თემა მიმაგრდა.',
    notifyUnpinned: 'თემა მოიხსნა.',
    notifyLocked: 'თემა დაიხურა.',
    notifyUnlocked: 'თემა კვლავ ღიაა.',
    notifySolved: 'მონიშნულია საუკეთესო პასუხად.',
    notifyUnsolved: 'მონიშვნა მოიხსნა.',
    notifyTopicDeleted: 'თემა წაიშალა.',
    notifyReplyDeleted: 'პასუხი წაიშალა.',
    notifyPollVoted: 'თქვენი ხმა ჩაითვალა.',
    notifyQuestClaimed: (xp) => `დავალება შესრულდა! +${xp} XP`,
    notifyMovedSection: 'თემა გადავიდა სხვა განყოფილებაში.',
    notifySignInAction: 'ამ მოქმედებისთვის შედით ანგარიშში.',
  },
};
