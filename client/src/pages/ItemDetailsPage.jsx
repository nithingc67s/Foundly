import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, PackageSearch, ShieldCheck } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import {
  STATUS_LABELS,
  STATUS_TEXT_COLORS,
  formatShortDate,
} from '../utils/constants.js';
import { ErrorBanner } from '../components/StateViews.jsx';

export default function ItemDetailsPage() {
  const { reference } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  const loadItem = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get(`/items/${encodeURIComponent(reference)}`);
      setItem(res.data.data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Item report could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [reference]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(null);
        }
        return apiClient.get(`/items/${encodeURIComponent(reference)}`);
      })
      .then((res) => {
        if (active) setItem(res.data.data);
      })
      .catch((err) => {
        if (active) setError(extractApiErrorMessage(err, 'Item report could not be loaded.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reference]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-5 w-32 bg-slate-200 rounded" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 aspect-[4/3] bg-slate-200 rounded-xl" />
            <div className="lg:col-span-6 space-y-4">
              <div className="h-8 w-3/4 bg-slate-200 rounded" />
              <div className="h-4 w-full bg-slate-200 rounded" />
              <div className="h-4 w-2/3 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>
        <ErrorBanner message={error || 'Listing not found.'} onRetry={loadItem} />
      </div>
    );
  }

  const canClaim = !['RETURNED', 'ARCHIVED'].includes(item.status);
  const statusColor = STATUS_TEXT_COLORS[item.status] || 'text-slate-700';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Explore Listings
      </Link>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Image Frame */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden aspect-[4/3]">
          {item.publicImageUrl && !imgFailed ? (
            <img
              src={item.publicImageUrl}
              alt={item.itemName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-500 p-8 text-center">
              <PackageSearch className="w-12 h-12 text-slate-400 mb-3" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-600">No photo provided by reporter</p>
              <p className="text-xs text-slate-500 mt-1">{item.category}</p>
            </div>
          )}
        </div>

        {/* Details Column */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono-tabular font-semibold text-slate-700">
                {item.itemReference}
              </span>
              <span aria-hidden="true">&middot;</span>
              <span>{item.reportType === 'FOUND' ? 'Found Item' : 'Lost Item'}</span>
              <span aria-hidden="true">&middot;</span>
              <span>{item.category}</span>
            </div>

            <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {item.itemName}
            </h1>

            <p className={`mt-2 text-sm font-semibold ${statusColor}`}>
              Status: {STATUS_LABELS[item.status] || item.status}
            </p>
          </div>

          <div className="border-y border-slate-200 py-4 space-y-2.5 text-sm text-slate-700">
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span>{item.location}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {item.reportType === 'FOUND' ? 'Found on' : 'Lost on'}{' '}
                {formatShortDate(item.lostOrFoundDate)}
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Public Description</h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {item.description}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-slate-600 leading-relaxed">
              Reporter contact details and secret identifying characteristics are kept confidential.
              Submit an ownership claim to verify your identity privately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {canClaim ? (
              <Link
                to={`/items/${encodeURIComponent(item.itemReference)}/claim`}
                className="px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
              >
                {item.reportType === 'FOUND' ? 'Claim This Item' : 'I Found / Recognize This'}
              </Link>
            ) : (
              <span className="px-4 py-2.5 text-sm font-medium text-slate-500 bg-slate-100 rounded-lg">
                This listing is closed to new claims
              </span>
            )}

            <Link
              to={`/track?ref=${encodeURIComponent(item.itemReference)}`}
              className="px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              Track Report Progress
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
