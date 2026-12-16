/** Loopback ou rede privada (RFC 1918): onde roda o Supabase local de desenvolvimento. */
function isLocalHost(hostname: string) {
  return hostname === 'localhost' || /^127\./.test(hostname) || /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
}

export function authConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const api = process.env.API_URL;
  const site = process.env.ADMIN_SITE_URL;
  if (!url || !key?.startsWith('sb_publishable_') || !api || !site) throw new Error('Configuração administrativa incompleta.');
  for (const value of [url, api, site]) {
    const parsed = new URL(value);
    // Só a API pode ter caminho: na Vercel (Services) ela fica em https://<projeto>/api.
    const pathAllowed = value === api && /^(\/[a-z0-9-]+)*\/?$/.test(parsed.pathname);
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash || (parsed.pathname !== '/' && !pathAllowed)) throw new Error('URL inválida.');
    // Supabase exige HTTPS; fora de produção, aceita HTTP só para o Supabase local (Docker) na rede local.
    const localSupabase = value === url && process.env.NODE_ENV !== 'production' && isLocalHost(parsed.hostname);
    if ((value === url || process.env.NODE_ENV === 'production') && parsed.protocol !== 'https:' && !localSupabase) throw new Error('HTTPS obrigatório.');
  }
  return { url, key, api: api.replace(/\/$/, ''), site: site.replace(/\/$/, '') };
}

