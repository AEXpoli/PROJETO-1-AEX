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

type BrowserHistory = { state: unknown; pushState(state: unknown, unused: string, url: string): void };
type BrowserWindow = { addEventListener(type: 'popstate', listener: () => void): void; removeEventListener(type: 'popstate', listener: () => void): void };
const page = globalThis as unknown as { history?: BrowserHistory; location?: { hash: string; pathname: string; search: string } } & Partial<BrowserWindow>;

/**
 * Cada tela de entrada vira um passo no histórico (#entrar, #criar-conta...), com o mesmo endereço do app.
 * Assim o "voltar" do celular/navegador anda entre essas telas em vez de sair do /app.
 */
export const authHistory = {
  current: () => decodeURIComponent(page.location?.hash.slice(1) ?? ''),
  push(screen: string) {
    if (!page.history || !page.location || authHistory.current() === screen) return;
    // Mantém o estado do roteador (expo-router) no novo passo; só o trecho depois do # muda.
    page.history.pushState(page.history.state, '', `${page.location.pathname}${page.location.search}${screen ? `#${screen}` : ''}`);
  },
  subscribe(listener: (screen: string) => void) {
    const onPop = () => listener(authHistory.current());
    page.addEventListener?.('popstate', onPop);
    return () => page.removeEventListener?.('popstate', onPop);
  },
};
