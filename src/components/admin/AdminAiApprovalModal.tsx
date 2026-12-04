import React, { useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Edit3,
  AlertTriangle,
  RotateCcw,
  Globe,
  X,
} from 'lucide-react';
import { ApprovalRequestProposal } from '../../types/aiAgent';

interface AdminAiApprovalModalProps {
  proposal: ApprovalRequestProposal | null;
  onConfirmApprove: () => Promise<void>;
  onReject: () => void;
  onCancel: () => void;
}

export const AdminAiApprovalModal: React.FC<AdminAiApprovalModalProps> = ({
  proposal,
  onConfirmApprove,
  onReject,
  onCancel,
}) => {
  const [submitting, setSubmitting] = useState(false);

  if (!proposal) return null;

  const handleApprove = async () => {
    setSubmitting(true);
    try {
      await onConfirmApprove();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#1C0D06]/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-approval-title"
    >
      <div className="bg-white border-2 border-[#C2410C]/35 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden text-[#231109]">
        {/* Header */}
        <div className="bg-[#2A1208] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="ai-approval-title" className="font-display text-sm sm:text-base font-bold truncate">
                Owner Approval Confirmation Required
              </h2>
              <p className="text-[11px] font-urdu text-orange-200 truncate">
                مالک کی واضح اجازت کے بغیر کوئی تبدیلی یا اشاعت نہیں ہوگی
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="w-8 h-8 rounded-lg text-orange-200 hover:bg-white/10 flex items-center justify-center cursor-pointer"
            aria-label="Close approval modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Mandatory Transparency Disclosures */}
        <div className="p-5 space-y-3.5 max-h-[65vh] overflow-y-auto">
          {/* 1. Exact Action & 2. Target */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8C5B3E] block">
                1. Action To Perform
              </span>
              <span className="text-sm font-bold text-[#231109] mt-0.5 block">
                {proposal.actionLabel}
                {proposal.bulkCount && proposal.bulkCount > 1
                  ? ` (${proposal.bulkCount} items)`
                  : ''}
              </span>
            </div>

            <div className="bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8C5B3E] block">
                2. Affected Product / Image
              </span>
              <span className="text-sm font-bold text-[#231109] mt-0.5 block break-words">
                {proposal.targetName}
              </span>
            </div>
          </div>

          {/* 3. Exact Proposed Changes */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-800 font-bold block mb-1.5">
              3. Exact Changes Proposed
            </span>
            <ul className="space-y-1 text-xs text-[#231109]">
              {proposal.changesSummary.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-[#C2410C] font-bold">•</span>
                  <span className="break-words">{line}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 4. Live Website Impact & 5. Reversible */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`rounded-xl p-3 border ${
                proposal.affectsLiveWebsite
                  ? 'bg-rose-50 border-rose-200'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider font-bold">
                <Globe className="w-3.5 h-3.5" />
                <span>4. Live Website Impact</span>
              </div>
              <p
                className={`text-xs font-bold mt-1 ${
                  proposal.affectsLiveWebsite ? 'text-rose-800' : 'text-emerald-800'
                }`}
              >
                {proposal.affectsLiveWebsite ? 'YES — Public Storefront' : 'NO — Draft / Internal Only'}
              </p>
              <p className="text-[11px] text-[#5C3D2E] mt-0.5">{proposal.liveImpactNote}</p>
            </div>

            <div className="rounded-xl p-3 border bg-slate-50 border-slate-200">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider font-bold text-slate-700">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>5. Reversible?</span>
              </div>
              <p className="text-xs font-bold mt-1 text-slate-900">
                {proposal.reversible ? 'YES — Original Preserved / Undoable' : 'NO — Permanent Action'}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {proposal.reversible
                  ? 'Original uploaded image and existing catalog products remain safe.'
                  : 'Deleted record cannot be restored automatically.'}
              </p>
            </div>
          </div>

          {proposal.affectsLiveWebsite && (
            <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-900 rounded-xl p-3 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>
                Publishing makes this item immediately visible to store shoppers. Confirm price, stock, and image accuracy before approving.
              </span>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-4 bg-[#FFF9F5] border-t border-[#F0D6C4] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReject}
              disabled={submitting}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              <span>Reject</span>
            </button>

            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#F0D6C4] bg-white hover:bg-[#FFF1E6] text-[#5C3D2E] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>

            {proposal.onEditBeforeApproval && (
              <button
                type="button"
                onClick={() => {
                  onCancel();
                  proposal.onEditBeforeApproval?.();
                }}
                disabled={submitting}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Before Approval</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleApprove}
            disabled={submitting}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{submitting ? 'Executing...' : 'Approve This Action'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
