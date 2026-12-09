import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, X, Lock } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import { ITEM_CATEGORIES } from '../utils/constants.js';
import { useToast } from '../context/ToastContext.jsx';
import ReportConfirmation from '../components/ReportConfirmation.jsx';

const foundSchema = z.object({
  itemName: z.string().trim().min(2, 'Enter the item name (min 2 characters)').max(120),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(10, 'Describe visible public traits (min 10 characters)').max(2000),
  location: z.string().trim().min(2, 'Enter where the item was found').max(160),
  lostOrFoundDate: z.string().min(1, 'Select the date the item was found'),
  contactName: z.string().trim().min(2, 'Enter your name or desk name').max(100),
  contactDetails: z
    .string()
    .trim()
    .min(5, 'Enter a valid email or phone number')
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^[+]?[\d\s()-]{7,20}$/.test(val),
      'Must be a valid email address or phone number'
    ),
  secretCharacteristics: z
    .string()
    .trim()
    .min(5, 'Provide secret identifying details so only the real owner can claim it')
    .max(1000),
});

export default function ReportFoundPage() {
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
    resolver: zodResolver(foundSchema),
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

      const res = await apiClient.post('/items/found', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setConfirmation(res.data.data);
      showToast({
        title: 'Found report published',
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
        <ReportConfirmation confirmation={confirmation} reportType="FOUND" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Report a Found Item</h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          Publish safe public details to help the rightful owner locate their property. Secret
          identifying traits remain hidden from public listings.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="found-itemName" className="block text-sm font-semibold text-slate-800">
              Item Name
            </label>
            <input
              id="found-itemName"
              type="text"
              placeholder="e.g. Dark Brown Leather Bifold Wallet"
              {...register('itemName')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.itemName && (
              <p className="mt-1 text-xs text-red-600">{errors.itemName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="found-category" className="block text-sm font-semibold text-slate-800">
              Category
            </label>
            <select
              id="found-category"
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
            <label htmlFor="found-date" className="block text-sm font-semibold text-slate-800">
              Date Found
            </label>
            <input
              id="found-date"
              type="date"
              {...register('lostOrFoundDate')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.lostOrFoundDate && (
              <p className="mt-1 text-xs text-red-600">{errors.lostOrFoundDate.message}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="found-location" className="block text-sm font-semibold text-slate-800">
              Found Location
            </label>
            <input
              id="found-location"
              type="text"
              placeholder="e.g. Central Transit Station, South Escalator"
              {...register('location')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.location && (
              <p className="mt-1 text-xs text-red-600">{errors.location.message}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="found-description" className="block text-sm font-semibold text-slate-800">
              Public Description
            </label>
            <textarea
              id="found-description"
              rows={4}
              placeholder="Share general appearance and where it was handed in, while keeping specific contents or serial numbers private."
              {...register('description')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>
        </div>

        {/* Item Image */}
        <div>
          <span className="block text-sm font-semibold text-slate-800">
            Item Photo <span className="font-normal text-slate-500">(recommended, max 5 MB)</span>
          </span>
          {imagePreview ? (
            <div className="mt-2 relative inline-block">
              <img
                src={imagePreview}
                alt="Selected found item preview"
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

        {/* Private Verification & Contact */}
        <div className="pt-5 border-t border-slate-200 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lock className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>Private Finder Contact &amp; Secret Verification Traits (Never Published)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="found-contactName" className="block text-sm font-semibold text-slate-800">
                Finder or Desk Name
              </label>
              <input
                id="found-contactName"
                type="text"
                placeholder="Your name or lost & found desk"
                {...register('contactName')}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.contactName && (
                <p className="mt-1 text-xs text-red-600">{errors.contactName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="found-contactDetails" className="block text-sm font-semibold text-slate-800">
                Contact Email or Phone
              </label>
              <input
                id="found-contactDetails"
                type="text"
                placeholder="finder@example.com or +1 555-0142"
                {...register('contactDetails')}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.contactDetails && (
                <p className="mt-1 text-xs text-red-600">{errors.contactDetails.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="found-secret" className="block text-sm font-semibold text-slate-800">
              Secret Identifying Characteristics
            </label>
            <textarea
              id="found-secret"
              rows={3}
              placeholder="Details only the true owner would know (e.g. name on card inside, lockscreen photo, unique scratch or sticker)."
              {...register('secretCharacteristics')}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.secretCharacteristics && (
              <p className="mt-1 text-xs text-red-600">{errors.secretCharacteristics.message}</p>
            )}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'Publishing Found Report...' : 'Publish Found Item'}
          </button>
        </div>
      </form>
    </div>
  );
}
