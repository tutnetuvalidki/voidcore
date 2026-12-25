import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, Trash2, X, Ban } from 'lucide-react';
import { MAX_WARNINGS_BEFORE_BAN, computeWarningStrike } from '../utils/voidcoreLogic';
import type { Language } from '../types';

export type ModerationScope = 'sales' | 'services' | 'chat';

export interface ModerationTarget {
  scope: ModerationScope;
  contentType: 'software' | 'service' | 'chat_message';
  contentId: string;
  contentTitle: string;
  contentExcerpt: string;
  targetUid: string;
  targetName: string;
  currentWarnings: number;
  currentlyBanned: boolean;
}

interface ModerationActionModalProps {
  target: ModerationTarget | null;
  language: Language;
  onClose: () => void;
  onConfirm: (args: { target: ModerationTarget; reason: string; deleteContent: boolean }) => Promise<void>;
}

const SCOPE_LABELS: Record<ModerationScope, { en: string; ru: string; ka: string }> = {
  sales: { en: 'Sales Moderation', ru: 'Модерация продаж', ka: 'გაყიდვების მოდერაცია' },
  services: { en: 'Services Moderation', ru: 'Модерация услуг', ka: 'სერვისების მოდერაცია' },
  chat: { en: 'Global Chat Moderation', ru: 'Модерация общего чата', ka: 'საერთო ჩატის მოდერაცია' },
};

const PRESET_REASONS: Record<ModerationScope, Array<{ en: string; ru: string; ka: string }>> = {
  sales: [
    {
      en: 'Illegal product or law violation',
      ru: 'Нелегальный товар / нарушение закона',
      ka: 'არალეგალური პროდუქტი / კანონის დარღვევა',
    },
    {
      en: 'Malware, scam, or deceptive listing',
      ru: 'Вредоносное ПО / мошенничество',
      ka: 'მავნე პროგრამა / თაღლითობა',
    },
    {
      en: 'Piracy or copyright infringement',
      ru: 'Пиратство / нарушение авторских прав',
      ka: 'პირატობა / საავტორო უფლებების დარღვევა',
    },
    {
      en: 'Prohibited software category',
      ru: 'Запрещённая категория товара',
      ka: 'აკრძალული კატეგორია',
    },
  ],
  services: [
    {
      en: 'Illegal service or law violation',
      ru: 'Незаконная услуга / нарушение закона',
      ka: 'არალეგალური სერვისი / კანონის დარღვევა',
    },
    {
      en: 'Fraud or misleading service offer',
      ru: 'Мошенничество / ввод в заблуждение',
      ka: 'თაღლითობა / შეცდომაში შეყვანა',
    },
    {
      en: 'Unauthorized hacking or harmful work',
      ru: 'Вредоносная / взлом-услуга',
      ka: 'მავნე ან არასანქცირებული მომსახურება',
    },
    {
      en: 'Prohibited service topic',
      ru: 'Запрещённая тематика услуги',
      ka: 'აკრძალული თემატიკა',
    },
  ],
  chat: [
    {
      en: 'Profanity or obscene language',
      ru: 'Мат / нецензурная лексика',
      ka: 'უცენზურო ლექსიკა',
    },
    {
      en: 'Insults, harassment, or abuse',
      ru: 'Оскорбления / ругательства',
      ka: 'შეურაცხყოფა / ლანძღვა',
    },
    {
      en: 'Threats or intimidation',
      ru: 'Угрозы / запугивание',
      ka: 'მუქარა / დაშინება',
    },
    {
      en: 'Spam or severe provocation',
      ru: 'Спам / провокация',
      ka: 'სპამი / პროვოკაცია',
    },
  ],
};

export function ModerationActionModal({ target, language, onClose, onConfirm }: ModerationActionModalProps) {
  const [reason, setReason] = useState('');
  const [deleteContent, setDeleteContent] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (target) {
      setReason(PRESET_REASONS[target.scope][0][language]);
      setDeleteContent(true);
    }
  }, [target, language]);

  if (!target) return null;

  const l = (en: string, ru: string, ka: string) =>
    language === 'ru' ? ru : language === 'ka' ? ka : en;

  const strike = computeWarningStrike(target.currentWarnings, target.currentlyBanned);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanReason = reason.trim().slice(0, 300);
    if (cleanReason.length < 3) return;
    setBusy(true);
    try {
      await onConfirm({ target, reason: cleanReason, deleteContent });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={SCOPE_LABELS[target.scope][language]}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-[#7DD3FC]/40 bg-[#101218] p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{SCOPE_LABELS[target.scope][language]}</span>
            </div>
            <h2 className="font-display text-xl font-semibold text-[#F1F5F9] mt-1">
              {l('Issue Warning & Moderate', 'Предупреждение и удаление', 'გაფრთხილება და წაშლა')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl bg-[#0E1116] border border-white/[0.08] p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#94A3B8]">{l('User', 'Пользователь', 'მომხმარებელი')}:</span>
            <span className="font-semibold text-[#F1F5F9]">{target.targetName}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#94A3B8]">{l('Warning count', 'Предупреждения', 'გაფრთხილებები')}:</span>
            <span
              className={`font-mono font-semibold ${
                strike.nextIsBanned ? 'text-[#7DD3FC]' : 'text-amber-300'
              }`}
            >
              {target.currentWarnings}/{MAX_WARNINGS_BEFORE_BAN} → {strike.nextWarningsCount}/{MAX_WARNINGS_BEFORE_BAN}
            </span>
          </div>
          <div className="pt-2 border-t border-white/[0.06] text-[#D4D7DE] line-clamp-2">
            {target.contentTitle || target.contentExcerpt}
          </div>
        </div>

        {strike.shouldAutoBan && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#7DD3FC]/15 border border-[#7DD3FC]/45 text-xs text-[#F1F5F9]">
            <Ban className="w-4 h-4 text-[#7DD3FC] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {l(
                'This is the 3rd warning. The account will be banned automatically immediately upon confirmation.',
                'Это 3-е предупреждение. Аккаунт будет автоматически заблокирован (БАН) сразу после подтверждения.',
                'ეს მე-3 გაფრთხილებაა. ანგარიში ავტომატურად დაიბლოკება.'
              )}
            </p>
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-medium text-[#94A3B8]">
            {l('Select violation reason', 'Выберите причину нарушения', 'აირჩიეთ მიზეზი')}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_REASONS[target.scope].map((preset) => {
              const label = preset[language];
              const active = reason === label;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setReason(label)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/60 text-[#F1F5F9]'
                      : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="mod-reason" className="block text-xs text-[#94A3B8] mb-1.5">
            {l('Moderation note (sent to user)', 'Комментарий модератора (увидит пользователь)', 'მოდერატორის კომენტარი')}
          </label>
          <textarea
            id="mod-reason"
            required
            minLength={3}
            maxLength={300}
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] focus:border-[#7DD3FC]/60 focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs text-[#D4D7DE] cursor-pointer">
          <input
            type="checkbox"
            checked={deleteContent}
            onChange={(e) => setDeleteContent(e.target.checked)}
            className="accent-[#7DD3FC]"
          />
          <Trash2 className="w-3.5 h-3.5 text-[#7DD3FC]" />
          <span>
            {l(
              'Also permanently delete this item / message',
              'Также удалить этот товар / услугу / сообщение',
              'ასევე წაიშალოს ეს ჩანაწერი'
            )}
          </span>
        </label>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
          >
            {l('Cancel', 'Отмена', 'გაუქმება')}
          </button>
          <button
            type="submit"
            disabled={busy || reason.trim().length < 3}
            className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
          >
            {busy
              ? l('Processing...', 'Выполняется...', 'მუშავდება...')
              : strike.shouldAutoBan
              ? l('Issue Warning 3/3 & Ban', 'Выдать пред 3/3 и ЗАБАНИТЬ', 'გაფრთხილება 3/3 და ბანი')
              : l(
                  `Warn (${strike.nextWarningsCount}/3)${deleteContent ? ' & Delete' : ''}`,
                  `Выдать пред (${strike.nextWarningsCount}/3)${deleteContent ? ' и удалить' : ''}`,
                  `გაფრთხილება (${strike.nextWarningsCount}/3)`
                )}
          </button>
        </div>
      </form>
    </div>
  );
}
