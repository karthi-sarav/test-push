#!/bin/bash
# Image-build step: warm Turbopack dev cache for the template baseline.
# Runs during `docker build` as UID 1001 — not at container runtime.
set -euo pipefail

cd /app

PORT=3999
MAX_WAIT_SEC=120
LOG=/tmp/next-warm.log

export DATABASE_URL="${DATABASE_URL:-postgresql://build:build@127.0.0.1:5432/build}"
export NEXTAUTH_SECRET="${NEXTAUTH_SECRET:-build-time-placeholder-32chars-min!!}"
export AUTH_SECRET="${AUTH_SECRET:-build-time-placeholder-32chars-min!!}"
export NEXTAUTH_URL="${NEXTAUTH_URL:-http://127.0.0.1:${PORT}}"
export AUTH_URL="${AUTH_URL:-http://127.0.0.1:${PORT}}"
export NODE_ENV=development

echo "[warm-next-dev] Starting next dev on 127.0.0.1:${PORT}..."
npm run dev -- -H 127.0.0.1 -p "${PORT}" >>"${LOG}" 2>&1 &
pid=$!

cleanup() {
  kill "${pid}" 2>/dev/null || true
  wait "${pid}" 2>/dev/null || true
}
trap cleanup EXIT

start=$(date +%s)
for i in $(seq 1 "${MAX_WAIT_SEC}"); do
  if curl -sf --connect-timeout 2 --max-time 5 "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
    elapsed=$(( $(date +%s) - start ))
    echo "[warm-next-dev] Primed template home page in ${elapsed}s"
    if [ -d /app/.next/cache ]; then
      echo "[warm-next-dev] .next/cache present ($(du -sh /app/.next/cache 2>/dev/null | cut -f1 || echo unknown))"
    else
      echo "[warm-next-dev] WARN: .next/cache missing after successful curl"
    fi
    exit 0
  fi
  if ! kill -0 "${pid}" 2>/dev/null; then
    echo "[warm-next-dev] ERROR: next dev exited before port ${PORT} was ready"
    tail -n 80 "${LOG}" 2>/dev/null || true
    exit 1
  fi
  sleep 1
done

echo "[warm-next-dev] ERROR: timed out after ${MAX_WAIT_SEC}s waiting for http://127.0.0.1:${PORT}/"
tail -n 80 "${LOG}" 2>/dev/null || true
exit 1
