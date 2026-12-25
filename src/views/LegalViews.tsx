import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isSafeExternalUrl } from '../utils/voidcoreLogic';
import type { PageRoute } from '../types';

interface LegalViewsProps {
  page: 'terms' | 'privacy' | 'cookies' | 'refund' | 'distribution' | 'acceptable-use' | 'dmca' | 'report' | 'contact';
  user: { uid: string; email: string | null } | null;
  onNavigate: (route: PageRoute) => void;
  onNotify: (msg: string) => void;
}

const LEGAL_COPY: Record<string, { title: string; updated: string; sections: { heading: string; body: string }[] }> = {
  terms: {
    title: 'Terms of Service',
    updated: 'Draft Notice — March 2026',
    sections: [
      {
        heading: '1. Platform Scope',
        body: 'VOIDCORE operates as an international marketplace and technical community strictly for legal software, independent tools, source code, plugins, and documentation.',
      },
      {
        heading: '2. Account Responsibility',
        body: 'You are responsible for maintaining the confidentiality of your credentials and for all activity conducted under your account. Sharing unauthorized access or impersonating verified developers is prohibited.',
      },
      {
        heading: '3. Prohibited Software & Content',
        body: 'Uploading malware, ransomware, credential stealers, keyloggers, unauthorized access tools, cracked commercial builds, pirated software, stolen source code, or personal data dumps results in immediate removal and permanent suspension.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Draft Notice — March 2026',
    sections: [
      {
        heading: '1. Data Separation & Minimization',
        body: 'Public developer profiles exclude email addresses and private account preferences. Private account records are isolated strictly to the account owner and verified administrators.',
      },
      {
        heading: '2. Authentication & Payments',
        body: 'Passwords are never stored directly by VOIDCORE UI code. Bank card details are never collected or stored on VOIDCORE servers.',
      },
      {
        heading: '3. Retention & Audit Logs',
        body: 'Necessary moderation and security audit records are retained solely for legal compliance and abuse prevention.',
      },
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    updated: 'Draft Notice — March 2026',
    sections: [
      {
        heading: 'Essential Storage',
        body: 'VOIDCORE uses local browser storage solely for UI preferences such as language selection (English, Russian, Georgian), search history, and intro animation replay state.',
      },
    ],
  },
  refund: {
    title: 'Refund Policy',
    updated: 'Draft Notice — March 2026',
    sections: [
      {
        heading: 'Test Mode Notice',
        body: 'While no live payment provider is configured, paid orders are recorded in pending test mode with zero monetary charges. Once a payment gateway is linked, refund eligibility windows will align with the operator jurisdiction and consumer protection statutes.',
      },
    ],
  },
  distribution: {
    title: 'Software Distribution Policy',
    updated: 'Draft Notice — March 2026',
    sections: [
      {
        heading: '1. Rights & Licensing Verification',
        body: 'Every seller must hold legal ownership or explicit redistribution rights for every uploaded binary, archive, plugin, or source bundle.',
      },
      {
        heading: '2. Quarantine & Checksums',
        body: 'Uploaded packages generate a SHA-256 hash and remain locked from public download until antivirus scanning or manual moderator review is completed.',
      },
    ],
  },
  'acceptable-use': {
    title: 'Acceptable Use Policy',
    updated: 'Draft Notice — March 2026',
    sections: [
      {
        heading: 'Community & Security Standards',
        body: 'Security tools published on VOIDCORE must be intended solely for authorized defensive auditing, diagnostics, and educational research on systems owned or managed by the user.',
      },
    ],
  },
  dmca: {
    title: 'Copyright & DMCA Notice',
    updated: 'Draft Notice — March 2026',
    sections: [
      {
        heading: 'Submitting an Intellectual Property Complaint',
        body: 'Copyright holders may submit a formal notice identifying the infringed work, the offending VOIDCORE URL or listing ID, proof of ownership, and contact details via the Report Abuse form below.',
      },
    ],
  },
};

export function LegalViews({ page, user, onNavigate, onNotify }: LegalViewsProps) {
  const [targetType, setTargetType] = useState<'software' | 'publication' | 'discussion' | 'user' | 'copyright_dmca'>('software');
  const [targetRef, setTargetRef] = useState('');
  const [category, setCategory] = useState('Malware / Security Threat');
  const [details, setDetails] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (page === 'report') {
    const handleReport = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!user) {
        onNavigate('login');
        return;
      }
      if (!isSafeExternalUrl(evidenceUrl)) {
        onNotify('Evidence URL must begin with https://');
        return;
      }
      if (details.trim().length < 10) {
        onNotify('Please provide at least 10 characters describing the issue.');
        return;
      }
      setSubmitting(true);
      try {
        await addDoc(collection(db, 'reports'), {
          reporterId: user.uid,
          targetType,
          targetRef: targetRef.trim().slice(0, 180),
          category: category.trim().slice(0, 80),
          details: details.trim().slice(0, 3000),
          evidenceUrl: evidenceUrl.trim().slice(0, 400),
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setTargetRef('');
        setDetails('');
        setEvidenceUrl('');
        onNotify('Report submitted to the moderation queue.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'reports');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="max-w-2xl mx-auto px-5 md:px-8 py-12 space-y-6">
        <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">Report Abuse / IP Complaint</h1>
        <p className="text-sm text-[#94A3B8]">
          Report malware, stolen source code, pirated software, personal data leaks, or DMCA copyright infringement.
        </p>
        <form onSubmit={handleReport} className="vc-surface rounded-xl p-6 md:p-8 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rep-type" className="block text-xs text-[#94A3B8] mb-1.5">Target Type</label>
              <select
                id="rep-type"
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as typeof targetType)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                <option value="software">Software Listing</option>
                <option value="publication">Publication</option>
                <option value="discussion">Forum Thread</option>
                <option value="user">User Profile</option>
                <option value="copyright_dmca">Copyright / DMCA</option>
              </select>
            </div>
            <div>
              <label htmlFor="rep-cat" className="block text-xs text-[#94A3B8] mb-1.5">Violation Category</label>
              <select
                id="rep-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              >
                <option>Malware / Security Threat</option>
                <option>Pirated / Unlicensed Software</option>
                <option>Stolen Source Code / DMCA</option>
                <option>Personal Data Exposure</option>
                <option>Harassment / Spam</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="rep-ref" className="block text-xs text-[#94A3B8] mb-1.5">Listing Name or URL Reference</label>
            <input
              id="rep-ref"
              required
              value={targetRef}
              onChange={(e) => setTargetRef(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <div>
            <label htmlFor="rep-ev" className="block text-xs text-[#94A3B8] mb-1.5">Evidence URL (optional, https://)</label>
            <input
              id="rep-ev"
              value={evidenceUrl}
              onChange={(e) => setEvidenceUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <div>
            <label htmlFor="rep-det" className="block text-xs text-[#94A3B8] mb-1.5">Details</label>
            <textarea
              id="rep-det"
              required
              rows={5}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
          >
            {user ? (submitting ? 'Submitting...' : 'Submit Report') : 'Login to Submit Report'}
          </button>
        </form>
      </div>
    );
  }

  if (page === 'contact') {
    return (
      <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-6">
        <h1 className="font-display text-3xl font-semibold text-[#F1F5F9]">Contact VOIDCORE</h1>
        <div className="vc-surface rounded-xl p-6 md:p-8 space-y-4 text-sm text-[#94A3B8] leading-relaxed">
          <p>For legal notices, verified developer requests, and marketplace partnerships, please reach out through your regional compliance contact or submit a formal moderation ticket via the Report Abuse page.</p>
          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="px-5 py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg cursor-pointer"
          >
            Open Compliance / Report Form
          </button>
        </div>
      </div>
    );
  }

  const docData = LEGAL_COPY[page] || LEGAL_COPY.terms;
  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-8">
      <div>
        <div className="text-xs text-[#94A3B8] mb-2">{docData.updated}</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F1F5F9]">{docData.title}</h1>
        <p className="mt-4 p-4 rounded-lg bg-[#101218] border border-white/[0.08] text-xs text-[#94A3B8] leading-relaxed">
          Notice: This template outlines operational policies for VOIDCORE and is not certified legal advice. Adapt and review with qualified legal counsel for the jurisdictions where the platform operates.
        </p>
      </div>
      <div className="space-y-6">
        {docData.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">{sec.heading}</h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
