export const authStorage = {
  getItem: (key: string) => typeof window === 'undefined' ? null : window.localStorage.getItem(key),
  setItem: (key: string, value: string) => { window.localStorage.setItem(key, value); },
  removeItem: (key: string) => { window.localStorage.removeItem(key); },
};

export function prepareAuthCrypto() {
  if (!globalThis.crypto?.subtle) throw new Error('Authentication requires a secure browser origin.');
}
