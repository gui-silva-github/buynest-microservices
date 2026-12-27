#!/usr/bin/env bash
# Gera o par RSA que assina e confere o JWT e grava no .env (fora do Git). Não mostra as chaves.
# Uso, na raiz do projeto: ./scripts/generate-jwt-keys.sh
# Para trocar um par existente, esvazie JWT_PRIVATE_KEY e JWT_PUBLIC_KEY no .env e rode de novo.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."

command -v openssl >/dev/null || { echo "Instale o openssl para gerar as chaves." >&2; exit 1; }
[ -f .env ] || cp .env.example .env

if grep -qE '^JWT_(PRIVATE|PUBLIC)_KEY=.+' .env; then
  echo "O .env já tem chaves JWT; nada foi alterado."
  exit 0
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -outform DER -out "$tmp/private.der" 2>/dev/null
openssl pkey -inform DER -in "$tmp/private.der" -pubout -outform DER -out "$tmp/public.der"

# o resto do .env continua igual; só as duas linhas do JWT mudam
grep -vE '^JWT_(PRIVATE|PUBLIC)_KEY=' .env > "$tmp/env" || true
[ -z "$(tail -c1 "$tmp/env")" ] || echo >> "$tmp/env"
{
  echo "JWT_PRIVATE_KEY=$(openssl base64 -A -in "$tmp/private.der")"
  echo "JWT_PUBLIC_KEY=$(openssl base64 -A -in "$tmp/public.der")"
} >> "$tmp/env"
cat "$tmp/env" > .env

echo "Chaves JWT gravadas no .env."
