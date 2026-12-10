import * as SecureStore from 'expo-secure-store';
import * as Linking from 'expo-linking';

/** Celular: sessão e fila de respostas no armazenamento protegido do sistema. A versão web fica em platform.web.ts. */
export const deviceStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const authCallbackUrl = () => Linking.createURL('auth/callback');

/** No celular o endereço da API é sempre absoluto. */
export const resolveApiUrl = (value: string | undefined) => value;
