#!/usr/bin/env bash
# Decrypts secrets.enc.yaml (SOPS + age) into a local .env for docker compose.
# Requires an age private key that can decrypt secrets.enc.yaml — either at
# the sops default location (~/Library/Application Support/sops/age/keys.txt
# on macOS, ~/.config/sops/age/keys.txt on Linux) or via $SOPS_AGE_KEY_FILE /
# $SOPS_AGE_KEY.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

sops --decrypt --output-type dotenv secrets.enc.yaml > .env
echo "Wrote .env from secrets.enc.yaml"
