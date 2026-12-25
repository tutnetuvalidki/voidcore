import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2, CornerUpLeft, X, ShieldCheck, ShieldAlert, Ban } from 'lucide-react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { evaluateSlidingWindowRateLimit } from '../utils/voidcoreLogic';
import type { ChatRoom, GlobalChatMessage, Language, PageRoute } from '../types';

const CHAT_ROOMS: readonly ChatRoom[] = ['General', 'Games', 'Chess & MC', 'Dev Help'];

const ROOM_LABELS: Record<ChatRoom, { en: string; ru: string; ka: string }> = {
  General: { en: 'General', ru: 'Общий', ka: 'ზოგადი' },
  Games: { en: 'Games', ru: 'Игры', ka: 'თამაშები' },
  'Chess & MC': { en: 'Chess & MC', ru: 'Шахматы и MC', ka: 'ჭადრაკი და MC' },
  'Dev Help': { en: 'Dev Help', ru: 'Помощь', ka: 'დახმარება' },
};

interface GlobalChatSectionProps {
  language: Language;
  user: { uid: string; email: string | null } | null;
  displayName: string;
  isAdmin: boolean;
  canModerateChat?: boolean;
  isBanned?: boolean;
  banReason?: string;
  onModerateMessage?: (msg: GlobalChatMessage) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
  onNotify: (msg: string) => void;
}

export function GlobalChatSection({
  language,
  user,
  displayName,
  isAdmin,
  canModerateChat = false,
  isBanned = false,
  banReason = '',
  onModerateMessage,
  onNavigate,
  onNotify,
}: GlobalChatSectionProps) {
  const [room, setRoom] = useState<ChatRoom>('General');
  const [messages, setMessages] = useState<GlobalChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTarget, setReplyTarget] = useState<GlobalChatMessage | null>(null);
  const rateStampsRef = useRef<number[]>([]);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  const l = (en: string, ru: string, ka: string) =>
    language === 'ru' ? ru : language === 'ka' ? ka : en;

  // Real-time Firestore listener bounded to last 100 messages
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'globalChat'), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: GlobalChatMessage[] = snap.docs
          .map((d) => {
            const x = d.data();
            return {
              id: d.id,
              room: (CHAT_ROOMS.includes(x.room) ? x.room : 'General') as ChatRoom,
              authorId: String(x.authorId || ''),
              authorName: String(x.authorName || 'Member'),
              body: String(x.body || ''),
              replyToAuthor: String(x.replyToAuthor || ''),
              replyToExcerpt: String(x.replyToExcerpt || ''),
              createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          })
          .reverse();
        setMessages(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'globalChat');
      }
    );
    return unsub;
  }, []);

  const roomMessages = useMemo(
    () => messages.filter((m) => m.room === room),
    [messages, room]
  );

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [roomMessages.length, room]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    if (isBanned) {
      onNotify(
        l(
          'Your account is banned and cannot send messages.',
          'Ваш аккаунт заблокирован — отправка сообщений недоступна.',
          'თქვენი ანგარიში დაბლოკილია.'
        )
      );
      return;
    }
    const clean = draft.trim().slice(0, 500);
    if (!clean) return;

    const rl = evaluateSlidingWindowRateLimit(rateStampsRef.current, Date.now(), 6, 15_000);
    if (!rl.result.allowed) {
      onNotify(
        l(
          `Please wait ${rl.result.retryAfterSeconds}s before sending another message.`,
          `Подождите ${rl.result.retryAfterSeconds} сек. перед следующим сообщением.`,
          `გთხოვთ მოიცადოთ ${rl.result.retryAfterSeconds} წმ.`
        )
      );
      return;
    }
    rateStampsRef.current = rl.updatedTimestamps;

    setSending(true);
    try {
      await addDoc(collection(db, 'globalChat'), {
        room,
        authorId: user.uid,
        authorName: (displayName || user.email?.split('@')[0] || 'Member').slice(0, 64),
        body: clean,
        replyToAuthor: replyTarget ? replyTarget.authorName.slice(0, 64) : '',
        replyToExcerpt: replyTarget ? replyTarget.body.slice(0, 140) : '',
        createdAt: serverTimestamp(),
      });
      setDraft('');
      setReplyTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'globalChat');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (msgId: string) => {
    try {
      await deleteDoc(doc(db, 'globalChat', msgId));
      onNotify(l('Message deleted.', 'Сообщение удалено.', 'შეტყობინება წაიშალა.'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `globalChat/${msgId}`);
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString(language === 'ru' ? 'ru-RU' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="vc-surface rounded-2xl overflow-hidden flex flex-col border border-white/[0.08]">
      {/* Header + Room Selector */}
      <div className="p-5 md:p-6 border-b border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#101218]">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{l('Live Community Chat', 'Общий чат сообщества', 'საერთო ჩატი')}</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#F1F5F9] mt-1">
            {l('Talk with Everyone', 'Общение для всех участников', 'ურთიერთობა ყველასთან')}
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            {l(
              'Real-time messages across all signed-in members. Choose a room to discuss games, chess, Minecraft, or code.',
              'Сообщения синхронизируются в реальном времени между всеми участниками. Выберите комнату и общайтесь.',
              'შეტყობინებები სინქრონიზდება რეალურ დროში ყველა მონაწილესთან.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CHAT_ROOMS.map((r) => {
            const count = messages.filter((m) => m.room === r).length;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRoom(r)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  room === r
                    ? 'bg-[#0284C7] text-white border-[#7DD3FC]'
                    : 'bg-[#0E1116] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
                }`}
              >
                {ROOM_LABELS[r][language]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Feed */}
      <div className="h-[460px] overflow-y-auto p-5 space-y-3 bg-[#0E1116]/90">
        {loading ? (
          <div className="h-full flex items-center justify-center text-sm text-[#94A3B8]">
            {l('Connecting to live chat...', 'Подключение к чату...', 'ჩატთან დაკავშირება...')}
          </div>
        ) : roomMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-2 px-4">
            <MessageSquare className="w-8 h-8 text-[#94A3B8]/40" />
            <p className="text-sm text-[#94A3B8]">
              {l(
                'No messages in this room yet. Start the conversation.',
                'В этой комнате пока тихо. Напишите первое сообщение.',
                'ამ ოთახში შეტყობინებები ჯერ არ არის.'
              )}
            </p>
          </div>
        ) : (
          roomMessages.map((msg) => {
            const isMine = user && msg.authorId === user.uid;
            const canMod = Boolean((canModerateChat || isAdmin) && !isMine && onModerateMessage);
            const canDelete = Boolean(isMine || isAdmin || canModerateChat);
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-4 py-3 border space-y-1.5 ${
                    isMine
                      ? 'bg-[#1a1317] border-[#7DD3FC]/35'
                      : 'bg-[#101218] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onNavigate('developer-profile', msg.authorId)}
                      className="text-xs font-semibold text-[#F1F5F9] hover:text-[#7DD3FC] cursor-pointer"
                    >
                      {msg.authorName}
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-[#94A3B8]">{formatTime(msg.createdAt)}</span>
                      {user && !isBanned && (
                        <button
                          type="button"
                          onClick={() => setReplyTarget(msg)}
                          title={l('Reply', 'Ответить', 'პასუხი')}
                          className="text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                        >
                          <CornerUpLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canMod && (
                        <button
                          type="button"
                          onClick={() => onModerateMessage?.(msg)}
                          title={l('Warn author & delete', 'Предупредить и удалить', 'გაფრთხილება და წაშლა')}
                          className="text-amber-300 hover:text-[#7DD3FC] cursor-pointer"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(msg.id)}
                          title={l('Delete', 'Удалить', 'წაშლა')}
                          className="text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {msg.replyToAuthor && (
                    <div className="pl-2.5 border-l-2 border-[#7DD3FC]/50 text-[11px] text-[#94A3B8] truncate">
                      <span className="text-[#F1F5F9]/80 font-medium">{msg.replyToAuthor}:</span>{' '}
                      {msg.replyToExcerpt}
                    </div>
                  )}

                  <p className="text-sm text-[#F1F5F9] whitespace-pre-wrap break-words leading-relaxed">
                    {msg.body}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={feedEndRef} />
      </div>

      {/* Composer */}
      <div className="p-4 md:p-5 border-t border-white/[0.08] bg-[#101218] space-y-2.5">
        {replyTarget && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0E1116] border border-[#7DD3FC]/30 text-xs text-[#94A3B8]">
            <span className="truncate">
              {l('Replying to', 'Ответ для', 'პასუხი')} <strong className="text-[#F1F5F9]">{replyTarget.authorName}</strong>: {replyTarget.body}
            </span>
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              className="text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer shrink-0"
              aria-label="Cancel reply"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {user && isBanned ? (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#7DD3FC]/15 border border-[#7DD3FC]/40 text-xs text-[#F1F5F9]">
            <Ban className="w-4 h-4 text-[#7DD3FC] shrink-0" />
            <span>
              {l(
                `Your account is banned after 3 warnings.${banReason ? ` Reason: ${banReason}` : ''}`,
                `Ваш аккаунт заблокирован после 3 предупреждений.${banReason ? ` Причина: ${banReason}` : ''}`,
                `თქვენი ანგარიში დაბლოკილია 3 გაფრთხილების შემდეგ.`
              )}
            </span>
          </div>
        ) : user ? (
          <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              maxLength={500}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={l(
                `Write a message in ${ROOM_LABELS[room].en}...`,
                `Напишите сообщение в комнату «${ROOM_LABELS[room].ru}»...`,
                `დაწერეთ შეტყობინება (${ROOM_LABELS[room].ka})...`
              )}
              className="flex-1 px-4 py-3 text-sm bg-[#0E1116] border border-white/[0.1] rounded-xl text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:border-[#7DD3FC]/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="px-5 py-3 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{l('Send', 'Отправить', 'გაგზავნა')}</span>
            </button>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs text-[#94A3B8]">
              <ShieldCheck className="w-4 h-4 text-[#7DD3FC]" />
              <span>
                {l(
                  'Sign in to write in the global chat.',
                  'Войдите в аккаунт, чтобы писать в общий чат.',
                  'შედით სისტემაში ჩატში მოსაწერად.'
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer self-start sm:self-auto"
            >
              {l('Sign In', 'Войти', 'შესვლა')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
