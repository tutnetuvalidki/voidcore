import { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { ShieldCheck, ShieldAlert, UserPlus, UserMinus, Check, X, Trash2, Ban, RotateCcw } from 'lucide-react';
import {
  collection,
  getDocs,
  limit,
  query,
  orderBy,
  onSnapshot,
  updateDoc,
  setDoc,
  deleteDoc,
  doc,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db, ADMIN_BOOTSTRAP_EMAIL, handleFirestoreError, OperationType } from '../firebase';
import { NftGiftIcon } from '../components/NftGiftsPanel';
import { formatCurrency, normalizeAdminScopes, MAX_WARNINGS_BEFORE_BAN } from '../utils/voidcoreLogic';
import type { ModerationTarget } from '../components/ModerationActionModal';
import type { NftGiftIconKey } from '../data/nftGifts';
import type {
  AdminScope,
  Language,
  SoftwareProduct,
  Publication,
  PublicProfile,
  ReportRecord,
  FileScanRecord,
  AuditLogRecord,
  OrderRecord,
  CustomNftSubmission,
  ServiceListing,
  GlobalChatMessage,
  ModerationWarningRecord,
} from '../types';

const SCOPE_OPTIONS: readonly AdminScope[] = ['sales', 'services', 'chat', 'full'];

const ROLE_LABELS: Record<AdminScope, { en: string; ru: string; ka: string }> = {
  sales: { en: 'Sales Admin', ru: 'Админ продаж', ka: 'გაყიდვების ადმინი' },
  services: { en: 'Services Admin', ru: 'Админ услуг', ka: 'სერვისების ადმინი' },
  chat: { en: 'Chat Admin', ru: 'Админ чата', ka: 'ჩატის ადმინი' },
  full: { en: 'Full Admin', ru: 'Полный админ', ka: 'სრული ადმინი' },
};

const ROLE_DESC: Record<AdminScope, { en: string; ru: string; ka: string }> = {
  sales: {
    en: 'Removes illegal products, warns sellers (auto-ban at 3).',
    ru: 'Удаляет незаконные товары, выдаёт преды (бан после 3).',
    ka: 'შლის არალეგალურ პროდუქტებს, აძლევს გაფრთხილებას (ბანი 3-ზე).',
  },
  services: {
    en: 'Removes illegal services, warns providers (auto-ban at 3).',
    ru: 'Удаляет незаконные услуги, выдаёт преды (бан после 3).',
    ka: 'შლის არალეგალურ სერვისებს, აძლევს გაფრთხილებას (ბანი 3-ზე).',
  },
  chat: {
    en: 'Deletes profanity, insults, or threats, warns authors (auto-ban at 3).',
    ru: 'Удаляет мат, ругательства и угрозы, выдаёт преды (бан после 3).',
    ka: 'შლის უცენზურო ლექსიკას და მუქარას (ბანი 3-ზე).',
  },
  full: {
    en: 'Access to all moderation queues, NFTs, scans, and reports.',
    ru: 'Доступ ко всем разделам модерации, NFT, проверкам и жалобам.',
    ka: 'წვდომა ყველა მოდერაციის განყოფილებაზე.',
  },
};

type AdminTab =
  | 'overview'
  | 'sales'
  | 'services'
  | 'chat'
  | 'warnings'
  | 'admins'
  | 'customNfts'
  | 'scans'
  | 'reports'
  | 'audit';

interface AdminDashboardViewProps {
  language: Language;
  isAdmin: boolean;
  isFullAdmin: boolean;
  isRootOwner: boolean;
  adminScopes: AdminScope[];
  canModerateSales: boolean;
  canModerateServices: boolean;
  canModerateChat: boolean;
  user: { uid: string; email: string | null } | null;
  software: SoftwareProduct[];
  publications: Publication[];
  developers: PublicProfile[];
  customNfts: CustomNftSubmission[];
  services: ServiceListing[];
  warnings: ModerationWarningRecord[];
  onSoftwareStatusChange: (softwareId: string, status: 'published' | 'rejected') => void;
  onCustomNftStatusChange: (nftId: string, status: 'approved' | 'rejected', adminNote: string) => void;
  onDeleteServiceAdmin: (serviceId: string) => void;
  onOpenModerationModal: (target: ModerationTarget) => void;
  onUnbanAndResetWarnings: (targetUid: string, targetName: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminDashboardView({
  language,
  isAdmin,
  isFullAdmin,
  isRootOwner,
  adminScopes,
  canModerateSales,
  canModerateServices,
  canModerateChat,
  user,
  software,
  publications,
  developers,
  customNfts,
  services,
  warnings,
  onSoftwareStatusChange,
  onCustomNftStatusChange,
  onDeleteServiceAdmin,
  onOpenModerationModal,
  onUnbanAndResetWarnings,
  onNotify,
}: AdminDashboardViewProps) {
  const l = (en: string, ru: string, ka: string) =>
    language === 'ru' ? ru : language === 'ka' ? ka : en;

  const defaultTab: AdminTab = isFullAdmin
    ? 'overview'
    : canModerateSales
    ? 'sales'
    : canModerateServices
    ? 'services'
    : canModerateChat
    ? 'chat'
    : 'warnings';

  const [tab, setTab] = useState<AdminTab>(defaultTab);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [scans, setScans] = useState<FileScanRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [chatFeed, setChatFeed] = useState<GlobalChatMessage[]>([]);
  const [adminMarkers, setAdminMarkers] = useState<Map<string, AdminScope[]>>(new Map());
  const [manualAdminUid, setManualAdminUid] = useState('');
  const [manualScopes, setManualScopes] = useState<AdminScope[]>(['sales']);
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    setTab((prev) => {
      const allowedTabs = new Set<AdminTab>(['warnings', 'audit']);
      if (isFullAdmin) {
        allowedTabs.add('overview');
        allowedTabs.add('customNfts');
        allowedTabs.add('scans');
        allowedTabs.add('reports');
      }
      if (canModerateSales) allowedTabs.add('sales');
      if (canModerateServices) allowedTabs.add('services');
      if (canModerateChat) allowedTabs.add('chat');
      if (isRootOwner) allowedTabs.add('admins');
      return allowedTabs.has(prev) ? prev : defaultTab;
    });
  }, [isFullAdmin, canModerateSales, canModerateServices, canModerateChat, isRootOwner, defaultTab]);

  // Scoped data loading — only queries collections the current admin role is allowed to read
  useEffect(() => {
    if (!isAdmin) return;
    const load = async () => {
      try {
        const logSnap = await getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(40)));
        setAuditLogs(
          logSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AuditLogRecord, 'id' | 'createdAt'>),
            createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '',
          }))
        );
      } catch {
        // Skip silently
      }

      if (isFullAdmin) {
        try {
          const [repSnap, scanSnap, ordSnap, admSnap] = await Promise.all([
            getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(40))),
            getDocs(query(collection(db, 'fileScans'), orderBy('createdAt', 'desc'), limit(40))),
            getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(40))),
            getDocs(query(collection(db, 'admins'), limit(60))),
          ]);
          setReports(
            repSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ReportRecord, 'id' | 'createdAt' | 'updatedAt'>),
              createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '',
              updatedAt: d.data().updatedAt?.toDate?.()?.toISOString?.() || '',
            }))
          );
          setScans(
            scanSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FileScanRecord, 'id' | 'createdAt' | 'updatedAt'>),
              createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '',
              updatedAt: d.data().updatedAt?.toDate?.()?.toISOString?.() || '',
            }))
          );
          setOrders(
            ordSnap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt'>),
              createdAt: d.data().createdAt?.toDate?.()?.toISOString?.() || '',
              updatedAt: d.data().updatedAt?.toDate?.()?.toISOString?.() || '',
            }))
          );
          const nextMap = new Map<string, AdminScope[]>();
          for (const d of admSnap.docs) {
            nextMap.set(d.id, normalizeAdminScopes(d.data().scopes));
          }
          setAdminMarkers(nextMap);
        } catch (err) {
          console.error('Full admin load error:', err);
        }
      }
    };
    void load();
  }, [isAdmin, isFullAdmin]);

  // Real-time chat feed for Chat Admin
  useEffect(() => {
    if (!isAdmin || !canModerateChat) return;
    const q = query(collection(db, 'globalChat'), orderBy('createdAt', 'desc'), limit(80));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setChatFeed(
          snap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              room: x.room,
              authorId: String(x.authorId || ''),
              authorName: String(x.authorName || 'Member'),
              body: String(x.body || ''),
              replyToAuthor: String(x.replyToAuthor || ''),
              replyToExcerpt: String(x.replyToExcerpt || ''),
              createdAt: x.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          })
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'globalChat');
      }
    );
    return unsub;
  }, [isAdmin, canModerateChat]);

  const devMap = useMemo(() => {
    const map = new Map<string, PublicProfile>();
    for (const d of developers) map.set(d.uid, d);
    return map;
  }, [developers]);

  if (!isAdmin || !user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-[#F1F5F9]">
          {l('Access Restricted', 'Доступ ограничен', 'წვდომა შეზღუდულია')}
        </h1>
        <p className="text-sm text-[#94A3B8] mt-3">
          {l(
            'Moderation panels are hidden and restricted strictly to administrators selected by the platform owner.',
            'Панель модерации скрыта и доступна только администраторам, назначенным владельцем площадки.',
            'ადმინ-პანელი ხელმისაწვდომია მხოლოდ მფლობელის მიერ დანიშნული ადმინისტრატორებისთვის.'
          )}
        </p>
      </div>
    );
  }

  const logAction = async (action: string, target: string, note: string) => {
    try {
      const ref = await addDoc(collection(db, 'auditLogs'), {
        actorId: user.uid,
        actorEmail: user.email || 'admin@voidcore',
        action,
        target,
        note,
        createdAt: serverTimestamp(),
      });
      setAuditLogs((prev) => [
        {
          id: ref.id,
          actorId: user.uid,
          actorEmail: user.email || 'admin@voidcore',
          action,
          target,
          note,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'auditLogs');
    }
  };

  const setAdminScopes = async (targetUid: string, nextScopes: AdminScope[]) => {
    const clean = targetUid.trim();
    if (!isRootOwner || !/^[a-zA-Z0-9_-]{1,128}$/.test(clean)) return;
    if (nextScopes.length === 0) {
      await revokeAdmin(clean);
      return;
    }
    const existing = adminMarkers.has(clean);
    try {
      if (existing) {
        await updateDoc(doc(db, 'admins', clean), {
          uid: clean,
          grantedBy: user.email || user.uid,
          scopes: nextScopes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'admins', clean), {
          uid: clean,
          grantedBy: user.email || user.uid,
          scopes: nextScopes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setAdminMarkers((prev) => {
        const next = new Map(prev);
        next.set(clean, nextScopes);
        return next;
      });
      setManualAdminUid('');
      const names = nextScopes.map((s) => ROLE_LABELS[s][language]).join(', ');
      await logAction('admin_scopes_updated', clean, `Roles: ${nextScopes.join(', ')}`);
      onNotify(
        l(
          `Updated admin roles for ${clean}: ${names}`,
          `Роли для пользователя обновлены: ${names}`,
          `ადმინის როლები განახლდა: ${names}`
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${clean}`);
    }
  };

  const toggleUserScope = (targetUid: string, scope: AdminScope) => {
    const current = adminMarkers.get(targetUid) || [];
    const has = current.includes(scope);
    let next: AdminScope[];
    if (has) {
      next = current.filter((s) => s !== scope);
    } else if (scope === 'full') {
      next = ['full'];
    } else {
      next = [...current.filter((s) => s !== 'full'), scope];
    }
    void setAdminScopes(targetUid, next);
  };

  const revokeAdmin = async (targetUid: string) => {
    if (!isRootOwner) return;
    try {
      await deleteDoc(doc(db, 'admins', targetUid));
      setAdminMarkers((prev) => {
        const next = new Map(prev);
        next.delete(targetUid);
        return next;
      });
      await logAction('admin_revoked', targetUid, 'Owner revoked administrator roles');
      onNotify(l('Admin access revoked.', 'Права администратора отозваны.', 'ადმინის უფლებები გაუქმდა.'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admins/${targetUid}`);
    }
  };

  const reviewCustomNft = async (nft: CustomNftSubmission, status: 'approved' | 'rejected') => {
    const adminNote = (rejectNotes[nft.id] || '').trim().slice(0, 300);
    try {
      await updateDoc(doc(db, 'customNfts', nft.id), {
        status,
        adminNote,
        updatedAt: serverTimestamp(),
      });
      onCustomNftStatusChange(nft.id, status, adminNote);
      await logAction(`custom_nft_${status}`, nft.id, adminNote || nft.name);
      onNotify(`Custom NFT "${nft.name}" marked ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `customNfts/${nft.id}`);
    }
  };

  const approveSoftware = async (swId: string, status: 'published' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'software', swId), { status, updatedAt: serverTimestamp() });
      onSoftwareStatusChange(swId, status);
      await logAction(`software_${status}`, swId, 'Marketplace listing review');
      onNotify(
        l(
          `Listing marked ${status}.`,
          status === 'published' ? 'Товар опубликован.' : 'Товар отклонён.',
          `ჩანაწერი განახლდა.`
        )
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `software/${swId}`);
    }
  };

  const removeServiceQuiet = async (serviceId: string) => {
    try {
      await deleteDoc(doc(db, 'services', serviceId));
      onDeleteServiceAdmin(serviceId);
      await logAction('service_deleted', serviceId, 'Services admin removed listing');
      onNotify(l('Service listing removed.', 'Услуга удалена.', 'სერვისი წაიშალა.'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `services/${serviceId}`);
    }
  };

  const deleteChatQuiet = async (msgId: string) => {
    try {
      await deleteDoc(doc(db, 'globalChat', msgId));
      await logAction('chat_message_deleted', msgId, 'Chat admin removed message');
      onNotify(l('Message deleted.', 'Сообщение удалено.', 'შეტყობინება წაიშალა.'));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `globalChat/${msgId}`);
    }
  };

  const updateScanStatus = async (scanId: string, nextStatus: 'verified_clean' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'fileScans', scanId), { scanStatus: nextStatus, updatedAt: serverTimestamp() });
      setScans((prev) => prev.map((s) => (s.id === scanId ? { ...s, scanStatus: nextStatus } : s)));
      await logAction(`scan_${nextStatus}`, scanId, 'Manual moderator review update');
      onNotify(`File scan marked as ${nextStatus.replace(/_/g, ' ')}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `fileScans/${scanId}`);
    }
  };

  const resolveReport = async (reportId: string, status: 'resolved' | 'dismissed') => {
    try {
      await updateDoc(doc(db, 'reports', reportId), { status, updatedAt: serverTimestamp() });
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
      await logAction(`report_${status}`, reportId, 'Moderation report triaged');
      onNotify(`Report ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
    }
  };

  const pendingNfts = customNfts.filter((n) => n.status === 'pending');
  const bannedUsers = developers.filter((d) => d.isBanned);

  const visibleWarnings = isFullAdmin
    ? warnings
    : warnings.filter(
        (w) =>
          (canModerateSales && w.scope === 'sales') ||
          (canModerateServices && w.scope === 'services') ||
          (canModerateChat && w.scope === 'chat')
      );

  const chartData = [
    { label: l('Developers', 'Участники', 'დეველოპერები'), value: developers.length },
    { label: l('Software', 'Товары', 'პროგრამები'), value: software.length },
    { label: l('Services', 'Услуги', 'სერვისები'), value: services.length },
    { label: l('Warnings', 'Преды', 'გაფრთხილებები'), value: warnings.length },
    { label: l('Banned', 'Баны', 'ბანები'), value: bannedUsers.length },
    { label: l('Orders', 'Заказы', 'შეკვეთები'), value: orders.length },
  ];

  const platformRevenue = orders.reduce((acc, o) => acc + (o.platformFee || 0), 0);

  const tabs: Array<[AdminTab, string]> = [
    ...(isFullAdmin ? [['overview', l('Overview', 'Обзор', 'მიმოხილვა')] as [AdminTab, string]] : []),
    ...(isRootOwner
      ? [['admins', l(`Admins (${adminMarkers.size})`, `Админы (${adminMarkers.size})`, `ადმინები (${adminMarkers.size})`)] as [AdminTab, string]]
      : []),
    ...(canModerateSales
      ? [['sales', l(`Sales (${software.length})`, `Продажи (${software.length})`, `გაყიდვები (${software.length})`)] as [AdminTab, string]]
      : []),
    ...(canModerateServices
      ? [['services', l(`Services (${services.length})`, `Услуги (${services.length})`, `სერვისები (${services.length})`)] as [AdminTab, string]]
      : []),
    ...(canModerateChat
      ? [['chat', l(`Chat (${chatFeed.length})`, `Чат (${chatFeed.length})`, `ჩატი (${chatFeed.length})`)] as [AdminTab, string]]
      : []),
    [
      'warnings',
      l(
        `Warnings & Bans (${visibleWarnings.length})`,
        `Преды и баны (${visibleWarnings.length})`,
        `გაფრთხილებები (${visibleWarnings.length})`
      ),
    ],
    ...(isFullAdmin
      ? [
          ['customNfts', l(`Custom NFTs (${pendingNfts.length})`, `NFT (${pendingNfts.length})`, `NFT (${pendingNfts.length})`)] as [AdminTab, string],
          ['scans', l(`Quarantine (${scans.length})`, `Карантин (${scans.length})`, `კარანტინი (${scans.length})`)] as [AdminTab, string],
          ['reports', l(`Reports (${reports.length})`, `Жалобы (${reports.length})`, `საჩივრები (${reports.length})`)] as [AdminTab, string],
        ]
      : []),
    ['audit', l('Audit Log', 'Журнал', 'აუდიტი')],
  ];

  const myRoleBadges: AdminScope[] = isRootOwner ? ['full'] : adminScopes;

  return (
    <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[#7DD3FC]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {isRootOwner
                ? l('Owner Console', 'Панель владельца', 'მფლობელის პანელი')
                : l('Scoped Moderation Console', 'Панель модератора', 'მოდერატორის პანელი')}
            </span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#F1F5F9] mt-1">
            {l('Moderation & Administration', 'Управление и модерация', 'მართვა და მოდერაცია')}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            {l(
              `Every moderator has strictly scoped permissions. 3 warnings automatically ban the violating user.`,
              `У каждого админа своя зона ответственности. После 3 предупреждений нарушитель автоматически получает бан.`,
              `თითოეულ ადმინს აქვს საკუთარი ზონა. 3 გაფრთხილების შემდეგ მომხმარებელი ავტომატურად იბლოკება.`
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {myRoleBadges.map((s) => (
            <span
              key={s}
              className="px-3 py-1.5 rounded-lg border border-[#7DD3FC]/40 bg-[#7DD3FC]/15 text-[#7DD3FC] text-xs font-medium"
            >
              {isRootOwner && s === 'full' ? l('Owner (All Roles)', 'Владелец (все роли)', 'მფლობელი') : ROLE_LABELS[s][language]}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
              tab === id ? 'bg-[#0284C7] text-white' : 'bg-[#101218] text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW (Full Admin / Owner) */}
      {tab === 'overview' && isFullAdmin && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="vc-surface rounded-xl p-5">
              <div className="text-xs text-[#94A3B8]">{l('Total Warnings Issued', 'Выдано предупреждений', 'გაცემული გაფრთხილებები')}</div>
              <div className="font-mono text-2xl font-semibold text-amber-300 mt-2 tabular-nums">{warnings.length}</div>
            </div>
            <div className="vc-surface rounded-xl p-5">
              <div className="text-xs text-[#94A3B8]">{l('Banned Accounts', 'Заблокировано аккаунтов', 'დაბლოკილი ანგარიშები')}</div>
              <div className="font-mono text-2xl font-semibold text-[#7DD3FC] mt-2 tabular-nums">{bannedUsers.length}</div>
            </div>
            <div className="vc-surface rounded-xl p-5">
              <div className="text-xs text-[#94A3B8]">{l('Assigned Admins', 'Назначено админов', 'დანიშნული ადმინები')}</div>
              <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">{adminMarkers.size}</div>
            </div>
            <div className="vc-surface rounded-xl p-5">
              <div className="text-xs text-[#94A3B8]">{l('Recorded Fee Volume (Test)', 'Комиссии (тест)', 'საკომისიო (ტესტი)')}</div>
              <div className="font-mono text-2xl font-semibold text-[#F1F5F9] mt-2 tabular-nums">${platformRevenue.toFixed(2)}</div>
            </div>
          </div>

          <div className="vc-surface rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9] mb-5">
              {l('Platform Activity Snapshot', 'Сводка активности площадки', 'პლატფორმის აქტივობა')}
            </h2>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#151922', borderColor: 'rgba(255,255,255,0.12)', borderRadius: 8 }}
                    labelStyle={{ color: '#F1F5F9' }}
                  />
                  <Bar dataKey="value" fill="#7DD3FC" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* MANAGE ADMINS (Strictly Root Owner) */}
      {tab === 'admins' && isRootOwner && (
        <div className="space-y-6">
          <div className="vc-surface rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
                {l('Owner Role Assignment', 'Назначение ролей администраторам', 'ადმინების როლების მინიჭება')}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-1">
                {l(
                  `Root owner: ${ADMIN_BOOTSTRAP_EMAIL}. Assign separate permissions for Sales, Services, Chat, or Full Admin.`,
                  `Владелец: ${ADMIN_BOOTSTRAP_EMAIL}. Выдавайте каждому свою админку: Продажи, Услуги, Общий чат или Полный доступ.`,
                  `მფლობელი: ${ADMIN_BOOTSTRAP_EMAIL}. მიანიჭეთ თითოეულს საკუთარი როლი.`
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SCOPE_OPTIONS.map((scope) => (
                <div key={scope} className="rounded-xl bg-[#0E1116] border border-white/[0.08] p-3.5 space-y-1">
                  <div className="text-xs font-semibold text-[#F1F5F9]">{ROLE_LABELS[scope][language]}</div>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">{ROLE_DESC[scope][language]}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col md:flex-row gap-2.5 pt-2">
              <input
                value={manualAdminUid}
                onChange={(e) => setManualAdminUid(e.target.value)}
                placeholder={l('Enter user UID...', 'Введите UID пользователя...', 'შეიყვანეთ UID...')}
                className="flex-1 px-3.5 py-2.5 text-xs bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
              <div className="flex flex-wrap gap-1.5">
                {SCOPE_OPTIONS.map((s) => {
                  const active = manualScopes.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setManualScopes((prev) =>
                          prev.includes(s)
                            ? prev.filter((x) => x !== s)
                            : s === 'full'
                            ? ['full']
                            : [...prev.filter((x) => x !== 'full'), s]
                        )
                      }
                      className={`px-3 py-2 text-[11px] rounded-lg border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/60 text-[#F1F5F9]'
                          : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8]'
                      }`}
                    >
                      {ROLE_LABELS[s][language]}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={!manualAdminUid.trim() || manualScopes.length === 0}
                onClick={() => void setAdminScopes(manualAdminUid, manualScopes)}
                className="px-4 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                {l('Assign', 'Назначить', 'მინიჭება')}
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-xl bg-[#101218]">
            {developers.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#94A3B8]">
                {l('No registered members found yet.', 'Участники ещё не зарегистрированы.', 'მომხმარებლები ჯერ არ არის.')}
              </div>
            ) : (
              developers.map((dev) => {
                const assigned = adminMarkers.get(dev.uid) || [];
                const isSelfOwner = dev.uid === user.uid;
                const wCount = dev.warningsCount || 0;
                return (
                  <div key={dev.uid} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#F1F5F9]">{dev.displayName}</span>
                        <span className="text-xs text-[#94A3B8]">@{dev.username}</span>
                        {dev.isBanned && (
                          <span className="px-2 py-0.5 rounded bg-[#7DD3FC]/20 border border-[#7DD3FC]/40 text-[10px] font-mono text-[#7DD3FC]">
                            {l('BANNED', 'БАН', 'დაბლოკილი')}
                          </span>
                        )}
                        {wCount > 0 && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-[10px] font-mono text-amber-300">
                            {wCount}/{MAX_WARNINGS_BEFORE_BAN}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-[#94A3B8] truncate mt-0.5">UID: {dev.uid}</div>
                    </div>

                    {isSelfOwner ? (
                      <span className="px-3 py-1 rounded border border-[#7DD3FC]/40 bg-[#7DD3FC]/15 text-[#7DD3FC] text-xs font-medium self-start lg:self-auto">
                        {l('Root Owner', 'Владелец', 'მფლობელი')}
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {SCOPE_OPTIONS.map((scope) => {
                          const active = assigned.includes(scope);
                          return (
                            <button
                              key={scope}
                              type="button"
                              onClick={() => toggleUserScope(dev.uid, scope)}
                              className={`px-3 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[#7DD3FC]/20 border-[#7DD3FC]/60 text-[#F1F5F9]'
                                  : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                              }`}
                            >
                              {active ? '✓ ' : ''}
                              {ROLE_LABELS[scope][language]}
                            </button>
                          );
                        })}
                        {assigned.length > 0 && (
                          <button
                            type="button"
                            onClick={() => void revokeAdmin(dev.uid)}
                            className="px-3 py-1.5 text-[11px] bg-[#0E1116] text-[#7DD3FC] border border-[#7DD3FC]/35 rounded-md inline-flex items-center gap-1 cursor-pointer hover:bg-[#7DD3FC]/15"
                          >
                            <UserMinus className="w-3 h-3" />
                            {l('Revoke All', 'Снять все', 'ყველას მოხსნა')}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SALES ADMIN TAB */}
      {tab === 'sales' && canModerateSales && (
        <div className="space-y-4">
          <div className="vc-surface rounded-xl p-4 text-xs text-[#94A3B8] flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#7DD3FC] shrink-0" />
            <span>
              {l(
                'Sales Admin Queue: Remove any software violating laws or marketplace rules and issue a warning. 3 warnings automatically ban the seller.',
                'Зона админа продаж: проверяйте товары на законность. Удаляйте нарушающие товары и выдавайте предупреждение — после 3 предов продавец получает автобан.',
                'გაყიდვების ადმინის ზონა: წაშალეთ არალეგალური პროდუქტები და მიეცით გაფრთხილება (3-ზე ავტობანი).'
              )}
            </span>
          </div>

          {software.length === 0 ? (
            <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
              {l('No software listings submitted yet.', 'Товары ещё не добавлены.', 'პროგრამები ჯერ არ არის.')}
            </div>
          ) : (
            software.map((sw) => {
              const sellerProf = devMap.get(sw.sellerId);
              const sellerWarns = sellerProf?.warningsCount || 0;
              return (
                <div
                  key={sw.id}
                  className="vc-surface rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span className="font-mono uppercase text-[#7DD3FC]">{sw.status}</span>
                      <span>· {sw.category}</span>
                      <span>· {formatCurrency(sw.price)}</span>
                      <span>· {sw.sellerName}</span>
                      {sellerWarns > 0 && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[10px]">
                          {l('Warnings', 'Преды', 'გაფრთხილებები')}: {sellerWarns}/{MAX_WARNINGS_BEFORE_BAN}
                        </span>
                      )}
                      {sellerProf?.isBanned && (
                        <span className="px-2 py-0.5 rounded bg-[#7DD3FC]/20 text-[#7DD3FC] font-mono text-[10px]">
                          {l('BANNED', 'БАН', 'ბანი')}
                        </span>
                      )}
                    </div>
                    <div className="text-base font-semibold text-[#F1F5F9]">{sw.title}</div>
                    <p className="text-xs text-[#94A3B8] line-clamp-2">{sw.shortDescription}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {sw.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() => void approveSoftware(sw.id, 'published')}
                        className="px-3.5 py-2 text-xs bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 rounded-lg cursor-pointer"
                      >
                        {l('Publish', 'Одобрить', 'გამოქვეყნება')}
                      </button>
                    )}
                    {sw.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => void approveSoftware(sw.id, 'rejected')}
                        className="px-3.5 py-2 text-xs bg-[#151922] text-[#94A3B8] border border-white/[0.1] rounded-lg cursor-pointer"
                      >
                        {l('Reject', 'Отклонить', 'უარყოფა')}
                      </button>
                    )}
                    {sw.sellerId !== user.uid && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenModerationModal({
                            scope: 'sales',
                            contentType: 'software',
                            contentId: sw.id,
                            contentTitle: sw.title,
                            contentExcerpt: sw.shortDescription.slice(0, 220),
                            targetUid: sw.sellerId,
                            targetName: sw.sellerName,
                            currentWarnings: sellerWarns,
                            currentlyBanned: Boolean(sellerProf?.isBanned),
                          })
                        }
                        className="px-3.5 py-2 text-xs font-medium bg-[#7DD3FC]/20 text-[#7DD3FC] border border-[#7DD3FC]/45 hover:bg-[#7DD3FC]/30 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {l('Delete & Warn', 'Удалить и пред', 'წაშლა და გაფრთხილება')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SERVICES ADMIN TAB */}
      {tab === 'services' && canModerateServices && (
        <div className="space-y-4">
          <div className="vc-surface rounded-xl p-4 text-xs text-[#94A3B8] flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#7DD3FC] shrink-0" />
            <span>
              {l(
                'Services Admin Queue: Remove illegal or prohibited services and issue a warning. 3 warnings automatically ban the provider.',
                'Зона админа услуг: удаляйте незаконные услуги и выдавайте предупреждение — после 3 предов исполнитель получает автобан.',
                'სერვისების ადმინის ზონა: წაშალეთ არალეგალური სერვისები და მიეცით გაფრთხილება (3-ზე ავტობანი).'
              )}
            </span>
          </div>

          {services.length === 0 ? (
            <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
              {l('No services listed yet.', 'Услуги ещё не опубликованы.', 'სერვისები ჯერ არ არის.')}
            </div>
          ) : (
            services.map((svc) => {
              const sellerProf = devMap.get(svc.sellerId);
              const sellerWarns = sellerProf?.warningsCount || 0;
              return (
                <div
                  key={svc.id}
                  className="vc-surface rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                      <span className="text-[#7DD3FC]">{svc.category}</span>
                      <span>· {formatCurrency(svc.price)}</span>
                      <span>· {svc.sellerName}</span>
                      <span>· {svc.status}</span>
                      {sellerWarns > 0 && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[10px]">
                          {l('Warnings', 'Преды', 'გაფრთხილებები')}: {sellerWarns}/{MAX_WARNINGS_BEFORE_BAN}
                        </span>
                      )}
                      {sellerProf?.isBanned && (
                        <span className="px-2 py-0.5 rounded bg-[#7DD3FC]/20 text-[#7DD3FC] font-mono text-[10px]">
                          {l('BANNED', 'БАН', 'ბანი')}
                        </span>
                      )}
                    </div>
                    <div className="text-base font-semibold text-[#F1F5F9]">{svc.title}</div>
                    <p className="text-xs text-[#94A3B8] line-clamp-2">{svc.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void removeServiceQuiet(svc.id)}
                      className="px-3.5 py-2 text-xs bg-[#151922] text-[#94A3B8] border border-white/[0.1] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {l('Remove', 'Удалить', 'წაშლა')}
                    </button>
                    {svc.sellerId !== user.uid && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenModerationModal({
                            scope: 'services',
                            contentType: 'service',
                            contentId: svc.id,
                            contentTitle: svc.title,
                            contentExcerpt: svc.description.slice(0, 220),
                            targetUid: svc.sellerId,
                            targetName: svc.sellerName,
                            currentWarnings: sellerWarns,
                            currentlyBanned: Boolean(sellerProf?.isBanned),
                          })
                        }
                        className="px-3.5 py-2 text-xs font-medium bg-[#7DD3FC]/20 text-[#7DD3FC] border border-[#7DD3FC]/45 hover:bg-[#7DD3FC]/30 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {l('Delete & Warn', 'Удалить и пред', 'წაშლა და გაფრთხილება')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* CHAT ADMIN TAB */}
      {tab === 'chat' && canModerateChat && (
        <div className="space-y-4">
          <div className="vc-surface rounded-xl p-4 text-xs text-[#94A3B8] flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#7DD3FC] shrink-0" />
            <span>
              {l(
                'Global Chat Admin Queue: Live feed of all rooms. Delete profanity, insults, or threats and warn authors (auto-ban at 3 warnings).',
                'Зона админа общего чата: живая лента всех комнат. Удаляйте мат, ругательства и угрозы и выдавайте предупреждение — после 3 предов автобан.',
                'საერთო ჩატის ადმინის ზონა: წაშალეთ უცენზურო ლექსიკა და მუქარა (3-ზე ავტობანი).'
              )}
            </span>
          </div>

          {chatFeed.length === 0 ? (
            <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
              {l('No messages in global chat yet.', 'В общем чате пока нет сообщений.', 'ჩატში შეტყობინებები არ არის.')}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-xl bg-[#101218]">
              {chatFeed.map((msg) => {
                const authorProf = devMap.get(msg.authorId);
                const authorWarns = authorProf?.warningsCount || 0;
                return (
                  <div
                    key={msg.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                        <span className="font-semibold text-[#F1F5F9]">{msg.authorName}</span>
                        <span className="font-mono text-[10px] text-[#7DD3FC]">{msg.room}</span>
                        {authorWarns > 0 && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[10px]">
                            {authorWarns}/{MAX_WARNINGS_BEFORE_BAN}
                          </span>
                        )}
                        {authorProf?.isBanned && (
                          <span className="px-2 py-0.5 rounded bg-[#7DD3FC]/20 text-[#7DD3FC] font-mono text-[10px]">
                            {l('BANNED', 'БАН', 'ბანი')}
                          </span>
                        )}
                        <span className="font-mono text-[10px]">
                          {msg.createdAt.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                      <p className="text-sm text-[#F1F5F9] whitespace-pre-wrap break-words">{msg.body}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void deleteChatQuiet(msg.id)}
                        className="px-3 py-1.5 text-xs bg-[#151922] text-[#94A3B8] border border-white/[0.1] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {l('Delete', 'Удалить', 'წაშლა')}
                      </button>
                      {msg.authorId !== user.uid && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenModerationModal({
                              scope: 'chat',
                              contentType: 'chat_message',
                              contentId: msg.id,
                              contentTitle: `[${msg.room}] ${msg.authorName}`,
                              contentExcerpt: msg.body.slice(0, 220),
                              targetUid: msg.authorId,
                              targetName: msg.authorName,
                              currentWarnings: authorWarns,
                              currentlyBanned: Boolean(authorProf?.isBanned),
                            })
                          }
                          className="px-3 py-1.5 text-xs font-medium bg-[#7DD3FC]/20 text-[#7DD3FC] border border-[#7DD3FC]/45 hover:bg-[#7DD3FC]/30 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          {l('Delete & Warn', 'Удалить и пред', 'წაშლა და გაფრთხილება')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* WARNINGS & BANS TAB */}
      {tab === 'warnings' && (
        <div className="space-y-6">
          {isFullAdmin && bannedUsers.length > 0 && (
            <div className="vc-surface rounded-xl p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#F1F5F9] inline-flex items-center gap-2">
                <Ban className="w-4 h-4 text-[#7DD3FC]" />
                {l(`Banned Accounts (${bannedUsers.length})`, `Заблокированные аккаунты (${bannedUsers.length})`, `დაბლოკილი ანგარიშები (${bannedUsers.length})`)}
              </h2>
              <div className="divide-y divide-white/[0.06]">
                {bannedUsers.map((bu) => (
                  <div key={bu.uid} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F1F5F9]">
                        {bu.displayName}{' '}
                        <span className="font-mono text-xs text-[#7DD3FC]">
                          ({bu.warningsCount || 3}/{MAX_WARNINGS_BEFORE_BAN})
                        </span>
                      </div>
                      {bu.banReason && (
                        <div className="text-xs text-[#94A3B8] mt-0.5">{bu.banReason}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void onUnbanAndResetWarnings(bu.uid, bu.displayName)}
                      className="px-3.5 py-1.5 text-xs bg-emerald-600/20 text-emerald-300 border border-emerald-500/35 rounded-lg inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {l('Unban & Reset', 'Разбанить и сбросить преды', 'ბანის მოხსნა')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-xl bg-[#101218]">
            {visibleWarnings.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#94A3B8]">
                {l('No warnings issued yet.', 'Предупреждения пока не выдавались.', 'გაფრთხილებები ჯერ არ არის.')}
              </div>
            ) : (
              visibleWarnings.map((w) => (
                <div key={w.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-[#151922] border border-white/[0.08] text-[#F1F5F9] font-medium">
                        {ROLE_LABELS[w.scope][language]}
                      </span>
                      <span className="font-semibold text-[#F1F5F9]">{w.targetName}</span>
                      <span
                        className={`font-mono px-2 py-0.5 rounded text-[10px] ${
                          w.triggeredBan
                            ? 'bg-[#7DD3FC]/25 text-[#7DD3FC] border border-[#7DD3FC]/40'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                        }`}
                      >
                        {w.strikeNumber}/{MAX_WARNINGS_BEFORE_BAN}
                        {w.triggeredBan ? ` · ${l('AUTO-BAN', 'АВТОБАН', 'ავტობანი')}` : ''}
                      </span>
                      {w.contentDeleted && (
                        <span className="text-[10px] font-mono text-[#94A3B8]">
                          {l('content deleted', 'контент удалён', 'წაშლილია')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#D4D7DE]">{w.reason}</p>
                    {w.contentExcerpt && (
                      <p className="text-[11px] text-[#94A3B8] truncate">{w.contentExcerpt}</p>
                    )}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] font-mono shrink-0 text-right">
                    <div>{w.issuedByEmail}</div>
                    <div>{w.createdAt.slice(0, 16).replace('T', ' ')}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CUSTOM NFTS (Full Admin) */}
      {tab === 'customNfts' && isFullAdmin && (
        <div className="space-y-4">
          {customNfts.length === 0 ? (
            <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
              {l('No user-created NFTs submitted yet.', 'Пользовательские NFT ещё не отправлены.', 'NFT ჯერ არ არის.')}
            </div>
          ) : (
            customNfts.map((nft) => (
              <div key={nft.id} className="vc-surface rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <div
                    className="w-14 h-14 rounded-xl border bg-[#0E1116] flex items-center justify-center shrink-0"
                    style={{ borderColor: `${nft.accentHex}50` }}
                  >
                    <NftGiftIcon iconKey={nft.iconKey as NftGiftIconKey} className="w-7 h-7" color={nft.accentHex} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-[#94A3B8]">
                      {nft.theme} · {nft.rarity} · {nft.maxSupply} · {formatCurrency(nft.price)} · {nft.creatorName}
                    </div>
                    <div className="text-base font-semibold text-[#F1F5F9]">{nft.name}</div>
                    <p className="text-xs text-[#94A3B8]">{nft.description}</p>
                    <div className="text-[11px] font-mono text-[#7DD3FC]">Status: {nft.status}</div>
                  </div>
                </div>
                <div className="flex flex-col sm:items-end gap-2 shrink-0 w-full md:w-64">
                  <input
                    value={rejectNotes[nft.id] || ''}
                    onChange={(e) => setRejectNotes((p) => ({ ...p, [nft.id]: e.target.value }))}
                    placeholder={l('Optional note...', 'Комментарий...', 'კომენტარი...')}
                    className="w-full px-3 py-1.5 text-xs bg-[#0E1116] border border-white/[0.1] rounded-md text-[#F1F5F9]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void reviewCustomNft(nft, 'approved')}
                      className="px-3.5 py-1.5 text-xs bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {l('Approve', 'Одобрить', 'დამტკიცება')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void reviewCustomNft(nft, 'rejected')}
                      className="px-3.5 py-1.5 text-xs bg-[#7DD3FC]/15 text-[#F1F5F9] border border-[#7DD3FC]/40 rounded-md inline-flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      {l('Reject', 'Отклонить', 'უარყოფა')}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SCANS (Full Admin) */}
      {tab === 'scans' && isFullAdmin && (
        <div className="space-y-3">
          {scans.length === 0 ? (
            <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
              {l('No uploaded files pending quarantine review.', 'Нет файлов на проверке.', 'ფაილები არ არის.')}
            </div>
          ) : (
            scans.map((s) => (
              <div key={s.id} className="vc-surface rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#F1F5F9]">{s.fileName}</div>
                  <div className="font-mono text-[11px] text-[#94A3B8] break-all mt-1">SHA-256: {s.sha256}</div>
                  <div className="text-xs text-[#94A3B8] mt-1">Status: {s.scanStatus.replace(/_/g, ' ')}</div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button type="button" onClick={() => void updateScanStatus(s.id, 'verified_clean')} className="px-3.5 py-1.5 text-xs bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 rounded-md cursor-pointer">
                    {l('Mark Clean', 'Чистый', 'სუფთა')}
                  </button>
                  <button type="button" onClick={() => void updateScanStatus(s.id, 'rejected')} className="px-3.5 py-1.5 text-xs bg-[#7DD3FC]/15 text-[#F1F5F9] border border-[#7DD3FC]/40 rounded-md cursor-pointer">
                    {l('Reject', 'Отклонить', 'უარყოფა')}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* REPORTS (Full Admin) */}
      {tab === 'reports' && isFullAdmin && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="vc-surface rounded-xl py-12 text-center text-sm text-[#94A3B8]">
              {l('No abuse or copyright complaints submitted.', 'Жалоб пока нет.', 'საჩივრები არ არის.')}
            </div>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="vc-surface rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                  <span>{r.targetType} · {r.category} · {r.status}</span>
                  <span>{r.createdAt.slice(0, 10)}</span>
                </div>
                <div className="text-sm font-semibold text-[#F1F5F9]">{r.targetRef}</div>
                <p className="text-xs text-[#94A3B8]">{r.details}</p>
                {r.status === 'open' && (
                  <div className="flex gap-2 pt-2">
                    <button type="button" onClick={() => void resolveReport(r.id, 'resolved')} className="px-3.5 py-1.5 text-xs bg-[#0284C7] text-white rounded-md cursor-pointer">
                      {l('Resolve', 'Решить', 'გადაწყვეტა')}
                    </button>
                    <button type="button" onClick={() => void resolveReport(r.id, 'dismissed')} className="px-3.5 py-1.5 text-xs bg-[#151922] border border-white/[0.1] text-[#94A3B8] rounded-md cursor-pointer">
                      {l('Dismiss', 'Отклонить', 'უარყოფა')}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* AUDIT LOG */}
      {tab === 'audit' && (
        <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-xl bg-[#101218]">
          {auditLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#94A3B8]">
              {l('No administrative actions recorded yet.', 'Действий пока не зафиксировано.', 'ჩანაწერები არ არის.')}
            </div>
          ) : (
            auditLogs.map((entry) => (
              <div key={entry.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div className="min-w-0">
                  <span className="font-mono text-[#F1F5F9]">{entry.action}</span>
                  <span className="text-[#94A3B8]"> · {entry.target} · {entry.actorEmail}</span>
                  {entry.note && <div className="text-[11px] text-[#94A3B8] mt-0.5 truncate">{entry.note}</div>}
                </div>
                <span className="text-[#94A3B8] tabular-nums shrink-0">{entry.createdAt.slice(0, 10)}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
