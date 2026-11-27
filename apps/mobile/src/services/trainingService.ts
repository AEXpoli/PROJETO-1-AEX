import { randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { createApiTrainingService } from './apiTrainingService';
import { authConfig } from '../auth/client';

export function createTrainingService(userId: string, getToken: () => Promise<string | null>, onDenied: (status: 401 | 403) => void) {
  if (!authConfig) throw new Error('Configuração da API indisponível.');
  return createApiTrainingService({ api: authConfig.api, userId, getToken, onDenied, uuid: randomUUID, storage: {
    getItem: key => SecureStore.getItemAsync(key),
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
    removeItem: key => SecureStore.deleteItemAsync(key),
  } });
}
