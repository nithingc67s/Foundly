import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, Circle, Lock, Search, KeyRound } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import {
  CLAIM_STATUS_LABELS,
  STATUS_LABELS,
  formatDateTime,
} from '../utils/constants.js';
import { useToast } from '../context/ToastContext.jsx';

export default function TrackReportPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [referenceInput, setReferenceInput] = useState(searchParams.get('ref') || '');
  const [timeline, setTimeline] = useState(null);
  const [loadingPublic, setLoadingPublic] = useState(false);
  const [publicError, setPublicError] = useState(null);

  const [secretInput, setSecretInput] = useState('');
  const [privateSession, setPrivateSession] = useState(null);
  const [verifyingSecret, setVerifyingSecret] = useState(false);
  const [decisionBusy, setDecisionBusy] = useState(null);
  const [reviewNotesMap, setReviewNotesMap] = useState({});

  const lookupPublicStatus = async (refToFetch) => {
    const cleanRef = (refToFetch || '').trim().toUpperCase();
    if (!cleanRef) return;
    setLoadingPublic(true);
    setPublicError(null);
    try {
      const res = await apiClient.get(`/tracking/${encodeURIComponent(cleanRef)}`);
      setTimeline(res.data.data);
    } catch (err) {
      setTimeline(null);
      setPublicError(extractApiErrorMessage(err, 'Report reference not found.'));
    } finally {
      setLoadingPublic(false);
    }
  };

  useEffect(() => {
    const initialRef = searchParams.get('ref');
    if (!initialRef) return undefined;
    let active = true;
    const cleanRef = initialRef.trim().toUpperCase();
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoadingPublic(true);
          setPublicError(null);
        }
        return apiClient.get(`/tracking/${encodeURIComponent(cleanRef)}`);
      })
      .then((res) => {
        if (active) setTimeline(res.data.data);
      })
      .catch((err) => {
        if (active) {
          setTimeline(null);
          setPublicError(extractApiErrorMessage(err, 'Report reference not found.'));
        }
      })
      .finally(() => {
        if (active) setLoadingPublic(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

  const handlePublicSubmit = (e) => {
    e.preventDefault();
    setPrivateSession(null);
    lookupPublicStatus(referenceInput);
  };

  const handleVerifySecret = async (e) => {
    e.preventDefault();
    const cleanRef = referenceInput.trim().toUpperCase();
    if (!cleanRef || !secretInput.trim()) {
      showToast({
        title: 'Credentials required',
        message: 'Enter both your report reference and private tracking secret.',
        variant: 'error',
      });
      return;
    }
    setVerifyingSecret(true);
    try {
      const res = await apiClient.post('/tracking/verify', {
        itemReference: cleanRef,
        trackingToken: secretInput.trim(),
      });
      setPrivateSession(res.data.data);
      setTimeline(res.data.data.timeline);
      showToast({
        title: 'Report unlocked',
        message: 'You can now review claims and manage your listing status.',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Verification failed',
        message: extractApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setVerifyingSecret(false);
    }
  };

  const handleClaimDecision = async (claimReference, decision) => {
    setDecisionBusy(claimReference);
    try {
      await apiClient.post(`/tracking/claims/${encodeURIComponent(claimReference)}/decision`, {
        itemReference: privateSession.item.itemReference,
        trackingToken: secretInput.trim(),
        decision,
        reviewNotes: reviewNotesMap[claimReference] || '',
      });
      const refreshed = await apiClient.post('/tracking/verify', {
        itemReference: privateSession.item.itemReference,
        trackingToken: secretInput.trim(),
      });
      setPrivateSession(refreshed.data.data);
      setTimeline(refreshed.data.data.timeline);
      showToast({
        title: 'Claim updated',
        message: `Claim ${claimReference} marked ${decision.toLowerCase()}.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Action failed',
        message: extractApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setDecisionBusy(null);
    }
  };

  const handleStatusTransition = async (nextStatus) => {
    setDecisionBusy('status');
    try {
      await apiClient.patch('/tracking/status', {
        itemReference: privateSession.item.itemReference,
        trackingToken: secretInput.trim(),
        status: nextStatus,
      });
      const refreshed = await apiClient.post('/tracking/verify', {
        itemReference: privateSession.item.itemReference,
        trackingToken: secretInput.trim(),
      });
      setPrivateSession(refreshed.data.data);
      setTimeline(refreshed.data.data.timeline);
      showToast({
        title: 'Status updated',
        message: `Report status changed to ${STATUS_LABELS[nextStatus] || nextStatus}.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Status update rejected',
        message: extractApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setDecisionBusy(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Track Report Progress</h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
          Check public progress milestones using your report reference, or verify your private
          tracking secret to review ownership claims and manage your listing.
        </p>
      </div>

      {/* Dual Lookup Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handlePublicSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Search className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>Public Progress Lookup (Read-Only)</span>
          </div>
          <div>
            <label htmlFor="track-ref" className="block text-xs font-medium text-slate-600">
              Report Reference
            </label>
            <input
              id="track-ref"
              type="text"
              value={referenceInput}
              onChange={(e) => setReferenceInput(e.target.value)}
              placeholder="e.g. FND-2026-WAL841"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono-tabular uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={loadingPublic}
            className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {loadingPublic ? 'Checking...' : 'Check Status'}
          </button>
        </form>

        <form
          onSubmit={handleVerifySecret}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <KeyRound className="w-4 h-4 text-slate-700" aria-hidden="true" />
            <span>Finder / Reporter Private Management</span>
          </div>
          <div>
            <label htmlFor="track-secret" className="block text-xs font-medium text-slate-600">
              Private Tracking Secret
            </label>
            <input
              id="track-secret"
              type="password"
              value={secretInput}
              onChange={(e) => setSecretInput(e.target.value)}
              placeholder="FNDSEC-..."
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={verifyingSecret}
            className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {verifyingSecret ? 'Verifying Secret...' : 'Unlock Report Management'}
          </button>
        </form>
      </div>

      {publicError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {publicError}
        </div>
      )}

      {/* Public Read-Only Timeline */}
      {timeline && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-mono-tabular text-slate-500">{timeline.itemReference}</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{timeline.itemName}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {timeline.reportType} &middot; {timeline.category} &middot;{' '}
                <span className="tabular-nums">{timeline.claimsCount} claim(s) recorded</span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">Current Status</p>
              <p className="text-sm font-bold text-blue-700">
                {STATUS_LABELS[timeline.currentStatus] || timeline.currentStatus}
              </p>
              <Link
                to={`/items/${encodeURIComponent(timeline.itemReference)}`}
                className="inline-block mt-1 text-xs font-medium text-slate-600 hover:text-slate-900 underline"
              >
                Open Public Listing
              </Link>
            </div>
          </div>

          <ol className="mt-6 space-y-4">
            {timeline.milestones.map((step) => (
              <li key={step.key} className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  {step.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 shrink-0" aria-hidden="true" />
                  )}
                  <span
                    className={`text-sm ${
                      step.completed ? 'font-semibold text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {step.timestamp ? formatDateTime(step.timestamp) : 'Pending'}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Private Authenticated Management Area */}
      {privateSession && (
        <section className="rounded-xl border border-blue-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">Private Management Console</h2>
                <p className="text-xs text-slate-600">
                  Authorized for {privateSession.item.itemReference}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {privateSession.item.status === 'CLAIM_APPROVED' && (
                <button
                  type="button"
                  disabled={decisionBusy === 'status'}
                  onClick={() => handleStatusTransition('RETURNED')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                >
                  Confirm Item Returned
                </button>
              )}
              {!['ARCHIVED'].includes(privateSession.item.status) && (
                <button
                  type="button"
                  disabled={decisionBusy === 'status'}
                  onClick={() => handleStatusTransition('ARCHIVED')}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  Archive Listing
                </button>
              )}
            </div>
          </div>

          {privateSession.privateVerificationNotes && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-700">
                Your Recorded Secret Verification Notes
              </p>
              <p className="mt-1 text-sm text-slate-900">
                {privateSession.privateVerificationNotes}
              </p>
            </div>
          )}

          <div>
            <h3 className="text-base font-bold text-slate-900">
              Submitted Ownership Claims ({privateSession.claims.length})
            </h3>
            {privateSession.claims.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                No claims have been submitted for this report yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {privateSession.claims.map((claim) => {
                  const isClosed = ['APPROVED', 'REJECTED'].includes(claim.claimStatus);
                  return (
                    <div
                      key={claim.claimReference}
                      className="rounded-lg border border-slate-200 p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono-tabular font-semibold text-slate-800">
                          {claim.claimReference}
                        </span>
                        <span className="font-semibold text-blue-700">
                          {CLAIM_STATUS_LABELS[claim.claimStatus] || claim.claimStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-xs text-slate-500 block">Claimant Name</span>
                          <span className="font-semibold text-slate-900">{claim.claimantName}</span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">
                            Contact (revealed upon approval)
                          </span>
                          <span className="font-mono-tabular text-slate-800">
                            {claim.contactDetails}
                          </span>
                        </div>
                      </div>

                      <div className="text-sm">
                        <span className="text-xs text-slate-500 block">
                          Claimant&apos;s Identifying Characteristics
                        </span>
                        <p className="mt-1 text-slate-800">{claim.identifyingCharacteristics}</p>
                      </div>

                      {claim.supportingInformation && (
                        <div className="text-sm">
                          <span className="text-xs text-slate-500 block">Supporting Context</span>
                          <p className="mt-1 text-slate-700">{claim.supportingInformation}</p>
                        </div>
                      )}

                      {!isClosed && (
                        <div className="pt-3 border-t border-slate-100 space-y-3">
                          <input
                            type="text"
                            placeholder="Optional review notes for audit record..."
                            value={reviewNotesMap[claim.claimReference] || ''}
                            onChange={(e) =>
                              setReviewNotesMap((prev) => ({
                                ...prev,
                                [claim.claimReference]: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={decisionBusy === claim.claimReference}
                              onClick={() => handleClaimDecision(claim.claimReference, 'UNDER_REVIEW')}
                              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                            >
                              Mark Under Review
                            </button>
                            <button
                              type="button"
                              disabled={decisionBusy === claim.claimReference}
                              onClick={() => handleClaimDecision(claim.claimReference, 'APPROVED')}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                            >
                              Approve Ownership Claim
                            </button>
                            <button
                              type="button"
                              disabled={decisionBusy === claim.claimReference}
                              onClick={() => handleClaimDecision(claim.claimReference, 'REJECTED')}
                              className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                            >
                              Reject Claim
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
