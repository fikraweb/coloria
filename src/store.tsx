import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { brand, products } from './data';
import type { StoreData } from './store-types';

export async function api<T>(path: string, options?: { method: string; body?: unknown }): Promise<T> {
  const response = await fetch(path, options && {
    method: options.method,
    ...(options.body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options.body),
    }),
  }).catch(() => { throw new Error('Connexion interrompue. Vérifiez votre réseau et réessayez.'); });
  if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error('Le service est momentanément indisponible.');
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Le service est momentanément indisponible.');
  return data;
}

const fallback = { settings: brand, products };
const StoreContext = createContext({ ...fallback, loading: true });

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoreData>(fallback);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api<StoreData>('/api/store').then(next => { if (active) setData(next); }).catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <StoreContext.Provider value={{ ...data, loading }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}
