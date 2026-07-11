# 🎰 Lotto Lab · לוטו

A Docker-based Israeli Lotto (Mifal HaPais) number generator built with **Next.js 14, React 18, TypeScript, Prisma and PostgreSQL**.

## Features

- **5 generation strategies** — pure random, hot numbers, cold & overdue, hot+cold mix, and a statistical profile that matches historic sum ranges and odd/even balance
- **Real statistics** — one click downloads the full official draw history from pais.co.il into the database; all history-based strategies use it
- **My tickets** — every generated ticket is saved; search by numbers, tag or date range
- **Draw history tab** — browse all official draws, search by numbers, date or draw id, with an *Update from Pais* button for the newest results
- **Export / import** — export selected tickets or your entire history as JSON, and import it back (or bring tickets from elsewhere)
- **Tagging** — attach free-form tags to any ticket (e.g. `birthday`, `office-pool`)
- **Bright, animated UI** — glossy lotto balls with spring pop-in, animated tabs, hover micro-interactions (respects `prefers-reduced-motion`)

## Quick start

Database credentials are encrypted with [SOPS](https://github.com/getsops/sops) (age backend) in `secrets.enc.yaml` — decrypt them to a local `.env` before bringing the stack up:

```bash
npm run secrets:decrypt   # writes .env from secrets.enc.yaml (needs the age key, see below)
docker compose up --build
```

Open http://localhost:3000, go to the **Draw history** tab and press **Update from Pais ⟳** to fill the database with the official draw history. Then generate away.

### Secrets / age key

`secrets.enc.yaml` decrypts with the age private key listed as a recipient in `.sops.yaml`. On the machine that generated it, the key lives at the SOPS default location (`~/Library/Application Support/sops/age/keys.txt` on macOS, `~/.config/sops/age/keys.txt` on Linux). To decrypt on another machine, copy that key file to the same path (or point `SOPS_AGE_KEY_FILE` at it), or add a new recipient with `sops updatekeys secrets.enc.yaml`. Never commit a decrypted `.env` or the age private key — both are covered by `.gitignore`.

## Local development (without Docker)

```bash
# start only the database
npm run secrets:decrypt
docker compose up db -d

cp .env.example .env   # note: uses localhost, not the docker-network `db` host — this overwrites the .env from secrets:decrypt
npm install
npx prisma db push
npm run dev
```

## Game rules encoded

Israeli Lotto: 6 unique numbers from **1–37** plus one strong number from **1–7**.

## Security scans (Docker)

The scanners run in pinned containers, so Gitleaks and Trivy do not need to be
installed on the host. The license command also installs package metadata in an
isolated Docker volume, so it does not require a host `node_modules` directory:

```bash
# Secrets in repository files (Gitleaks)
npm run security:secrets

# Dependency CVEs, misconfigurations and secrets (Trivy filesystem)
npm run security:source

# Production and development dependency licenses (Trivy filesystem)
npm run security:licenses

# Build and scan the final image, including Alpine OS packages
npm run security:image

# Run all three checks
npm run security:scan
```

Findings with `UNKNOWN`, `MEDIUM`, `HIGH`, or `CRITICAL` severity fail Trivy
with a non-zero exit code. Gitleaks also fails when it detects a secret. Local
`.env` files and the encrypted `secrets.enc.yaml` document are intentionally
excluded; both remain excluded from the Docker build context.

The image scan mounts the Docker socket so Trivy can inspect the locally built
`israeli-lotto:local` image. Only run repository-provided scanner definitions
that you trust, because access to the Docker socket is security-sensitive.

## Continuous integration

GitHub Actions runs on pushes to `main`, pull requests, and manual dispatches.
The workflow installs locked dependencies, generates the Prisma client, builds
the Next.js application and Docker image, and scans the repository history with
Gitleaks. It uses a nonfunctional CI database URL and requires no repository
secrets.

## Project layout

```
src/lib/strategies.ts        # generation strategies + statistics
src/lib/pais.ts              # fetch & parse the official Pais results CSV
src/app/api/generate         # POST: generate & save tickets
src/app/api/tickets          # GET search / POST manual add
src/app/api/tickets/[id]     # PATCH tags / DELETE
src/app/api/tickets/export   # GET JSON export (selected or all)
src/app/api/tickets/import   # POST JSON import
src/app/api/draws            # GET search official draws
src/app/api/draws/update     # POST: pull latest results from pais.co.il
src/app/api/stats            # GET hot/cold summary for the UI

.sops.yaml                   # SOPS encryption rule (age recipient) for secrets.enc.yaml
secrets.enc.yaml             # encrypted DB credentials, safe to commit
scripts/decrypt-secrets.sh   # decrypts secrets.enc.yaml -> .env (npm run secrets:decrypt)
```

## Notes

- The Pais CSV endpoint is `https://www.pais.co.il/lotto/lotto_resultsDownload.aspx`. If Pais changes the format, adjust `src/lib/pais.ts` (the parser is defensive and skips anything it can't read).
- Some cloud networks cannot connect to the Pais server. The updater retries the
  official endpoint and then uses the bundled `public/pais-lotto.csv` snapshot.
  Refresh that snapshot from the official endpoint when deploying newer draw data.
- Data persists in the `pgdata` Docker volume; `docker compose down -v` wipes it.
- This is for entertainment. Every combination has identical odds — statistics describe the past, not the future.
- **For personal use only. The creator takes no responsibility for its use and is not affiliated with, endorsed by, or connected to the real Mifal HaPais in any way.**
- `backend/` is unused legacy code left over from an earlier version of this project (it imports packages and local files that no longer exist). It's excluded from the TypeScript build via `tsconfig.json`'s `exclude` list rather than deleted; nothing in the Next.js app or Docker build references it.
