// Versão para o navegador. O armazenamento protegido do celular não existe aqui:
// a sessão fica no armazenamento do próprio site, como em qualquer login na web.
type BrowserStorage = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };
type BrowserLocation = { origin: string };
declare const process: { env: { EXPO_BASE_URL?: string } };

const browser = globalThis as unknown as { localStorage?: BrowserStorage; location?: BrowserLocation };
function storage() {
  if (!browser.localStorage) throw new Error('Armazenamento local indisponível.');
  return browser.localStorage;
}
function origin() {
  if (!browser.location) throw new Error('Endereço do site indisponível.');
  return browser.location.origin;
}
/** Caminho em que o app está publicado (ex.: /app), embutido pelo Expo na hora do build. */
const basePath = (process.env.EXPO_BASE_URL ?? '').replace(/\/+$/, '');

export const deviceStorage = {
  getItem: (key: string) => Promise.resolve(storage().getItem(key)),
  setItem: (key: string, value: string) => { storage().setItem(key, value); return Promise.resolve(); },
  removeItem: (key: string) => { storage().removeItem(key); return Promise.resolve(); },
};

export const authCallbackUrl = () => `${origin()}${basePath}/auth/callback`;

/** Na web a API pode ser um caminho do mesmo site (ex.: /api), sem precisar de CORS. */
export const resolveApiUrl = (value: string | undefined) => value?.startsWith('/') ? `${origin()}${value}` : value;
