import { Award, CheckCircle2, Gamepad2, Gem, MessageSquare, Sparkles } from 'lucide-react';
import { PLATFORM_COPY } from '../data/platformI18n';
import {
  getBannerClass,
  getFrameClass,
  PROFILE_BANNERS,
  PROFILE_FRAMES,
} from '../utils/platformLogic';
import type { Language, PublicProfile } from '../types';

interface ProfileCustomizationCardProps {
  language: Language;
  profile: PublicProfile;
  avatarFrame: string;
  bannerTheme: string;
  statusText: string;
  onChangeFrame: (id: string) => void;
  onChangeBanner: (id: string) => void;
  onChangeStatus: (val: string) => void;
  stats: {
    giftsCount: number;
    softwareCount: number;
    bestAnswersCount: number;
    gamesCount: number;
  };
}

export function ProfileCustomizationCard({
  language,
  profile,
  avatarFrame,
  bannerTheme,
  statusText,
  onChangeFrame,
  onChangeBanner,
  onChangeStatus,
  stats,
}: ProfileCustomizationCardProps) {
  const c = PLATFORM_COPY[language];

  const achievements = [
    {
      id: 'collector',
      icon: Gem,
      unlocked: stats.giftsCount >= 1,
      label: language === 'ru' ? 'Коллекционер NFT' : language === 'ka' ? 'NFT კოლექციონერი' : 'NFT Collector',
    },
    {
      id: 'helper',
      icon: CheckCircle2,
      unlocked: stats.bestAnswersCount >= 1,
      label: language === 'ru' ? 'Эксперт форума' : language === 'ka' ? 'ფორუმის ექსპერტი' : 'Solved Helper',
    },
    {
      id: 'gamedev',
      icon: Gamepad2,
      unlocked: stats.gamesCount >= 1,
      label: language === 'ru' ? 'Инди-разработчик' : language === 'ka' ? 'თამაშების ავტორი' : 'Arcade Creator',
    },
    {
      id: 'veteran',
      icon: Award,
      unlocked: profile.reputation >= 50 || stats.softwareCount >= 1,
      label: language === 'ru' ? 'Проверенный автор' : language === 'ka' ? 'სანდო ავტორი' : 'Verified Builder',
    },
  ];

  const labelForFrame = (f: (typeof PROFILE_FRAMES)[number]) =>
    language === 'ru' ? f.labelRu : language === 'ka' ? f.labelKa : f.labelEn;
  const labelForBanner = (b: (typeof PROFILE_BANNERS)[number]) =>
    language === 'ru' ? b.labelRu : language === 'ka' ? b.labelKa : b.labelEn;

  return (
    <div className="space-y-6">
      {/* Live Preview */}
      <div className={`rounded-2xl border border-white/[0.1] bg-gradient-to-r p-5 flex items-center gap-4 ${getBannerClass(bannerTheme)}`}>
        <div className={`w-14 h-14 rounded-full bg-[#151922] border-2 flex items-center justify-center font-display text-xl font-semibold text-[#F1F5F9] shrink-0 ${getFrameClass(avatarFrame)}`}>
          {profile.displayName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="font-display text-lg font-semibold text-[#F1F5F9] truncate">
            {profile.displayName}
          </div>
          <div className="text-xs text-[#94A3B8]">@{profile.username}</div>
          {statusText && (
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#E6E9F0]/90">
              <MessageSquare className="w-3 h-3 text-[#7DD3FC]" />
              <span className="truncate">{statusText}</span>
            </div>
          )}
        </div>
      </div>

      {/* Custom Status */}
      <div>
        <label htmlFor="prof-status" className="block text-xs text-[#94A3B8] mb-1.5">
          {c.statusTextLabel}
        </label>
        <input
          id="prof-status"
          maxLength={80}
          value={statusText}
          onChange={(e) => onChangeStatus(e.target.value)}
          placeholder={c.statusPlaceholder}
          className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
        />
      </div>

      {/* Avatar Frames */}
      <div className="space-y-2">
        <div className="text-xs text-[#94A3B8]">{c.avatarFrameLabel}</div>
        <div className="flex flex-wrap gap-2">
          {PROFILE_FRAMES.map((frame) => (
            <button
              key={frame.id}
              type="button"
              onClick={() => onChangeFrame(frame.id)}
              className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                avatarFrame === frame.id
                  ? 'bg-[#151922] border-[#7DD3FC] text-[#F1F5F9]'
                  : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              <span className={`w-4 h-4 rounded-full border-2 bg-[#101218] ${frame.ringClass}`} />
              <span>{labelForFrame(frame)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Banner Themes */}
      <div className="space-y-2">
        <div className="text-xs text-[#94A3B8]">{c.bannerThemeLabel}</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          {PROFILE_BANNERS.map((banner) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => onChangeBanner(banner.id)}
              className={`p-2 rounded-xl border text-center space-y-1.5 cursor-pointer transition-colors ${
                bannerTheme === banner.id
                  ? 'border-[#7DD3FC] bg-[#151922]'
                  : 'border-white/[0.08] bg-[#0E1116] hover:border-white/25'
              }`}
            >
              <div className={`h-7 rounded-lg bg-gradient-to-r border border-white/[0.08] ${banner.gradientClass}`} />
              <div className="text-[11px] text-[#E6E9F0] truncate">{labelForBanner(banner)}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Achievements */}
      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
        <div className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{c.achievementsTitle}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {achievements.map((ach) => {
            const Icon = ach.icon;
            return (
              <span
                key={ach.id}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs ${
                  ach.unlocked
                    ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                    : 'bg-[#0E1116] border-white/[0.06] text-[#94A3B8]/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{ach.label}</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
