// Cria o .env.local a partir do Supabase local (npx supabase start). Não sobrescreve um arquivo existente.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

if (existsSync('.env.local')) {
  console.error('.env.local já existe: nada foi alterado.');
  process.exit(1);
}

const output = execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] });
const local = Object.fromEntries([...output.matchAll(/^(\w+)="?(.*?)"?$/gm)].map(([, key, value]) => [key, value]));
const values = {
  NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: local.SECRET_KEY,
  CRON_SECRET: randomBytes(32).toString('hex'),
};

const content = readFileSync('.env.example', 'utf-8').replace(/^(\w+)=$/gm, (line, key) => (values[key] ? `${key}=${values[key]}` : line));
writeFileSync('.env.local', content, { mode: 0o600 });
console.log('.env.local criado para o Supabase local.');
