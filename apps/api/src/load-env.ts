import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnvFile } from 'node:process';

// .env.local (opcional, ignorado pelo Git) vem antes: loadEnvFile não sobrescreve
// variáveis já definidas, então ele aponta a API para outro banco sem editar o .env.
export function loadApiEnv(): void {
  for (const name of ['../.env.local', '../.env']) {
    const path = resolve(__dirname, name);
    if (existsSync(path)) loadEnvFile(path);
  }
}
