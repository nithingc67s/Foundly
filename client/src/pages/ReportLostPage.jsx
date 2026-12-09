import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, X, Lock } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import { ITEM_CATEGORIES } from '../utils/constants.js';
import { useToast } from '../context/ToastContext.jsx';
import ReportConfirmation from '../components/ReportConfirmation.jsx';

const lostSchema = z.object({
  itemName: z.string().trim().min(2, 'Enter the item name (min 2 characters)').max(120),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(10, 'Provide a helpful description (min 10 characters)').max(2000),
  location: z.string().trim().min(2, 'Enter the last known location').max(160),
  lostOrFoundDate: z.string().min(1, 'Select the date the item was lost'),
  contactName: z.string().trim().min(2, 'Enter your name').max(100),
  contactDetails: z
    .string()
    .trim()
    .min(5, 'Enter a valid email or phone number')
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^[+]?[\d\s()-]{7,20}$/.test(val),
      'Must be a valid email address or phone number'
    ),
  privateIdentifyingInfo: z.string().trim().max(1000).optional(),
});

export default function ReportLostPage() {
  const { showToast } = useToast();
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(lostSchema),
    defaultValues: {
      category: 'Electronics',
      lostOrFoundDate: new Date().toISOString().split('T')[0],
    },
  });

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast({
        title: 'Unsupported image format',
        message: 'Please select a JPEG, PNG, or WEBP file.',
        variant: 'error',
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast({
        title: 'File too large',
        message: 'Maximum image upload size is 5 MB.',
        variant: 'error',
      });
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
  };

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        if (val !== undefined && val !== null) formData.append(key, val);
      });
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await apiClient.post('/items/lost', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setConfirmation(res.data.data);
      showToast({
        title: 'Lost report published',
        message: `Reference ${res.data.data.itemReference} created.`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Submission failed',
        message: extractApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <ReportConfirmation confirmation={confirmation} reportType="LOST" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Report a Lost Item</h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Provide details about your missing belonging. Your contact info and private identifying
          notes are encrypted and never displayed publicly.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="lost-itemName" className="block text-sm font-semibold text-slate-800">
              Item Name
            </label>
            <input
              id="lost-itemName"
              type="text"
              placeholder="e.g. Navy Canvas Commuter Backpack"
              {...register('itemName')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.itemName && (
              <p className="mt-1 text-xs text-red-600">{errors.itemName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="lost-category" className="block text-sm font-semibold text-slate-800">
              Category
            </label>
            <select
              id="lost-category"
              {...register('category')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="lost-date" className="block text-sm font-semibold text-slate-800">
              Date Lost
            </label>
            <input
              id="lost-date"
              type="date"
              {...register('lostOrFoundDate')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.lostOrFoundDate && (
              <p className="mt-1 text-xs text-red-600">{errors.lostOrFoundDate.message}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="lost-location" className="block text-sm font-semibold text-slate-800">
              Last Known Location
            </label>
            <input
              id="lost-location"
              type="text"
              placeholder="e.g. Harbor Ferry Terminal, Gate 4"
              {...register('location')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.location && (
              <p className="mt-1 text-xs text-red-600">{errors.location.message}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="lost-description" className="block text-sm font-semibold text-slate-800">
              Public Description
            </label>
            <textarea
              id="lost-description"
              rows={4}
              placeholder="Describe visible traits (color, brand, approximate size) without sharing sensitive serial numbers."
              {...register('description')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>
        </div>

        {/* Optional Image Upload */}
        <div>
          <span className="block text-sm font-semibold text-slate-800">
            Reference Photo <span className="font-normal text-slate-500">(optional, max 5 MB)</span>
          </span>
          {imagePreview ? (
            <div className="mt-2 relative inline-block">
              <img
                src={imagePreview}
                alt="Selected item preview"
                className="h-40 w-56 object-cover rounded-lg border border-slate-200"
              />
              <button
                type="button"
                onClick={clearImage}
                className="absolute -top-2 -right-2 p-1 rounded-full bg-slate-900 text-white hover:bg-slate-700 cursor-pointer"
                aria-label="Remove selected image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm text-slate-600 hover:border-blue-500 cursor-pointer">
              <Upload className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <span>Upload JPEG, PNG, or WEBP photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="sr-only"
              />
            </label>
          )}
        </div>

        {/* Private Section */}
        <div className="pt-5 border-t border-slate-200 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lock className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>Private Contact &amp; Verification Information (Encrypted)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="lost-contactName" className="block text-sm font-semibold text-slate-800">
                Your Name
              </label>
              <input
                id="lost-contactName"
                type="text"
                placeholder="Full name"
                {...register('contactName')}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.contactName && (
                <p className="mt-1 text-xs text-red-600">{errors.contactName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="lost-contactDetails" className="block text-sm font-semibold text-slate-800">
                Contact Email or Phone
              </label>
              <input
                id="lost-contactDetails"
                type="text"
                placeholder="you@example.com or +1 555-0199"
                {...register('contactDetails')}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.contactDetails && (
                <p className="mt-1 text-xs text-red-600">{errors.contactDetails.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="lost-privateInfo" className="block text-sm font-semibold text-slate-800">
              Additional Identifying Information <span className="font-normal text-slate-500">(private)</span>
            </label>
            <textarea
              id="lost-privateInfo"
              rows={3}
              placeholder="Serial number, engraving, lock screen image, or contents inside the item."
              {...register('privateIdentifyingInfo')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting Report...' : 'Submit Lost Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
