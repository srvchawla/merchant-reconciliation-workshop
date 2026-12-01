#!/usr/bin/env bash
set -euo pipefail

mode="${1:-baseline}"
base="${BASE_URL:-http://localhost:8080}"
case "$mode" in
  baseline|final) ;;
  *) echo "Usage: bash scripts/check-api.sh [baseline|final]" >&2; exit 2 ;;
esac
body="$(mktemp)"
trap 'rm -f "$body"' EXIT

request() {
  local expected="$1"
  shift
  local actual
  actual="$(curl --silent --show-error --max-time 15 -o "$body" -w '%{http_code}' "$@")"
  if [ "$actual" != "$expected" ]; then
    echo "Expected HTTP $expected, got $actual" >&2
    cat "$body" >&2
    exit 1
  fi
  printf 'HTTP %s: ' "$actual"
  cat "$body"
  printf '\n'
}

token_a="Authorization: Bearer merchant-a-demo-token"
token_b="Authorization: Bearer merchant-b-demo-token"
request 200 "$base/api/health"
request 401 "$base/api/batches"
request 401 -H 'Authorization: Bearer invalid' "$base/api/batches"
request 200 -H "$token_a" "$base/api/batches"
request 200 -H "$token_b" "$base/api/batches"

if [ "$mode" = baseline ]; then
  request 501 -H "$token_a" -H 'Content-Type: application/json' \
    -d '{"batchId":"batch-a"}' "$base/api/reconciliation-runs"
  request 501 -H "$token_a" "$base/api/reconciliation-runs/starter-probe"
else
  request 201 -H "$token_a" -H 'Content-Type: application/json' \
    -d '{"batchId":"batch-a"}' "$base/api/reconciliation-runs"
  run_id="$(sed -nE 's/.*"id"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/p' "$body")"
  if [[ ! "$run_id" =~ ^[A-Za-z0-9_-]+$ ]]; then
    echo 'Expected a nonempty URL-safe opaque run id; inspect the create response.' >&2
    exit 1
  fi
  request 200 -H "$token_a" "$base/api/reconciliation-runs/$run_id"
  request 404 -H "$token_b" "$base/api/reconciliation-runs/$run_id"
  request 404 -H "$token_b" -H 'Content-Type: application/json' \
    -d '{"batchId":"batch-a"}' "$base/api/reconciliation-runs"
  request 404 -H "$token_a" "$base/api/reconciliation-runs/does-not-exist"
  request 404 -H "$token_a" -H 'Content-Type: application/json' \
    -d '{"batchId":"does-not-exist"}' "$base/api/reconciliation-runs"
  request 400 -H "$token_a" -H 'Content-Type: application/json' \
    -d '{"batchId":"   "}' "$base/api/reconciliation-runs"
  request 400 -H "$token_a" -H 'Content-Type: application/json' \
    -d '{}' "$base/api/reconciliation-runs"
  request 422 -H "$token_a" -H 'Content-Type: application/json' \
    -d '{"batchId":"batch-duplicates"}' "$base/api/reconciliation-runs"
fi

echo "$mode HTTP status checks passed. Inspect JSON against docs/api-contract.md; tests must verify contents."
