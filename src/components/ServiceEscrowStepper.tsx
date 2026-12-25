import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck, Star } from 'lucide-react';
import { PLATFORM_COPY } from '../data/platformI18n';
import {
  getAllowedNextStatuses,
  getEscrowStepIndex,
  SERVICE_ESCROW_STEPS,
} from '../utils/platformLogic';
import type { Language, ServiceOrderRecord, ServiceOrderStatus } from '../types';

interface ServiceEscrowStepperProps {
  language: Language;
  order: ServiceOrderRecord;
  role: 'buyer' | 'seller' | 'admin';
  hasReviewed?: boolean;
  onUpdateStatus: (orderId: string, status: ServiceOrderStatus, disputeReason?: string) => Promise<void>;
  onSubmitReview?: (order: ServiceOrderRecord, rating: number, comment: string) => Promise<void>;
}

export function ServiceEscrowStepper({
  language,
  order,
  role,
  hasReviewed = false,
  onUpdateStatus,
  onSubmitReview,
}: ServiceEscrowStepperProps) {
  const c = PLATFORM_COPY[language];
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const stepIndex = getEscrowStepIndex(order.status);
  const allowed = getAllowedNextStatuses(order, role);

  const triggerStatus = async (status: ServiceOrderStatus, reason?: string) => {
    setBusy(true);
    try {
      await onUpdateStatus(order.id, status, reason);
      setShowDisputeForm(false);
      setDisputeReason('');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitReview) return;
    setBusy(true);
    try {
      await onSubmitReview(order, rating, comment.trim());
      setComment('');
    } finally {
      setBusy(false);
    }
  };

  const actionMeta = (next: ServiceOrderStatus): { label: string; style: string } => {
    if (next === 'accepted') return { label: c.actionAccept, style: 'bg-emerald-600/20 text-emerald-300 border-emerald-500/35' };
    if (next === 'in_progress') {
      return {
        label: order.status === 'disputed' ? c.actionAdminResume : c.actionStartWork,
        style: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
      };
    }
    if (next === 'in_review') return { label: c.actionSendReview, style: 'bg-amber-500/15 text-amber-200 border-amber-400/35' };
    if (next === 'completed') {
      return {
        label: role === 'admin' ? c.actionAdminResolveComplete : c.actionApproveComplete,
        style: 'bg-[#0284C7] text-white border-[#7DD3FC]',
      };
    }
    if (next === 'disputed') return { label: c.actionOpenDispute, style: 'bg-amber-600/15 text-amber-300 border-amber-500/35' };
    return {
      label: role === 'admin' ? c.actionAdminRefundCancel : c.actionCancel,
      style: 'bg-[#151922] text-[#94A3B8] border-white/[0.1]',
    };
  };

  return (
    <div className="space-y-3 pt-2 border-t border-white/[0.06]">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{c.escrowBadge}</span>
        </span>
        <span
          className={`px-2 py-0.5 rounded font-mono border ${
            order.status === 'disputed'
              ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
              : order.status === 'completed'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                : order.status === 'cancelled'
                  ? 'bg-white/[0.04] text-[#94A3B8] border-white/[0.08]'
                  : 'bg-[#151922] text-[#E6E9F0] border-white/[0.1]'
          }`}
        >
          {c.escrowStatus[order.status]}
        </span>
      </div>

      {/* 4-Step Progress Bar */}
      {order.status !== 'cancelled' && (
        <div className="grid grid-cols-4 gap-1.5">
          {SERVICE_ESCROW_STEPS.map((step, idx) => {
            const active = order.status === 'completed' || (stepIndex >= idx && stepIndex !== -1);
            return (
              <div key={step} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    order.status === 'disputed'
                      ? 'bg-amber-400/60'
                      : active
                        ? 'bg-[#0284C7]'
                        : 'bg-white/[0.08]'
                  }`}
                />
                <div className={`text-[10px] truncate ${active ? 'text-[#E6E9F0]' : 'text-[#94A3B8]/70'}`}>
                  {c.escrowStatus[step]}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dispute Note */}
      {order.status === 'disputed' && order.disputeReason && (
        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{order.disputeReason}</span>
        </div>
      )}

      {/* Action Buttons */}
      {allowed.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {allowed.map((next) => {
            const meta = actionMeta(next);
            return (
              <button
                key={next}
                type="button"
                disabled={busy}
                onClick={() => {
                  if (next === 'disputed') {
                    setShowDisputeForm((v) => !v);
                    return;
                  }
                  void triggerStatus(next);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer disabled:opacity-50 ${meta.style}`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Inline Dispute Reason Form (no window.prompt) */}
      {showDisputeForm && (
        <div className="p-3 rounded-lg bg-[#0E1116] border border-amber-400/30 space-y-2">
          <label className="block text-[11px] text-amber-200">{c.disputePrompt}</label>
          <textarea
            rows={2}
            maxLength={400}
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#101218] border border-white/[0.1] rounded-md text-[#F1F5F9]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDisputeForm(false)}
              className="px-3 py-1 text-[11px] text-[#94A3B8] cursor-pointer"
            >
              {c.actionCancel}
            </button>
            <button
              type="button"
              disabled={busy || disputeReason.trim().length < 4}
              onClick={() => void triggerStatus('disputed', disputeReason.trim())}
              className="px-3 py-1 text-[11px] font-medium bg-amber-500 text-black rounded-md cursor-pointer disabled:opacity-50"
            >
              {c.actionOpenDispute}
            </button>
          </div>
        </div>
      )}

      {/* Verified Client Review Form */}
      {role === 'buyer' && order.status === 'completed' && !hasReviewed && onSubmitReview && (
        <form onSubmit={handleReviewSubmit} className="p-3.5 rounded-lg bg-[#0E1116] border border-emerald-400/25 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {c.leaveReviewTitle}
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="cursor-pointer p-0.5"
                  aria-label={`${n} stars`}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      n <= rating ? 'text-amber-300 fill-amber-300' : 'text-[#94A3B8]/40'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <input
            maxLength={320}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={c.reviewsHeading}
            className="w-full px-3 py-2 text-xs bg-[#101218] border border-white/[0.1] rounded-md text-[#F1F5F9]"
          />
          <button
            type="submit"
            disabled={busy || comment.trim().length < 3}
            className="px-3.5 py-1.5 text-xs font-medium bg-emerald-600/25 border border-emerald-400/40 text-emerald-200 rounded-md cursor-pointer disabled:opacity-50"
          >
            {c.submitReviewBtn}
          </button>
        </form>
      )}
    </div>
  );
}
