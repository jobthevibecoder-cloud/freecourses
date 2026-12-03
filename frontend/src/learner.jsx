import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useLearner = () => useContext(Ctx);

// me: profile, level, streak, badges, continue-learning. Loaded on arrival, refreshed after each lesson.
export function LearnerProvider({ children }) {
  const [me, setMe] = useState(null);
  const refreshMe = useCallback(() => api.get('/me').then(setMe).catch(() => {}), []);
  useEffect(() => { refreshMe(); }, [refreshMe]);
  return <Ctx.Provider value={{ me, refreshMe }}>{children}</Ctx.Provider>;
}