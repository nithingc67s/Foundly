import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import { ITEM_CATEGORIES, ITEM_STATUSES, STATUS_SHORT_LABELS } from '../utils/constants.js';
import ItemCard from '../components/ItemCard.jsx';
import { EmptyState, ErrorBanner, ItemGridSkeleton } from '../components/StateViews.jsx';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 12 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '');
  const [locationInput, setLocationInput] = useState(searchParams.get('location') || '');

  const currentType = searchParams.get('reportType') || '';
  const currentCategory = searchParams.get('category') || '';
  const currentStatus = searchParams.get('status') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentDateFrom = searchParams.get('dateFrom') || '';
  const currentDateTo = searchParams.get('dateTo') || '';
  const currentPage = Number.parseInt(searchParams.get('page') || '1', 10) || 1;

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: currentPage,
        limit: 12,
        sort: currentSort,
      };
      const q = searchParams.get('q');
      const loc = searchParams.get('location');
      if (q) params.q = q;
      if (currentCategory) params.category = currentCategory;
      if (currentType) params.reportType = currentType;
      if (currentStatus) params.status = currentStatus;
      if (loc) params.location = loc;
      if (currentDateFrom) params.dateFrom = currentDateFrom;
      if (currentDateTo) params.dateTo = currentDateTo;

      const endpoint = q ? '/items/search' : '/items';
      const res = await apiClient.get(endpoint, { params });
      setItems(res.data.data || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0, limit: 12 });
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to fetch items from the registry.'));
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    currentSort,
    currentCategory,
    currentType,
    currentStatus,
    currentDateFrom,
    currentDateTo,
    searchParams,
  ]);

  useEffect(() => {
    let active = true;
    const params = {
      page: currentPage,
      limit: 12,
      sort: currentSort,
    };
    const q = searchParams.get('q');
    const loc = searchParams.get('location');
    if (q) params.q = q;
    if (currentCategory) params.category = currentCategory;
    if (currentType) params.reportType = currentType;
    if (currentStatus) params.status = currentStatus;
    if (loc) params.location = loc;
    if (currentDateFrom) params.dateFrom = currentDateFrom;
    if (currentDateTo) params.dateTo = currentDateTo;

    const endpoint = q ? '/items/search' : '/items';
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setError(null);
        }
        return apiClient.get(endpoint, { params });
      })
      .then((res) => {
        if (!active) return;
        setItems(res.data.data || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0, limit: 12 });
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiErrorMessage(err, 'Failed to fetch items from the registry.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    currentPage,
    currentSort,
    currentCategory,
    currentType,
    currentStatus,
    currentDateFrom,
    currentDateTo,
    searchParams,
  ]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (queryInput.trim()) next.set('q', queryInput.trim());
    else next.delete('q');
    if (locationInput.trim()) next.set('location', locationInput.trim());
    else next.delete('location');
    next.set('page', '1');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setQueryInput('');
    setLocationInput('');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Explore Items</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Search and filter public lost and found reports using server-side indexing.
          </p>
        </div>

        {/* Segmented Type Filter Control */}
        <div
          role="group"
          aria-label="Filter by report type"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
        >
          {[
            { value: '', label: 'All Reports' },
            { value: 'LOST', label: 'Lost' },
            { value: 'FOUND', label: 'Found' },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => updateParam('reportType', tab.value)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentType === tab.value
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={handleFilterSubmit}
        className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search name, description, or reference..."
              aria-label="Search keyword"
              className="w-full pl-10 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-4">
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Filter by location (e.g. Central Station)"
              aria-label="Filter by location"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-3 flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              Apply Filters
            </button>
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600 mb-1">
              Category
            </label>
            <select
              id="filter-category"
              value={currentCategory}
              onChange={(e) => updateParam('category', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="block text-xs font-medium text-slate-600 mb-1">
              Status
            </label>
            <select
              id="filter-status"
              value={currentStatus}
              onChange={(e) => updateParam('status', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">Active (Excl. Archived)</option>
              {ITEM_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {STATUS_SHORT_LABELS[st] || st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-date-from" className="block text-xs font-medium text-slate-600 mb-1">
              Date From
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={currentDateFrom}
              onChange={(e) => updateParam('dateFrom', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="filter-date-to" className="block text-xs font-medium text-slate-600 mb-1">
              Date To
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={currentDateTo}
              onChange={(e) => updateParam('dateTo', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-medium text-slate-600 mb-1">
              Sort Order
            </label>
            <select
              id="filter-sort"
              value={currentSort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="newest">Newest Reported</option>
              <option value="oldest">Oldest Reported</option>
              <option value="date_desc">Latest Event Date</option>
              <option value="date_asc">Earliest Event Date</option>
            </select>
          </div>
        </div>
      </form>

      {/* Results Header */}
      <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
        <span className="tabular-nums">
          Showing {items.length} of {pagination.total} matching reports
        </span>
        <span className="tabular-nums">
          Page {pagination.page} of {pagination.totalPages}
        </span>
      </div>

      {/* Results Grid */}
      <div className="mt-4">
        {error ? (
          <ErrorBanner message={error} onRetry={fetchItems} />
        ) : loading ? (
          <ItemGridSkeleton count={6} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No items match your current filters"
            description="Try broadening your keyword, removing date limits, or checking another category."
            actionLabel="Clear Filters"
            onAction={clearAllFilters}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => (
              <ItemCard key={item.itemReference} item={item} />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && pagination.totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-10 flex items-center justify-center gap-3"
        >
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => updateParam('page', String(pagination.page - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Previous
          </button>
          <span className="text-sm font-medium text-slate-700 tabular-nums px-2">
            {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => updateParam('page', String(pagination.page + 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
