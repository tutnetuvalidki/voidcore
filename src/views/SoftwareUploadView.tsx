import { useState } from 'react';
import { Upload, ShieldCheck, AlertTriangle, Code2, DollarSign, Package, X } from 'lucide-react';
import { doc, setDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { SOFTWARE_CATEGORIES } from '../data/seedData';
import {
  slugifyTitle,
  formatBytes,
  isSafeExternalUrl,
  inspectUploadMetadata,
  type DistributionMode,
} from '../utils/voidcoreLogic';
import type { SoftwareCategory, SoftwareProduct, PageRoute } from '../types';

interface SoftwareUploadViewProps {
  user: { uid: string; email: string | null } | null;
  displayName: string;
  onAddSoftware: (item: SoftwareProduct) => void;
  onNavigate: (route: PageRoute, param?: string) => void;
  onNotify: (msg: string) => void;
}

const COMMERCIAL_LICENSES = [
  'Commercial Single-Seat',
  'Commercial Team License',
  'Commercial Enterprise',
  'Proprietary EULA',
];

const OSS_LICENSES = [
  'MIT License',
  'Apache-2.0',
  'GPL-3.0',
  'BSD-3-Clause',
  'MPL-2.0',
  'AGPL-3.0',
];

const FREEWARE_LICENSES = [
  'Freeware (Personal Use)',
  'Freeware (Commercial Allowed)',
  'All Rights Reserved (Free)',
];

async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function SoftwareUploadView({
  user,
  displayName,
  onAddSoftware,
  onNavigate,
  onNotify,
}: SoftwareUploadViewProps) {
  const [distributionMode, setDistributionMode] = useState<DistributionMode>('for-sale');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SoftwareCategory>('Developer Tools');
  const [version, setVersion] = useState('1.0.0');
  const [price, setPrice] = useState('19');
  const [license, setLicense] = useState(COMMERCIAL_LICENSES[0]);
  const [platforms, setPlatforms] = useState<string[]>(['Windows', 'Linux']);
  const [externalLink, setExternalLink] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [systemRequirements, setSystemRequirements] = useState('');
  const [installInstructions, setInstallInstructions] = useState('');
  const [usageRules, setUsageRules] = useState('');
  const [tags, setTags] = useState('utility');
  const [legalAttestation, setLegalAttestation] = useState(false);

  const [fileInfo, setFileInfo] = useState<{
    name: string;
    size: number;
    mimeType: string;
    sha256: string;
    allowed: boolean;
    extension: string;
    reason: string;
  } | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center space-y-5">
        <h1 className="font-display text-2xl font-semibold text-[#F1F5F9]">Sign in to Publish Software</h1>
        <p className="text-sm text-[#94A3B8] leading-relaxed">
          Register or sign in to add your own program for sale, publish it as open source, or release it for free — with or without an attached package file.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="px-6 py-2.5 text-sm font-medium text-[#F1F5F9] bg-[#151922] border border-white/[0.12] hover:border-white/25 rounded-lg cursor-pointer"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  const handleModeChange = (next: DistributionMode) => {
    setDistributionMode(next);
    if (next === 'for-sale') {
      setPrice((prev) => (Number(prev) > 0 ? prev : '19'));
      setLicense(COMMERCIAL_LICENSES[0]);
      if (category === 'Open Source') setCategory('Developer Tools');
    } else if (next === 'open-source') {
      setPrice('0');
      setLicense(OSS_LICENSES[0]);
      setCategory('Open Source');
    } else {
      setPrice('0');
      setLicense(FREEWARE_LICENSES[0]);
      if (category === 'Open Source') setCategory('Developer Tools');
    }
  };

  const togglePlatform = (p: string) => {
    setPlatforms((prev) => (prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setInspecting(true);
    try {
      const sha256 = await computeFileSha256(file);
      const payload = {
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        sha256,
      };
      let data: { allowed: boolean; extension: string; reason: string } | null = null;
      if (import.meta.env.VITE_STATIC_HOST !== 'true') {
        try {
          const res = await fetch('/api/files/inspect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
            data = await res.json();
          }
        } catch {
          // Fallback to identical client-side inspection on static hosts
        }
      }
      const verdict = data ?? inspectUploadMetadata(payload);
      setFileInfo({
        name: file.name,
        size: file.size,
        mimeType: payload.mimeType,
        sha256,
        allowed: Boolean(verdict.allowed),
        extension: String(verdict.extension || 'unknown'),
        reason: String(verdict.reason || 'Inspection complete.'),
      });
    } catch {
      onNotify('Failed to inspect file metadata.');
    } finally {
      setInspecting(false);
    }
  };

  const licenseOptions =
    distributionMode === 'for-sale'
      ? COMMERCIAL_LICENSES
      : distributionMode === 'open-source'
      ? OSS_LICENSES
      : FREEWARE_LICENSES;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalAttestation) {
      onNotify('Please confirm you hold legal rights to distribute this software.');
      return;
    }
    if (title.trim().length < 2 || shortDescription.trim().length < 10 || description.trim().length < 20) {
      onNotify('Please fill out title, short summary (10+ chars), and description (20+ chars).');
      return;
    }
    const numericPrice = distributionMode === 'for-sale' ? Number(price) : 0;
    if (distributionMode === 'for-sale' && (!Number.isFinite(numericPrice) || numericPrice <= 0)) {
      onNotify('Enter a price greater than $0 for commercial listings, or choose Open Source / Free.');
      return;
    }
    if (externalLink.trim() && (!isSafeExternalUrl(externalLink) || !externalLink.trim().startsWith('https://'))) {
      onNotify('Repository or release link must start with https://');
      return;
    }
    if (coverUrl.trim() && (!isSafeExternalUrl(coverUrl) || !coverUrl.trim().startsWith('https://'))) {
      onNotify('Optional cover image URL must start with https://');
      return;
    }
    if (fileInfo && !fileInfo.allowed) {
      onNotify('Remove or replace the blocked file before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const clampedPrice = Math.max(0, Math.min(50000, Math.round(numericPrice * 100) / 100));
      const slug = `${slugifyTitle(title)}-${Date.now().toString(36)}`;
      const modeTag =
        distributionMode === 'for-sale' ? 'for-sale' : distributionMode === 'open-source' ? 'open-source' : 'freeware';
      const parsedTags = Array.from(
        new Set([
          modeTag,
          ...tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        ])
      ).slice(0, 10);

      const safeSellerName = (displayName || user.email?.split('@')[0] || 'Developer').slice(0, 64);
      const safeTitle = title.trim().slice(0, 100);
      const safeShort = shortDescription.trim().slice(0, 220);
      const safeDesc = description.trim().slice(0, 6000);
      const safeVersion = version.trim().slice(0, 32) || '1.0.0';
      const safeLicense = license.trim().slice(0, 64) || licenseOptions[0];
      const safeSys = systemRequirements.trim().slice(0, 1000);
      const safeInstall = installInstructions.trim().slice(0, 2000);
      const safeUsage = usageRules.trim().slice(0, 1500);
      const safeCover = coverUrl.trim().slice(0, 500);
      const safeLink = externalLink.trim().slice(0, 500);
      const safeSha = fileInfo?.sha256 || '';

      await setDoc(doc(db, 'software', slug), {
        title: safeTitle,
        slug,
        category,
        shortDescription: safeShort,
        description: safeDesc,
        version: safeVersion,
        platforms,
        systemRequirements: safeSys,
        price: clampedPrice,
        currency: 'USD',
        license: safeLicense,
        changelog: '',
        installInstructions: safeInstall,
        usageRules: safeUsage,
        coverUrl: safeCover,
        downloadUrl: safeLink,
        sha256: safeSha,
        scanStatus: 'pending_review',
        status: 'pending',
        sellerId: user.uid,
        sellerName: safeSellerName,
        ratingAvg: 0,
        ratingCount: 0,
        viewsCount: 0,
        downloadsCount: 0,
        tags: parsedTags,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (fileInfo) {
        await addDoc(collection(db, 'fileScans'), {
          uploaderId: user.uid,
          softwareId: slug,
          fileName: fileInfo.name.slice(0, 180),
          extension: fileInfo.extension.slice(0, 20),
          mimeType: fileInfo.mimeType.slice(0, 120),
          sizeBytes: fileInfo.size,
          sha256: fileInfo.sha256,
          scanStatus: fileInfo.allowed ? 'pending_manual_review' : 'blocked_extension',
          notes: fileInfo.reason.slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const nowIso = new Date().toISOString();
      onAddSoftware({
        id: slug,
        title: safeTitle,
        slug,
        category,
        shortDescription: safeShort,
        description: safeDesc,
        version: safeVersion,
        platforms,
        systemRequirements: safeSys,
        price: clampedPrice,
        currency: 'USD',
        license: safeLicense,
        changelog: '',
        installInstructions: safeInstall,
        usageRules: safeUsage,
        coverUrl: safeCover,
        downloadUrl: safeLink,
        sha256: safeSha,
        scanStatus: 'pending_review',
        status: 'pending',
        sellerId: user.uid,
        sellerName: safeSellerName,
        ratingAvg: 0,
        ratingCount: 0,
        viewsCount: 0,
        downloadsCount: 0,
        tags: parsedTags,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      onNotify('Program added and queued for review. You can view it immediately in your catalog and Seller Studio.');
      onNavigate('marketplace');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'software');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
      <h1 className="font-display text-3xl font-semibold text-[#F1F5F9] tracking-tight">Publish Software</h1>
      <p className="text-sm text-[#94A3B8] mt-2 mb-8">
        Choose how to distribute your program: commercial sale, open source, or free release. Attaching a package file is optional.
      </p>

      <form onSubmit={handleSubmit} className="vc-surface rounded-xl p-6 md:p-8 space-y-6">
        {/* 3-Mode Distribution Selector */}
        <div>
          <span className="block text-xs font-medium text-[#94A3B8] mb-2.5">Distribution Mode</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'for-sale' as const,
                  label: 'For Sale',
                  desc: 'Commercial license (8% fee)',
                  icon: DollarSign,
                },
                {
                  id: 'open-source' as const,
                  label: 'Open Source',
                  desc: 'Free with OSS license & repo',
                  icon: Code2,
                },
                {
                  id: 'free' as const,
                  label: 'Free Release',
                  desc: 'No sale, closed or personal',
                  icon: Package,
                },
              ] as const
            ).map(({ id, label, desc, icon: Icon }) => {
              const active = distributionMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleModeChange(id)}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7DD3FC]/15 border-[#7DD3FC] text-[#F1F5F9]'
                      : 'bg-[#0E1116] border-white/[0.08] text-[#94A3B8] hover:border-white/25 hover:text-[#F1F5F9]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#7DD3FC]' : 'text-[#94A3B8]'}`} />
                    <span>{label}</span>
                  </div>
                  <p className="text-xs text-[#94A3B8] mt-1">{desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="up-title" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Software Name</label>
            <input
              id="up-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. VoidSync CLI"
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]/60"
            />
          </div>
          <div>
            <label htmlFor="up-cat" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Category</label>
            <select
              id="up-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as SoftwareCategory)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            >
              {SOFTWARE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label htmlFor="up-ver" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Version</label>
            <input
              id="up-ver"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] font-mono"
            />
          </div>
          <div>
            <label htmlFor="up-price" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              {distributionMode === 'for-sale' ? 'Price (USD)' : 'Price'}
            </label>
            {distributionMode === 'for-sale' ? (
              <input
                id="up-price"
                type="number"
                min="0.01"
                max="50000"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] font-mono"
              />
            ) : (
              <div className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116]/60 border border-white/[0.06] rounded-lg text-[#94A3B8] font-mono">
                $0 (Free)
              </div>
            )}
          </div>
          <div>
            <label htmlFor="up-lic" className="block text-xs font-medium text-[#94A3B8] mb-1.5">License</label>
            <select
              id="up-lic"
              value={license}
              onChange={(e) => setLicense(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            >
              {licenseOptions.map((lic) => (
                <option key={lic} value={lic}>{lic}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[#94A3B8] mb-2">Supported Platforms</span>
          <div className="flex flex-wrap gap-2">
            {['Windows', 'Linux', 'macOS', 'Android', 'Web'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => togglePlatform(p)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                  platforms.includes(p)
                    ? 'bg-[#7DD3FC]/20 border-[#7DD3FC] text-[#F1F5F9]'
                    : 'bg-[#0E1116] border-white/[0.1] text-[#94A3B8]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="up-link" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              {distributionMode === 'open-source' ? 'Source Repository URL (optional)' : 'External Release / Docs URL (optional)'}
            </label>
            <input
              id="up-link"
              type="url"
              value={externalLink}
              onChange={(e) => setExternalLink(e.target.value)}
              placeholder="https://github.com/username/repo"
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]/60"
            />
          </div>
          <div>
            <label htmlFor="up-cover" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Cover Image URL (optional)
            </label>
            <input
              id="up-cover"
              type="url"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]/60"
            />
          </div>
        </div>

        <div>
          <label htmlFor="up-short" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Short Summary</label>
          <input
            id="up-short"
            required
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Concise one-line overview (minimum 10 characters)"
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]/60"
          />
        </div>

        <div>
          <label htmlFor="up-desc" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Full Description</label>
          <textarea
            id="up-desc"
            required
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe features, architecture, and intended usage (minimum 20 characters)"
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]/60"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label htmlFor="up-sys" className="block text-xs font-medium text-[#94A3B8] mb-1.5">System Requirements (optional)</label>
            <input
              id="up-sys"
              value={systemRequirements}
              onChange={(e) => setSystemRequirements(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <div>
            <label htmlFor="up-tags" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Tags (comma separated)</label>
            <input
              id="up-tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="up-inst" className="block text-xs font-medium text-[#94A3B8] mb-1.5">Installation & Usage Rules (optional)</label>
          <textarea
            id="up-inst"
            rows={2}
            value={installInstructions}
            onChange={(e) => setInstallInstructions(e.target.value)}
            placeholder="Install or build instructions"
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]/60 mb-3"
          />
          <input
            value={usageRules}
            onChange={(e) => setUsageRules(e.target.value)}
            placeholder="License restrictions or authorized usage rules"
            aria-label="Usage rules"
            className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder:text-[#94A3B8]/60"
          />
        </div>

        {/* Optional File SHA-256 Inspection */}
        <div className="p-5 rounded-xl bg-[#0E1116] border border-white/[0.1] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F1F5F9]">
              <Upload className="w-4 h-4 text-[#7DD3FC]" />
              <span>Attach Package File (Optional)</span>
            </div>
            {fileInfo && (
              <button
                type="button"
                onClick={() => setFileInfo(null)}
                className="text-xs text-[#94A3B8] hover:text-[#F1F5F9] inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
          <p className="text-xs text-[#94A3B8]">
            You can publish without attaching a file (for example with a source repository URL or listing details only). If you attach a package (`.zip`, `.tar.gz`, `.dmg`, `.deb`, `.rpm`, `.apk`, `.vsix`, `.py`, `.ts`, `.rs`, `.go`, `.pdf`), it is hashed locally with SHA-256 and checked server-side. Executables (`.exe`, `.bat`, `.ps1`, `.scr`) are blocked automatically.
          </p>
          <input
            type="file"
            onChange={handleFileChange}
            className="block w-full text-xs text-[#94A3B8] file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:bg-[#151922] file:text-[#F1F5F9] file:text-xs file:font-medium hover:file:bg-[#1f2432] cursor-pointer"
          />
          {inspecting && <p className="text-xs text-[#94A3B8]">Computing SHA-256 digest and inspecting metadata...</p>}
          {fileInfo && (
            <div
              className={`p-3.5 rounded-lg border text-xs space-y-1 ${
                fileInfo.allowed
                  ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-200'
                  : 'border-[#7DD3FC]/40 bg-[#7DD3FC]/10 text-[#F1F5F9]'
              }`}
            >
              <div className="flex items-center gap-2 font-medium">
                {fileInfo.allowed ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#7DD3FC]" />
                )}
                <span>
                  {fileInfo.name} ({formatBytes(fileInfo.size)})
                </span>
              </div>
              <div className="font-mono text-[11px] break-all opacity-80">SHA-256: {fileInfo.sha256}</div>
              <div>{fileInfo.reason}</div>
            </div>
          )}
        </div>

        <label className="flex items-start gap-3 text-xs text-[#94A3B8] cursor-pointer">
          <input
            type="checkbox"
            checked={legalAttestation}
            onChange={(e) => setLegalAttestation(e.target.checked)}
            className="mt-0.5 accent-[#7DD3FC]"
          />
          <span>
            I confirm this submission contains strictly legal software that I own or am licensed to distribute, and contains no malware, stealers, keyloggers, pirated builds, or stolen code.
          </span>
        </label>

        {distributionMode === 'for-sale' && (
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            Commercial listings use a transparent 8% platform fee. Live payment gateway processing is not yet attached, so paid orders are stored in test mode without charging cards.
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting
            ? 'Submitting...'
            : distributionMode === 'for-sale'
            ? 'Submit for Sale'
            : distributionMode === 'open-source'
            ? 'Publish Open Source'
            : 'Publish Free Release'}
        </button>
      </form>
    </div>
  );
}
