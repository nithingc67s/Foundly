import { useCallback, useEffect, useState } from 'react';
import { Shield, LogOut, Trash2, Flag, Check, X } from 'lucide-react';
import { apiClient, extractApiErrorMessage } from '../services/api.js';
import { useAdminAuth } from '../context/AdminAuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  CLAIM_STATUS_LABELS,
  ITEM_STATUSES,
  STATUS_SHORT_LABELS,
  formatDateTime,
} from '../utils/constants.js';

export default function AdminDashboardPage() {
  const { isAuthenticated, actor, fetchAuthStatus, setupPasscode, login, logout } = useAdminAuth();
  const { showToast } = useToast();

  const [authStatus, setAuthStatus] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [operatorName, setOperatorName] = useState('lead-moderator');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState('items');
  const [items, setItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  useEffect(() => {
    fetchAuthStatus()
      .then((status) => setAuthStatus(status))
      .catch(() => setAuthStatus({ requiresSetup: false, configured: true }))
      .finally(() => setAuthLoading(false));
  }, [fetchAuthStatus]);

  const loadAdminWorkspace = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingData(true);
    try {
      const [itemsRes, claimsRes, analyticsRes] = await Promise.all([
        apiClient.get('/admin/items', { params: { limit: 30 } }),
        apiClient.get('/admin/claims', { params: { limit: 30 } }),
        apiClient.get('/admin/analytics'),
      ]);
      setItems(itemsRes.data.data || []);
      setClaims(claimsRes.data.data || []);
      setAnalytics(analyticsRes.data.data || null);
    } catch (err) {
      if (err?.response?.status === 401) {
        logout();
      }
      showToast({
        title: 'Admin load failed',
        message: extractApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, logout, showToast]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoadingData(true);
        return Promise.all([
          apiClient.get('/admin/items', { params: { limit: 30 } }),
          apiClient.get('/admin/claims', { params: { limit: 30 } }),
          apiClient.get('/admin/analytics'),
        ]);
      })
      .then(([itemsRes, claimsRes, analyticsRes]) => {
        if (!active) return;
        setItems(itemsRes.data.data || []);
        setClaims(claimsRes.data.data || []);
        setAnalytics(analyticsRes.data.data || null);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.response?.status === 401) {
          logout();
        }
        showToast({
          title: 'Admin load failed',
          message: extractApiErrorMessage(err),
          variant: 'error',
        });
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, logout, showToast]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      if (authStatus?.requiresSetup) {
        await setupPasscode({ passcode, operatorName });
        showToast({
          title: 'Admin access initialized',
          message: 'Operator passcode saved securely on server.',
          variant: 'success',
        });
      } else {
        await login({ passcode });
        showToast({
          title: 'Signed in',
          message: 'Administrative moderation session active.',
          variant: 'success',
        });
      }
      setPasscode('');
    } catch (err) {
      showToast({
        title: 'Authentication failed',
        message: extractApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleClaimAction = async (claimId, claimStatus) => {
    try {
      await apiClient.patch(`/admin/claims/${encodeURIComponent(claimId)}`, {
        claimStatus,
        reviewNotes: `Moderated as ${claimStatus}`,
      });
      showToast({
        title: 'Claim moderated',
        message: `Claim marked ${claimStatus.toLowerCase()}.`,
        variant: 'success',
      });
      await loadAdminWorkspace();
    } catch (err) {
      showToast({ title: 'Update failed', message: extractApiErrorMessage(err), variant: 'error' });
    }
  };

  const handleItemStatus = async (itemId, status, isFlaggedSpam) => {
    try {
      const body = {};
      if (status) body.status = status;
      if (typeof isFlaggedSpam === 'boolean') body.isFlaggedSpam = isFlaggedSpam;
      await apiClient.patch(`/admin/items/${encodeURIComponent(itemId)}/status`, body);
      showToast({ title: 'Listing updated', message: 'Moderation state saved.', variant: 'success' });
      await loadAdminWorkspace();
    } catch (err) {
      showToast({ title: 'Update failed', message: extractApiErrorMessage(err), variant: 'error' });
    }
  };

  const handleDeleteItem = async (itemId, ref) => {
    try {
      await apiClient.delete(`/admin/items/${encodeURIComponent(itemId)}`);
      showToast({
        title: 'Listing removed',
        message: `Report ${ref} was deleted and logged.`,
        variant: 'success',
      });
      await loadAdminWorkspace();
    } catch (err) {
      showToast({ title: 'Delete failed', message: extractApiErrorMessage(err), variant: 'error' });
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    try {
      await apiClient.post('/admin/categories', { name: newCategory.trim(), isActive: true });
      setNewCategory('');
      showToast({ title: 'Category saved', message: 'Registry categories updated.', variant: 'success' });
      await loadAdminWorkspace();
    } catch (err) {
      showToast({ title: 'Category error', message: extractApiErrorMessage(err), variant: 'error' });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-slate-900 text-white">
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {authStatus?.requiresSetup ? 'Initialize Admin Access' : 'Operator Sign In'}
              </h1>
              <p className="text-xs text-slate-500">
                Protected moderation interface &middot; Separate from public browsing
              </p>
            </div>
          </div>

          {authLoading ? (
            <div className="h-32 bg-slate-100 rounded-lg animate-pulse" />
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authStatus?.requiresSetup && (
                <div>
                  <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                    No operator passcode is configured yet. Claim administrative access below to
                    secure this workspace with a server-side scrypt hash.
                  </p>
                  <label htmlFor="admin-operator" className="block text-xs font-semibold text-slate-700">
                    Operator Identifier
                  </label>
                  <input
                    id="admin-operator"
                    type="text"
                    value={operatorName}
                    onChange={(e) => setOperatorName(e.target.value)}
                    required
                    className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              <div>
                <label htmlFor="admin-passcode" className="block text-xs font-semibold text-slate-700">
                  {authStatus?.requiresSetup ? 'Create Admin Passcode (min 8 chars)' : 'Admin Passcode'}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  minLength={authStatus?.requiresSetup ? 8 : 1}
                  required
                  placeholder="Enter operator passcode"
                  className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authStatus?.requiresSetup
                  ? 'Initialize & Sign In'
                  : 'Sign In to Moderation Console'}
              </button>

              {authStatus?.oidcEnabled && authStatus?.oidcAuthorizeUrl && (
                <a
                  href={authStatus.oidcAuthorizeUrl}
                  className="block w-full text-center py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
                >
                  Continue with Enterprise OIDC SSO
                </a>
              )}
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Moderation &amp; Operations Console
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Authenticated operator: <strong className="text-slate-800">{actor}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg self-start cursor-pointer"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Sign Out
        </button>
      </div>

      {/* Metrics Strip */}
      {analytics?.metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Active Lost', val: analytics.metrics.activeLostReports },
            { label: 'Active Found', val: analytics.metrics.activeFoundReports },
            { label: 'Returned', val: analytics.metrics.successfullyReturned },
            { label: 'Active Claims', val: analytics.metrics.activeClaims },
            { label: 'Archived', val: analytics.metrics.archivedReports },
            { label: 'Flagged Spam', val: analytics.metrics.flaggedSpamCount },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{stat.val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg">
        {[
          { key: 'items', label: `Reports (${items.length})` },
          { key: 'claims', label: `Claims Queue (${claims.length})` },
          { key: 'categories', label: 'Categories' },
          { key: 'audit', label: 'Audit Logs' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loadingData ? (
        <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
      ) : (
        <>
          {/* Items Moderation Table */}
          {activeTab === 'items' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="py-3 px-4 font-semibold">Reference</th>
                    <th className="py-3 px-4 font-semibold">Item &amp; Location</th>
                    <th className="py-3 px-4 font-semibold">Reporter Contact</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 font-mono-tabular text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {item.itemReference}
                        {item.isFlaggedSpam && (
                          <span className="block text-red-600 font-sans mt-0.5">Flagged Spam</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{item.itemName}</p>
                        <p className="text-xs text-slate-500">
                          {item.reportType} &middot; {item.category} &middot; {item.location}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-medium text-slate-800">{item.contactName}</p>
                        <p className="text-slate-500 font-mono-tabular">{item.contactDetails}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Change status for ${item.itemReference}`}
                          value={item.status}
                          onChange={(e) => handleItemStatus(item.id, e.target.value, undefined)}
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
                        >
                          {ITEM_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {STATUS_SHORT_LABELS[st] || st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => handleItemStatus(item.id, undefined, !item.isFlaggedSpam)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-md cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                          {item.isFlaggedSpam ? 'Unflag' : 'Mark Spam'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id, item.itemReference)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Claims Moderation Queue */}
          {activeTab === 'claims' && (
            <div className="space-y-4">
              {claims.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No claims in queue.
                </div>
              ) : (
                claims.map((claim) => (
                  <div
                    key={claim.id}
                    className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="text-xs">
                        <span className="font-mono-tabular font-bold text-slate-900">
                          {claim.claimReference}
                        </span>
                        <span className="mx-2 text-slate-300">&middot;</span>
                        <span className="font-semibold text-slate-700">
                          {claim.itemName} ({claim.itemReference})
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-blue-700">
                        {CLAIM_STATUS_LABELS[claim.claimStatus] || claim.claimStatus}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="rounded-lg bg-slate-50 p-4">
                        <p className="text-xs font-semibold text-slate-500">
                          Claimant Answer ({claim.claimantName} &middot; {claim.contactDetails})
                        </p>
                        <p className="mt-1.5 text-slate-900">{claim.identifyingCharacteristics}</p>
                        {claim.supportingInformation && (
                          <p className="mt-1 text-xs text-slate-600">
                            Context: {claim.supportingInformation}
                          </p>
                        )}
                      </div>

                      <div className="rounded-lg bg-blue-50/50 p-4">
                        <p className="text-xs font-semibold text-blue-900">
                          Reporter&apos;s Secret Verification Record
                        </p>
                        <p className="mt-1.5 text-slate-900">
                          {claim.itemSecretCharacteristics || 'No secret characteristics recorded.'}
                        </p>
                      </div>
                    </div>

                    {!['APPROVED', 'REJECTED'].includes(claim.claimStatus) && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleClaimAction(claim.id, 'APPROVED')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Approve Claim
                        </button>
                        <button
                          type="button"
                          onClick={() => handleClaimAction(claim.id, 'REJECTED')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                          Reject Claim
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Categories */}
          {activeTab === 'categories' && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-3 max-w-md">
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="New or updated category name"
                  className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Save Category
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(analytics?.categories || []).map((cat) => (
                  <div
                    key={cat._id || cat.name}
                    className="rounded-lg border border-slate-200 p-4 flex items-center justify-between text-sm"
                  >
                    <span className="font-semibold text-slate-900">{cat.name}</span>
                    <span className="text-xs text-slate-500">
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audit Logs */}
          {activeTab === 'audit' && (
            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="py-3 px-4 font-semibold">Timestamp</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                    <th className="py-3 px-4 font-semibold">Target</th>
                    <th className="py-3 px-4 font-semibold">Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {(analytics?.recentAuditLogs || []).map((log) => (
                    <tr key={log._id}>
                      <td className="py-3 px-4 font-mono-tabular text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{log.action}</td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-700">
                        {log.targetType} / {log.targetId}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{log.actorReference}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
