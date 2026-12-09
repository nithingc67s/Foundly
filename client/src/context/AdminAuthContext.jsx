import { createContext, useCallback, useContext, useState } from 'react';
import { apiClient, setApiAdminToken } from '../services/api.js';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [actor, setActor] = useState(null);

  const applySession = useCallback((nextToken, nextActor) => {
    setApiAdminToken(nextToken);
    setToken(nextToken);
    setActor(nextActor || 'operator');
  }, []);

  const logout = useCallback(() => {
    setApiAdminToken(null);
    setToken(null);
    setActor(null);
  }, []);

  const fetchAuthStatus = useCallback(async () => {
    const res = await apiClient.get('/admin/auth/status');
    return res.data.data;
  }, []);

  const setupPasscode = useCallback(
    async ({ passcode, operatorName }) => {
      const res = await apiClient.post('/admin/auth/setup', { passcode, operatorName });
      applySession(res.data.data.token, res.data.data.actor);
      return res.data.data;
    },
    [applySession]
  );

  const login = useCallback(
    async ({ passcode }) => {
      const res = await apiClient.post('/admin/auth/login', { passcode });
      applySession(res.data.data.token, res.data.data.actor);
      return res.data.data;
    },
    [applySession]
  );

  return (
    <AdminAuthContext.Provider
      value={{
        isAuthenticated: Boolean(token),
        actor,
        fetchAuthStatus,
        setupPasscode,
        login,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
