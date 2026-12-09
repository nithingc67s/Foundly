import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorBanner } from '../components/StateViews.jsx';

const claimSchema = z.object({
  claimantName: z.string().trim().min(2, 'Enter your full name').max(100),
  contactDetails: z
    .string()
    .trim()
    .min(5, 'Enter an email address or phone number')
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^[+]?[\d\s()-]{7,20}$/.test(val),
      'Provide a valid email address or phone number'
    ),
  identifyingCharacteristics: z
    .string()
    .trim()
    .min(12, 'Provide specific identifying details (at least 12 characters)')
    .max(2000),
  supportingInformation: z.string().trim().max(1500).optional(),
});

export default function ClaimSubmissionPage() {
  const { reference } = useParams();
  const { showToast } = useToast();
  const [item, setItem] = useState(null);
  const [loadingItem, setLoadingItem] = useState(true);
  const [itemError, setItemError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [claimResult, setClaimResult] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(claimSchema),
  });

  useEffect(() => {
    let active = true;
    apiClient
      .get(`/items/${encodeURIComponent(reference)}`)
      .then((res) => {
        if (active) setItem(res.data.data);
      })
      .catch((err) => {
        if (active) setItemError(extractApiErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoadingItem(false);
      });
    return () => {
      active = false;
    };
  }, [reference]);

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const res = await apiClient.post(`/items/${encodeURIComponent(reference)}/claims`, values);
      setClaimResult(res.data.data);
      showToast({
        title: 'Claim submitted',
        message: `Claim reference ${res.data.data.claimReference} recorded for review.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Unable to submit claim',
        message: extractApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingItem) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-48 bg-slate-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (itemError || !item) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>
        <ErrorBanner message={itemError || 'Report not found.'} />
      </div>
    );
  }

  if (claimResult) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Ownership Claim Received</h1>
              <p className="mt-1 text-sm text-slate-600">
                Your verification details have been encrypted and queued for private review.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Claim Reference</span>
              <span className="font-mono-tabular font-bold text-slate-900">
                {claimResult.claimReference}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Item Reference</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {claimResult.itemReference}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Current Claim State</span>
              <span className="font-semibold text-blue-700">{claimResult.claimStatus}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/track?ref=${encodeURIComponent(claimResult.itemReference)}`}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Track Report Progress
            </Link>
            <Link
              to="/explore"
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Return to Explore
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link
        to={`/items/${encodeURIComponent(item.itemReference)}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to {item.itemName}
      </Link>

      <div className="mt-5">
        <p className="text-xs font-mono-tabular text-slate-500">{item.itemReference}</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Submit Ownership Claim
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Claiming <strong className="text-slate-900">{item.itemName}</strong> ({item.location}).
          Your answers are encrypted and reviewed privately by the finder or an authorized moderator.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
          <Lock className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <span>Claim details are never published on public APIs or listing pages.</span>
        </div>

        <div>
          <label htmlFor="claim-name" className="block text-sm font-semibold text-slate-800">
            Your Full Name
          </label>
          <input
            id="claim-name"
            type="text"
            placeholder="Full name"
            {...register('claimantName')}
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          {errors.claimantName && (
            <p className="mt-1 text-xs text-red-600">{errors.claimantName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="claim-contact" className="block text-sm font-semibold text-slate-800">
            Private Contact Email or Phone
          </label>
          <input
            id="claim-contact"
            type="text"
            placeholder="you@example.com or +1 555-0188"
            {...register('contactDetails')}
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          {errors.contactDetails && (
            <p className="mt-1 text-xs text-red-600">{errors.contactDetails.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="claim-characteristics" className="block text-sm font-semibold text-slate-800">
            Identifying Characteristics
          </label>
          <textarea
            id="claim-characteristics"
            rows={4}
            placeholder="Describe hidden details that confirm ownership (contents, initials, engraving, serial suffix, scratches, wallpaper)."
            {...register('identifyingCharacteristics')}
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          {errors.identifyingCharacteristics && (
            <p className="mt-1 text-xs text-red-600">{errors.identifyingCharacteristics.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="claim-supporting" className="block text-sm font-semibold text-slate-800">
            Supporting Context <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            id="claim-supporting"
            rows={3}
            placeholder="Time window, receipt details, or transit route."
            {...register('supportingInformation')}
            className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting Claim...' : 'Submit Verification Claim'}
          </button>
        </div>
      </form>
    </div>
  );
}
