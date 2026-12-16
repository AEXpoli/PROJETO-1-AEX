import 'react-native-url-polyfill/auto';
import { createChunkedStorage, readPublicConfig } from './core';
import { authCallbackUrl, deviceStorage, resolveApiUrl } from './platform';
import { createNativeClient } from './runtime';

// Module-local declaration: Expo substitutes these explicit accesses at bundle time.
declare const process: { env: { EXPO_PUBLIC_SUPABASE_URL?: string; EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string; EXPO_PUBLIC_API_URL?: string } };

export const sessionStorage = createChunkedStorage(deviceStorage);
export const redirectTo = authCallbackUrl();
export const recoveryKey = 'aex-auth-recovery';

function configure() {
  try {
    const config = readPublicConfig(process.env.EXPO_PUBLIC_SUPABASE_URL,
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, resolveApiUrl(process.env.EXPO_PUBLIC_API_URL), { allowLocalSupabase: __DEV__ });
    if (!__DEV__ && !config.api.startsWith('https://')) throw new Error('HTTPS obrigatório.');
    return { client: createNativeClient(config.url, config.key, sessionStorage), api: config.api };
  } catch { return null; }
}
export const authConfig = configure();
