import { authentication, createDirectus, rest } from '@directus/sdk';

export const DIRECTUS_URL =
  import.meta.env.VITE_DIRECTUS_URL ||
  (typeof window !== 'undefined' ? `${window.location.origin}/directus` : 'http://localhost:8057');

const authStorage = {
  get() {
    if (typeof window === 'undefined') return null;
    const stored = window.localStorage.getItem('debtcrusher_auth');
    return stored ? JSON.parse(stored) : null;
  },
  set(value) {
    if (typeof window === 'undefined') return;
    if (!value) {
      window.localStorage.removeItem('debtcrusher_auth');
      return;
    }
    window.localStorage.setItem('debtcrusher_auth', JSON.stringify(value));
  },
};

export const directus = createDirectus(DIRECTUS_URL)
  .with(authentication('json', { storage: authStorage }))
  .with(rest());
export default directus;
