import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import { ITEM_CATEGORIES } from '../utils/constants.js';
import ItemCard from '../components/ItemCard.jsx';
import { EmptyState, ErrorBanner, ItemGridSkeleton } from '../components/StateViews.jsx';

export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [recentItems, setRecentItems] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const loadHomeData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [itemsRes, metricsRes] = await Promise.all([
        apiClient.get('/items', { params: { limit: 6, sort: 'newest' } }),
        apiClient.get('/analytics/public'),
      ]);
      setRecentItems(itemsRes.data.data || []);
      setMetrics(metricsRes.data.data || null);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load recent listings and statistics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get('/items', { params: { limit: 6, sort: 'newest' } }),
      apiClient.get('/analytics/public'),
    ])
      .then(([itemsRes, metricsRes]) => {
        if (!active) return;
        setRecentItems(itemsRes.data.data || []);
        setMetrics(metricsRes.data.data || null);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiErrorMessage(err, 'Unable to load recent listings and statistics.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/explore?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/explore');
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-blue-400 tracking-wide">
                Public Lost &amp; Found Registry
              </p>
              <h1
                className="mt-3 font-extrabold tracking-tight text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
              >
                Lost something? Let&apos;s find it.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                Report missing belongings, publish found items, and verify ownership privately
                without creating an account. Built for transit hubs, campuses, and local
                communities.
              </p>

              <form onSubmit={handleSearchSubmit} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-xl">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search wallet, keys, station, or reference..."
                    aria-label="Search lost and found items"
                    className="w-full pl-10 pr-4 py-3 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search Items
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/report-lost"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  Report Lost Item
                </Link>
                <Link
                  to="/report-found"
                  className="px-5 py-2.5 text-sm font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Report Found Item
                </Link>
                <Link
                  to="/track"
                  className="px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white underline underline-offset-4 whitespace-nowrap"
                >
                  Track a report
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-64 sm:h-80 lg:h-full rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
                <img
                  src="/src/assets/images/hero_foundly_community_1796221524701.jpg"
                  alt="Public transit atrium and community lost and found desk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-xs text-slate-200">
                  <p className="font-semibold text-white">Verified handoffs, private contact protection</p>
                  <p className="mt-0.5 text-slate-300">
                    Contact details stay encrypted until an ownership claim is approved.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Lost Reports</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                {loading && !metrics ? '—' : metrics?.activeLostReports ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Active Found Reports</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                {loading && !metrics ? '—' : metrics?.activeFoundReports ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Successfully Returned</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-blue-700 tabular-nums">
                {loading && !metrics ? '—' : metrics?.successfullyReturned ?? 0}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Claims Under Verification</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                {loading && !metrics ? '—' : metrics?.activeClaims ?? 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Reported Items */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Recently Reported Items
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Latest public lost and found filings across connected locations.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
          >
            Browse all listings
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {error ? (
          <ErrorBanner message={error} onRetry={loadHomeData} />
        ) : loading ? (
          <ItemGridSkeleton count={6} />
        ) : recentItems.length === 0 ? (
          <EmptyState
            title="No active listings yet"
            description="Submit a lost or found report to publish the first listing in the public registry."
            actionLabel="Report Found Item"
            onAction={() => navigate('/report-found')}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentItems.map((item) => (
              <ItemCard key={item.itemReference} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Category Navigation */}
      <section className="border-y border-slate-200 bg-slate-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Browse by Category</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Filter active reports directly by item classification.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {ITEM_CATEGORIES.map((category) => {
              const count = metrics?.categoryCounts?.[category] ?? 0;
              return (
                <Link
                  key={category}
                  to={`/explore?category=${encodeURIComponent(category)}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 transition-colors flex flex-col justify-between gap-2 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  <span className="text-sm font-semibold text-slate-900">{category}</span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {count} {count === 1 ? 'listing' : 'listings'}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            How Foundly Works
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Designed for rapid public reporting with privacy-preserving ownership verification.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-base font-bold text-slate-900">01. Submit a Public Report</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Publish a lost or found report in under two minutes without registering an account.
              Receive a unique report reference and a private tracking secret immediately.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-base font-bold text-slate-900">02. Verify Ownership Privately</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Claimants describe confidential identifying marks that are encrypted on submission and
              compared privately by the finder or platform moderator.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-base font-bold text-slate-900">03. Coordinate a Safe Return</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Once a claim is approved, contact details are shared with the authorized parties so
              the item can be returned and its registry record marked Returned.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
