import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!sessionStorage.getItem('token')) return setReady(true);
    api('/auth/me').then(setUser).catch(() => {}).finally(() => setReady(true));
  }, []);
  const login = async (email, password) => {
    const d = await api('/auth/login', 'POST', { email, password });
    sessionStorage.setItem('token', d.token);
    setUser(d.user);
  };
  const logout = () => { sessionStorage.removeItem('token'); setUser(null); };
  if (!ready) return null;
  return <AuthContext.Provider value={{ user, setUser, login, logout }}>{children}</AuthContext.Provider>;
}
