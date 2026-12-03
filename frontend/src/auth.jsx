import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// user: undefined = loading, null = logged out, object = logged in
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  useEffect(() => { api.get('/auth/me').then(setUser).catch(() => setUser(null)); }, []);
  const logout = async () => { await api.post('/auth/logout'); setUser(null); };
  return <Ctx.Provider value={{ user, setUser, logout }}>{children}</Ctx.Provider>;
}