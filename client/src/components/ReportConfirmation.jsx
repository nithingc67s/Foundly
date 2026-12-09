import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, Check, ShieldAlert } from 'lucide-react';

export default function ReportConfirmation({ confirmation, reportType }) {
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const copyValue = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 max-w-2xl mx-auto">
      <div className="flex items-start gap-4">
        <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {reportType === 'FOUND' ? 'Found Item Published' : 'Lost Report Submitted'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Your report is live in the public registry. Save your private tracking secret below—it is
            displayed only once and cannot be recovered if lost.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Public Report Reference</p>
            <p className="mt-1 text-lg font-bold text-slate-900 font-mono-tabular">
              {confirmation.itemReference}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyValue(confirmation.itemReference, setCopiedRef)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedRef ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-900">Private Tracking Secret (Save Now)</p>
            <p className="mt-1 text-base font-semibold text-slate-900 font-mono-tabular break-all">
              {confirmation.trackingToken}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyValue(confirmation.trackingToken, setCopiedSecret)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedSecret ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-slate-600 pt-1">
          <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Private contact information and identifying details are encrypted on our servers and never
            shown publicly. Use your reference and secret on the Track Report page to review incoming
            claims or mark the item returned.
          </p>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center gap-3">
        <Link
          to={`/items/${encodeURIComponent(confirmation.itemReference)}`}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
        >
          View Public Listing
        </Link>
        <Link
          to={`/track?ref=${encodeURIComponent(confirmation.itemReference)}`}
          className="px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
        >
          Go to Report Tracking
        </Link>
      </div>
    </div>
  );
}
