import { useState } from 'react';
import { Briefcase, Plus, Clock, Pause, Play, Trash2, X, ShieldAlert, Star } from 'lucide-react';
import { TiltCard } from '../components/TiltCard';
import { ServiceEscrowStepper } from '../components/ServiceEscrowStepper';
import { PLATFORM_COPY } from '../data/platformI18n';
import { ECOSYSTEM_COPY } from '../data/ecosystemI18n';
import { BountiesPanel } from '../components/BountiesPanel';
import { computeSellerTrustScore } from '../utils/platformLogic';
import { formatCurrency } from '../utils/voidcoreLogic';
import type { Translations } from '../i18n';
import type {
  BountyTask,
  Language,
  PageRoute,
  ServiceCategory,
  ServiceListing,
  ServiceOrderRecord,
  ServiceOrderStatus,
  ServiceReviewRecord,
} from '../types';

const SERVICE_CATEGORIES: readonly ServiceCategory[] = [
  'Software Development',
  'Security Audit',
  'Minecraft & Servers',
  'Chess Coaching & Bots',
  'UI/UX Design',
  'DevOps & Hosting',
  'Code Review',
  'Consulting',
];

const CAT_LABELS: Record<ServiceCategory, { en: string; ru: string; ka: string }> = {
  'Software Development': { en: 'Software Development', ru: 'Разработка ПО', ka: 'პროგრამული დეველოპმენტი' },
  'Security Audit': { en: 'Security Audit', ru: 'Аудит безопасности', ka: 'უსაფრთხოების აუდიტი' },
  'Minecraft & Servers': { en: 'Minecraft & Servers', ru: 'Серверы Minecraft', ka: 'მაინკრაფტ სერვერები' },
  'Chess Coaching & Bots': { en: 'Chess Coaching & Bots', ru: 'Шахматы и боты', ka: 'ჭადრაკი და ბოტები' },
  'UI/UX Design': { en: 'UI/UX Design', ru: 'UI/UX Дизайн', ka: 'UI/UX დიზაინი' },
  'DevOps & Hosting': { en: 'DevOps & Hosting', ru: 'DevOps и хостинг', ka: 'DevOps და ჰოსტინგი' },
  'Code Review': { en: 'Code Review', ru: 'Код-ревью', ka: 'კოდის მიმოხილვა' },
  Consulting: { en: 'Consulting', ru: 'Консультации', ka: 'კონსულტაცია' },
};

interface ServicesViewProps {
  t: Translations;
  language: Language;
  user: { uid: string; email: string | null } | null;
  services: ServiceListing[];
  serviceOrders: ServiceOrderRecord[];
  serviceReviews?: ServiceReviewRecord[];
  canModerateServices?: boolean;
  isBanned?: boolean;
  onModerateService?: (service: ServiceListing) => void;
  onCreateService: (data: {
    title: string;
    category: ServiceCategory;
    description: string;
    priceType: 'fixed' | 'hourly' | 'starting';
    price: number;
    deliveryDays: number;
    contactNote: string;
  }) => Promise<void>;
  onToggleServiceStatus: (service: ServiceListing) => Promise<void>;
  onDeleteService: (serviceId: string) => Promise<void>;
  onCreateServiceOrder: (service: ServiceListing, requirements: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: ServiceOrderStatus, disputeReason?: string) => Promise<void>;
  onSubmitServiceReview?: (order: ServiceOrderRecord, rating: number, comment: string) => Promise<void>;
  bounties?: BountyTask[];
  onCreateBounty?: (args: {
    title: string;
    description: string;
    category: BountyTask['category'];
    rewardUsd: number;
    rewardXp: number;
  }) => Promise<void>;
  onApplyBounty?: (bountyId: string, args: { pitch: string; estimatedDays: number }) => Promise<void>;
  onAssignBounty?: (bountyId: string, applicantId: string, applicantName: string) => Promise<void>;
  onCompleteBounty?: (bountyId: string) => Promise<void>;
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function ServicesView({
  t,
  language,
  user,
  services,
  serviceOrders,
  serviceReviews = [],
  canModerateServices = false,
  isBanned = false,
  onModerateService,
  onCreateService,
  onToggleServiceStatus,
  onDeleteService,
  onCreateServiceOrder,
  onUpdateOrderStatus,
  onSubmitServiceReview,
  bounties = [],
  onCreateBounty,
  onApplyBounty,
  onAssignBounty,
  onCompleteBounty,
  onNavigate,
}: ServicesViewProps) {
  const pc = PLATFORM_COPY[language];
  const ec = ECOSYSTEM_COPY[language];
  const [tab, setTab] = useState<'browse' | 'bounties' | 'mine' | 'orders'>('browse');
  const [catFilter, setCatFilter] = useState<'All' | ServiceCategory>('All');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('Software Development');
  const [description, setDescription] = useState('');
  const [priceType, setPriceType] = useState<'fixed' | 'hourly' | 'starting'>('fixed');
  const [price, setPrice] = useState<number>(45);
  const [deliveryDays, setDeliveryDays] = useState<number>(5);
  const [contactNote, setContactNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [orderModalSvc, setOrderModalSvc] = useState<ServiceListing | null>(null);
  const [requirements, setRequirements] = useState('');
  const [ordering, setOrdering] = useState(false);

  const publicServices = services.filter((s) => s.status === 'active');
  const filtered = publicServices.filter((s) => (catFilter === 'All' ? true : s.category === catFilter));
  const myServices = user ? services.filter((s) => s.sellerId === user.uid) : [];
  const incomingOrders = user ? serviceOrders.filter((o) => o.sellerId === user.uid) : [];
  const myRequests = user ? serviceOrders.filter((o) => o.buyerId === user.uid) : [];
  const disputedOrders = canModerateServices ? serviceOrders.filter((o) => o.status === 'disputed') : [];
  const reviewedOrderIds = new Set(serviceReviews.map((r) => r.orderId));

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('login');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateService({
        title: title.trim().slice(0, 100),
        category,
        description: description.trim().slice(0, 2000),
        priceType,
        price: Math.min(50000, Math.max(0, Number(price) || 0)),
        deliveryDays: Math.min(180, Math.max(1, Math.floor(deliveryDays || 1))),
        contactNote: contactNote.trim().slice(0, 240),
      });
      setTitle('');
      setDescription('');
      setContactNote('');
      setShowCreate(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderModalSvc || !user || requirements.trim().length < 4) return;
    setOrdering(true);
    try {
      await onCreateServiceOrder(orderModalSvc, requirements.trim().slice(0, 1200));
      setOrderModalSvc(null);
      setRequirements('');
      setTab('orders');
    } finally {
      setOrdering(false);
    }
  };

  const pricePrefix = (pt: 'fixed' | 'hourly' | 'starting') => {
    if (pt === 'hourly') return `/ ${t.services.hourly}`;
    if (pt === 'starting') return `${t.services.starting} `;
    return '';
  };

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <Briefcase className="w-3.5 h-3.5" />
            <span>{t.nav.services}</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9] mt-1">
            {t.services.title}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-2 max-w-2xl">{t.services.subtitle}</p>
          <p className="text-[11px] text-[#94A3B8]/80 mt-1.5">{t.services.honestNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <div className="inline-flex p-1 rounded-lg bg-[#101218] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setTab('browse')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'browse' ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
              }`}
            >
              {language === 'ru' ? 'Все услуги' : language === 'ka' ? 'ყველა სერვისი' : 'Browse'} ({publicServices.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('bounties')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                tab === 'bounties' ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
              }`}
            >
              {ec.bountiesTab} ({bounties.length})
            </button>
            {user && (
              <>
                <button
                  type="button"
                  onClick={() => setTab('mine')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                    tab === 'mine' ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
                  }`}
                >
                  {t.services.myServices} ({myServices.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                    tab === 'orders' ? 'bg-[#151922] text-[#F1F5F9] border border-white/[0.1]' : 'text-[#94A3B8]'
                  }`}
                >
                  {language === 'ru' ? 'Заказы' : language === 'ka' ? 'შეკვეთები' : 'Orders'} ({incomingOrders.length + myRequests.length})
                </button>
              </>
            )}
          </div>
          {!isBanned && tab !== 'bounties' && (
            <button
              type="button"
              onClick={() => (user ? setShowCreate((v) => !v) : onNavigate('login'))}
              className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.services.publishService}</span>
            </button>
          )}
        </div>
      </div>

      {tab === 'bounties' && (
        <BountiesPanel
          language={language}
          user={user}
          isAdmin={canModerateServices}
          bounties={bounties}
          onCreateBounty={async (args) => { await onCreateBounty?.(args); }}
          onApplyBounty={async (id, args) => { await onApplyBounty?.(id, args); }}
          onAssignBounty={async (bid, uid, uname) => { await onAssignBounty?.(bid, uid, uname); }}
          onCompleteBounty={async (bid) => { await onCompleteBounty?.(bid); }}
          onRequireLogin={() => onNavigate('login')}
        />
      )}

      {showCreate && tab !== 'bounties' && (
        <form onSubmit={handlePublish} className="vc-surface rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="svc-title" className="block text-xs text-[#94A3B8] mb-1">
                {t.services.serviceTitle}
              </label>
              <input
                id="svc-title"
                required
                minLength={4}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
            <div>
              <label htmlFor="svc-cat" className="block text-xs text-[#94A3B8] mb-1">
                {t.services.serviceCategory}
              </label>
              <select
                id="svc-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CAT_LABELS[c][language]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="svc-desc" className="block text-xs text-[#94A3B8] mb-1">
              {t.services.serviceDesc}
            </label>
            <textarea
              id="svc-desc"
              required
              minLength={15}
              maxLength={2000}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="svc-ptype" className="block text-xs text-[#94A3B8] mb-1">
                {t.services.priceType}
              </label>
              <select
                id="svc-ptype"
                value={priceType}
                onChange={(e) => setPriceType(e.target.value as 'fixed' | 'hourly' | 'starting')}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                <option value="fixed">{t.services.fixed}</option>
                <option value="hourly">{t.services.hourly}</option>
                <option value="starting">{t.services.starting}</option>
              </select>
            </div>
            <div>
              <label htmlFor="svc-price" className="block text-xs text-[#94A3B8] mb-1">
                {t.services.price}
              </label>
              <input
                id="svc-price"
                type="number"
                min={0}
                max={50000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
            <div>
              <label htmlFor="svc-days" className="block text-xs text-[#94A3B8] mb-1">
                {t.services.deliveryDays}
              </label>
              <input
                id="svc-days"
                type="number"
                min={1}
                max={180}
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="svc-note" className="block text-xs text-[#94A3B8] mb-1">
              {t.services.contactNote}
            </label>
            <input
              id="svc-note"
              maxLength={240}
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-xs text-[#94A3B8] cursor-pointer">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-60"
            >
              {submitting ? t.nft.sending : t.services.publishService}
            </button>
          </div>
        </form>
      )}

      {tab === 'browse' && (
        <>
          <div className="flex flex-wrap gap-2">
            {(['All', ...SERVICE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                  catFilter === cat
                    ? 'bg-[#151922] text-[#F1F5F9] border-[#7DD3FC]/50'
                    : 'bg-[#101218] text-[#94A3B8] border-white/[0.08] hover:text-[#F1F5F9]'
                }`}
              >
                {cat === 'All' ? t.services.allCategories : CAT_LABELS[cat][language]}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="vc-surface rounded-2xl py-16 px-6 text-center space-y-4">
              <p className="text-sm text-[#94A3B8]">{t.services.noServices}</p>
              <button
                type="button"
                onClick={() => (user ? setShowCreate(true) : onNavigate('login'))}
                className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] rounded-lg cursor-pointer"
              >
                {t.services.publishService}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((svc) => (
                <TiltCard key={svc.id} className="h-full" maxTilt={2.6}>
                <article
                  className="vc-card h-full rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <span className="font-mono uppercase tracking-wider text-[#7DD3FC]">
                        {CAT_LABELS[svc.category][language]}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {svc.deliveryDays} {t.services.days}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{svc.title}</h2>
                    <p className="text-xs text-[#94A3B8] leading-relaxed line-clamp-3">{svc.description}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                      <div>
                        {t.nft.byCreator}{' '}
                        <button
                          type="button"
                          onClick={() => onNavigate('developer-profile', svc.sellerId)}
                          className="text-[#F1F5F9] hover:underline cursor-pointer"
                        >
                          {svc.sellerName}
                        </button>
                      </div>
                      {(() => {
                        const sellerReviews = serviceReviews.filter((r) => r.sellerId === svc.sellerId);
                        const trust = computeSellerTrustScore(sellerReviews);
                        if (trust.count === 0) return null;
                        return (
                          <span className="inline-flex items-center gap-1 font-mono text-amber-300">
                            <Star className="w-3 h-3 fill-amber-300" />
                            <span>{trust.avg.toFixed(1)}</span>
                            <span className="text-[#94A3B8]">({pc.verifiedDealsLabel(trust.count)})</span>
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="font-mono text-base font-semibold text-[#F1F5F9]">
                      {svc.priceType === 'starting' ? pricePrefix(svc.priceType) : ''}
                      {formatCurrency(svc.price)}
                      {svc.priceType === 'hourly' ? ` ${pricePrefix(svc.priceType)}` : ''}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {canModerateServices && user && svc.sellerId !== user.uid && onModerateService && (
                        <button
                          type="button"
                          onClick={() => onModerateService(svc)}
                          title={language === 'ru' ? 'Удалить и выдать пред' : language === 'ka' ? 'წაშლა და გაფრთხილება' : 'Warn & remove'}
                          className="p-2 rounded-lg bg-[#7DD3FC]/15 border border-[#7DD3FC]/40 text-[#7DD3FC] hover:bg-[#7DD3FC]/25 cursor-pointer"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={Boolean(isBanned || (user && svc.sellerId === user.uid))}
                        onClick={() => (user ? setOrderModalSvc(svc) : onNavigate('login'))}
                        className="px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {t.services.requestService}
                      </button>
                    </div>
                  </div>
                </article>
                </TiltCard>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'mine' && (
        <div className="space-y-3">
          {myServices.length === 0 ? (
            <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
              {t.services.noServices}
            </div>
          ) : (
            myServices.map((svc) => (
              <div key={svc.id} className="vc-surface rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#94A3B8]">
                    {CAT_LABELS[svc.category][language]} · {svc.status} · {formatCurrency(svc.price)}
                  </div>
                  <div className="text-base font-semibold text-[#F1F5F9] mt-0.5">{svc.title}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void onToggleServiceStatus(svc)}
                    className="px-3 py-1.5 text-xs bg-[#151922] border border-white/[0.1] rounded-lg text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {svc.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {svc.status === 'active' ? t.services.pause : t.services.resume}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteService(svc.id)}
                    aria-label="Delete service"
                    className="p-2 text-[#94A3B8] hover:text-[#7DD3FC] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-8">
          {canModerateServices && disputedOrders.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-amber-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                {pc.escrowStatus.disputed} ({disputedOrders.length})
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {disputedOrders.map((o) => (
                  <div key={`disp-${o.id}`} className="vc-surface rounded-xl p-5 space-y-2.5 border border-amber-400/35">
                    <div className="flex justify-between text-xs text-[#94A3B8]">
                      <span>{o.buyerName} → {o.sellerName}</span>
                      <span className="font-mono text-[#F1F5F9]">{formatCurrency(o.price)}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#F1F5F9]">{o.serviceTitle}</div>
                    <p className="text-xs text-[#94A3B8]">{o.requirements}</p>
                    <ServiceEscrowStepper
                      language={language}
                      order={o}
                      role="admin"
                      onUpdateStatus={onUpdateOrderStatus}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{t.services.incomingOrders}</h2>
              {incomingOrders.length === 0 ? (
                <div className="vc-surface rounded-xl py-10 text-center text-xs text-[#94A3B8]">No incoming orders yet.</div>
              ) : (
                incomingOrders.map((o) => (
                  <div key={o.id} className="vc-surface rounded-xl p-5 space-y-2.5">
                    <div className="flex justify-between text-xs text-[#94A3B8]">
                      <span>{o.buyerName}</span>
                      <span className="font-mono text-[#F1F5F9]">{formatCurrency(o.price)}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#F1F5F9]">{o.serviceTitle}</div>
                    <p className="text-xs text-[#94A3B8]">{o.requirements}</p>
                    <ServiceEscrowStepper
                      language={language}
                      order={o}
                      role="seller"
                      onUpdateStatus={onUpdateOrderStatus}
                    />
                  </div>
                ))
              )}
            </div>
            <div className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{t.services.myRequests}</h2>
              {myRequests.length === 0 ? (
                <div className="vc-surface rounded-xl py-10 text-center text-xs text-[#94A3B8]">No requests sent yet.</div>
              ) : (
                myRequests.map((o) => (
                  <div key={o.id} className="vc-surface rounded-xl p-5 space-y-2.5">
                    <div className="flex justify-between text-xs text-[#94A3B8]">
                      <span>{o.sellerName}</span>
                      <span className="font-mono text-[#F1F5F9]">{formatCurrency(o.price)}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#F1F5F9]">{o.serviceTitle}</div>
                    <p className="text-xs text-[#94A3B8]">{o.requirements}</p>
                    <ServiceEscrowStepper
                      language={language}
                      order={o}
                      role="buyer"
                      hasReviewed={reviewedOrderIds.has(o.id)}
                      onUpdateStatus={onUpdateOrderStatus}
                      onSubmitReview={onSubmitServiceReview}
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          {serviceReviews.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-white/[0.06]">
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{pc.reviewsHeading}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {serviceReviews.slice(0, 6).map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-white/[0.08] bg-[#101218] p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F1F5F9]">{rev.authorName}</span>
                      <span className="inline-flex items-center gap-1 font-mono text-amber-300">
                        <Star className="w-3 h-3 fill-amber-300" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {orderModalSvc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form onSubmit={handleOrderSubmit} className="w-full max-w-lg rounded-2xl border border-white/[0.12] bg-[#101218] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F1F5F9]">{t.services.orderTitle}</h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {orderModalSvc.title} · {formatCurrency(orderModalSvc.price)}
                </p>
              </div>
              <button type="button" onClick={() => setOrderModalSvc(null)} className="text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              required
              minLength={4}
              maxLength={1200}
              rows={4}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder={t.services.requirements}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOrderModalSvc(null)} className="px-4 py-2 text-xs text-[#94A3B8] cursor-pointer">Cancel</button>
              <button type="submit" disabled={ordering} className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] rounded-lg cursor-pointer disabled:opacity-60">
                {ordering ? t.nft.sending : t.services.submitOrder}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
