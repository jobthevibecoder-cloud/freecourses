import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { authClient } from './neon.js';
import { api } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// user: undefined = checking, null = signed out, object = signed in
// me: streak, level, badges, continue-learning (loaded once per session, refreshed after lessons)
export function AuthProvider({ children }) {
  const { pathname } = useLocation();
  const [user, setUser] = useState(undefined);
  const [me, setMe] = useState(null);

  useEffect(() => {
    let live = true;
    authClient.getSession()
      .then(({ data }) => {
        if (!live) return;
        const on = !!data?.session;
        setUser((prev) => (on ? prev || data.user || data.session.user || {} : null));
      })
      .catch(() => live && setUser(null));
    return () => { live = false; };
  }, [pathname]);

  const refreshMe = useCallback(() => api.get('/me').then(setMe).catch(() => {}), []);
  useEffect(() => { if (user) refreshMe(); else setMe(null); }, [user, refreshMe]);

  return <Ctx.Provider value={{ user, me, refreshMe }}>{children}</Ctx.Provider>;
}