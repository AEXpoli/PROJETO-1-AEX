import type { ExpoConfig } from 'expo/config';

// Caminho em que a versão web é publicada (ex.: /app no projeto da Vercel). Só o build web define.
const webBaseUrl = process.env.EXPO_WEB_BASE_URL?.trim().replace(/\/+$/, '');

const config: ExpoConfig = {
  name: 'AEX',
  slug: 'aex',
  version: '0.1.0',
  scheme: 'aex',
  platforms: ['ios', 'android', 'web'],
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  web: { output: 'single', bundler: 'metro' },
  ...(webBaseUrl ? { experiments: { baseUrl: webBaseUrl } } : {}),
  plugins: ['expo-router', 'expo-secure-store'],
};
export default config;
