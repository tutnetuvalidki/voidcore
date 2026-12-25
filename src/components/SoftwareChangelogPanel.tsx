import { useState } from 'react';
import { Bell, BellOff, GitCommit, Plus } from 'lucide-react';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import type { Language, SoftwareChangelogEntry } from '../types';

interface SoftwareChangelogPanelProps {
  language: Language;
  softwareId: string;
  entries: SoftwareChangelogEntry[];
  isSubscribed: boolean;
  canPublish: boolean;
  user: { uid: string; email: string | null } | null;
  onToggleSubscribe: (softwareId: string) => void;
  onAddEntry: (args: {
    softwareId: string;
    version: string;
    title: string;
    notes: string;
    changeType: SoftwareChangelogEntry['changeType'];
  }) => Promise<void>;
  onRequireLogin: () => void;
}

const TYPE_STYLE: Record<SoftwareChangelogEntry['changeType'], string> = {
  major: 'bg-[#7DD3FC]/20 text-[#7DD3FC] border-[#7DD3FC]/40',
  feature: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
  fix: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  security: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
};

export function SoftwareChangelogPanel({
  language,
  softwareId,
  entries,
  isSubscribed,
  canPublish,
  user,
  onToggleSubscribe,
  onAddEntry,
  onRequireLogin,
}: SoftwareChangelogPanelProps) {
  const ec = ECOSYSTEM_COPY[language];
  const [showForm, setShowForm] = useState(false);
  const [version, setVersion] = useState('');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [changeType, setChangeType] = useState<SoftwareChangelogEntry['changeType']>('feature');
  const [saving, setSaving] = useState(false);

  const softwareEntries = entries
    .filter((e) => e.softwareId === softwareId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!version.trim() || !title.trim() || !notes.trim()) return;
    setSaving(true);
    try {
      await onAddEntry({
        softwareId,
        version: version.trim(),
        title: title.trim(),
        notes: notes.trim(),
        changeType,
      });
      setVersion('');
      setTitle('');
      setNotes('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border-t border-white/[0.08] pt-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
          <GitCommit className="w-4 h-4 text-[#7DD3FC]" />
          <span>{ec.changelogTitle}</span>
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSubscribe(softwareId)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              isSubscribed
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-[#101218] border-white/[0.1] text-[#E6E9F0] hover:border-white/25'
            }`}
          >
            {isSubscribed ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            <span>{isSubscribed ? ec.changelogSubscribed : ec.changelogSubscribe}</span>
          </button>

          {canPublish && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{ec.changelogAdd}</span>
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="vc-surface rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder={ec.changelogVersion}
              maxLength={32}
              required
              className="px-3 py-2 text-sm font-mono bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <select
              value={changeType}
              onChange={(e) => setChangeType(e.target.value as SoftwareChangelogEntry['changeType'])}
              className="px-3 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            >
              <option value="major">major</option>
              <option value="feature">feature</option>
              <option value="fix">fix</option>
              <option value="security">security</option>
            </select>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={ec.changelogReleaseTitle}
              maxLength={120}
              required
              className="px-3 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={ec.changelogNotes}
            rows={3}
            maxLength={1500}
            required
            className="w-full px-3 py-2 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-50"
            >
              {ec.changelogAdd}
            </button>
          </div>
        </form>
      )}

      {softwareEntries.length === 0 ? (
        <p className="text-xs text-[#94A3B8]">{ec.changelogEmpty}</p>
      ) : (
        <div className="space-y-3">
          {softwareEntries.map((entry) => (
            <div key={entry.id} className="rounded-xl bg-[#101218] border border-white/[0.08] p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#F1F5F9]">v{entry.version}</span>
                  <span className={`font-mono text-[10px] px-2 py-0.5 rounded border uppercase ${TYPE_STYLE[entry.changeType]}`}>
                    {entry.changeType}
                  </span>
                  <span className="text-sm font-medium text-[#F1F5F9]">{entry.title}</span>
                </div>
                <span className="font-mono text-[11px] text-[#94A3B8]">{entry.createdAt.slice(0, 10)}</span>
              </div>
              <p className="text-xs text-[#94A3B8] whitespace-pre-line leading-relaxed">{entry.notes}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
