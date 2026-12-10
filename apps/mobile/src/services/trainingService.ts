import { randomUUID } from 'expo-crypto';
import { createApiTrainingService } from './apiTrainingService';
import { authConfig } from '../auth/client';
import { deviceStorage } from '../auth/platform';

export function createTrainingService(userId: string, getToken: () => Promise<string | null>, onDenied: (status: 401 | 403) => void) {
  if (!authConfig) throw new Error('Configuração da API indisponível.');
  return createApiTrainingService({ api: authConfig.api, userId, getToken, onDenied, uuid: randomUUID, storage: deviceStorage });
}
