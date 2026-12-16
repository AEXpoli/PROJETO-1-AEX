// Gera a versão do app para navegador em dist/web/app.
// Na Vercel ela é servida em /app, no mesmo domínio da API (/api): não precisa de CORS.
// Supabase: usa EXPO_PUBLIC_* se existirem; senão, as mesmas variáveis públicas do admin.
import { spawnSync } from 'node:child_process';

const env = { ...process.env, EXPO_WEB_BASE_URL: process.env.EXPO_WEB_BASE_URL ?? '/app', EXPO_PUBLIC_API_URL: process.env.EXPO_WEB_API_URL ?? '/api' };
for (const [name, fallback] of [['EXPO_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'], ['EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY']]) {
  if (!env[name] && env[fallback]) env[name] = env[fallback];
}

const result = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', `dist/web${env.EXPO_WEB_BASE_URL}`],
  { stdio: 'inherit', env, shell: process.platform === 'win32' });
process.exit(result.status ?? 1);
