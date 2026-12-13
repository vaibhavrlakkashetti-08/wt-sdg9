import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from "../services/apiClient.js";
import { SESSION_EXPIRED_EVENT } from "../services/session-events.js";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const authVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const requestVersion = authVersion.current;

    getCurrentUser()
      .then((currentUser) => {
        if (!active || requestVersion !== authVersion.current) return;
        setUser(currentUser);
        setStatus("authenticated");
        setError(null);
      })
      .catch((requestError) => {
        if (!active || requestVersion !== authVersion.current) return;
        setUser(null);
        if (requestError.response?.status === 401) {
          setStatus("anonymous");
          setError(null);
        } else {
          setStatus("error");
          setError(requestError);
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    function handleSessionExpired() {
      authVersion.current += 1;
      setUser(null);
      setStatus("anonymous");
      setError(null);
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
  }, []);

  const login = useCallback(async (credentials) => {
    const authenticatedUser = await loginAccount(credentials);
    authVersion.current += 1;
    setUser(authenticatedUser);
    setStatus("authenticated");
    setError(null);
    return authenticatedUser;
  }, []);

  const register = useCallback(async (details) => {
    const authenticatedUser = await registerAccount(details);
    authVersion.current += 1;
    setUser(authenticatedUser);
    setStatus("authenticated");
    setError(null);
    return authenticatedUser;
  }, []);

  const logout = useCallback(async () => {
    await logoutAccount();
    authVersion.current += 1;
    setUser(null);
    setStatus("anonymous");
    setError(null);
  }, []);

  const refresh = useCallback(() => {
    setStatus("loading");
    setError(null);
    setRefreshKey((key) => key + 1);
  }, []);

  const value = useMemo(() => ({
    user,
    status,
    isLoading: status === "loading",
    isAuthenticated: status === "authenticated",
    error,
    login,
    register,
    logout,
    refresh,
  }), [user, status, error, login, register, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
