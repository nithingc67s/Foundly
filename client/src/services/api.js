import axios from 'axios';

let inMemoryAdminToken = null;

export function setApiAdminToken(token) {
  inMemoryAdminToken = token || null;
}

export const apiClient = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryAdminToken && config.url?.startsWith('/admin')) {
    config.headers.Authorization = `Bearer ${inMemoryAdminToken}`;
  }
  return config;
});

export function extractApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const apiErr = err?.response?.data?.error;
  if (apiErr?.details && Array.isArray(apiErr.details) && apiErr.details.length > 0) {
    return apiErr.details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message)).join(' · ');
  }
  if (apiErr?.message) return apiErr.message;
  if (err?.message) return err.message;
  return fallback;
}
