# E2B Template - Next.js Pages Router

This template provides a Next.js 15 Pages Router environment with shadcn/ui components for the AlgorithmShift code builder.

## Template Information

- **Template ID**: `usxtwy9s44vkg3nw3xil`
- **Template Name**: `as-nextjs-pages-router`
- **Stack**: Next.js 15 + React 19 + TypeScript + Tailwind + shadcn/ui

## Rebuilding the Template

**Preferred (GHCR as source of truth):** push the image to GHCR, then import into E2B:

```bash
cd apps/backend
set -a && source .env.local && set +a
npm run sandbox:image:push   # or rely on CI sandbox-image.yml
export E2B_GHCR_IMAGE_REF=ghcr.io/algorithm-shift/as-nextjs-pages-router:<sha>
npm run e2b:template:import-ghcr
```

**Legacy (local Docker build on E2B):**

```bash
cd apps/e2b-template
e2b template build
```

This rebuilds the existing template (ID is stored in `e2b.toml`).

## Template Configuration

- **`e2b.Dockerfile`** - Docker build instructions
- **`e2b.toml`** - E2B configuration (template ID, build settings)
- **`scripts/warm-next-dev.sh`** - Image-build step that runs `next dev` and curls `/` to bake a Turbopack dev cache into `.next/`

## Image pre-warm (`.next` cache)

During `docker build`, after the template baseline is committed, `scripts/warm-next-dev.sh` briefly starts `npm run dev` on port 3999, waits for the home page to compile, then stops. The resulting `.next/cache` is shipped in the GHCR image used by E2B, Modal, Blaxel, and Daytona.

This speeds up **pool pre-warm** and cold `npm run dev` starts. It does **not** replace the backend boot sequence: S3 file restore, `.env.local` injection, and `ensureDevServerForBoot` still run after sync.

Expect roughly **+30–90s** Docker build time and **+50–150 MB** image size when the warm layer is rebuilt.

**Validate locally:**

```bash
cd apps/e2b-template
docker build -f e2b.Dockerfile -t sandbox-warm-test .
docker run --rm sandbox-warm-test ls -la /app/.next/cache
```

**Rollout after merge:** CI `sandbox-image.yml` pushes a new SHA tag. Pin `MODAL_IMAGE_TAG` and `DAYTONA_SANDBOX_IMAGE` to that SHA, re-run `e2b:template:import-ghcr` for E2B, re-register Blaxel if needed, then drain warm pools so new VMs pick up the image. Compare `[sandbox:devServer]` pool startup logs before/after.

## Backend Integration

Update your backend `.env`:

```bash
E2B_TEMPLATE_ID=usxtwy9s44vkg3nw3xil
```

## Structure

```
e2b-template/
├── e2b.Dockerfile       # Docker build (E2B v2)
├── e2b.toml            # Template config (auto-generated)
├── scripts/            # Image-build helpers (warm-next-dev.sh)
├── pages/              # Next.js Pages Router
├── components/         # shadcn/ui components
├── styles/             # Global CSS (Tailwind)
├── lib/                # Utilities
└── hooks/              # React hooks
```

## Legacy Files (No Longer Used)

- `template.ts.legacy` - Old v1 programmatic build
- `build.dev.ts.legacy` - Old v1 dev build script
- `build.prod.ts.legacy` - Old v1 prod build script

These files used the deprecated E2B v1 API and are kept for reference only.

## Pages Router Only

This template uses **Next.js Pages Router exclusively**. There is no `app/` directory to avoid confusion with App Router.

For App Router support, create a separate template.

## Platform auth

Web auth source lives in this directory. The sandbox **base image excludes**
auth files; [`provisionAuthForApp`](../../backend/src/services/auth/provisionAuth.ts)
reads from here and writes to S3 (`_integrations/`) at app create / copy /
implement self-heal / manual `POST /apps/:id/auth/provision`.

**Provision bundle (16 files):** `middleware.ts`, `lib/auth*.ts`,
`pages/_app.tsx`, auth UI pages, `pages/api/auth/*` (signup from
`signup.ts.tmpl`), `lib/authorize.ts.tmpl`, `types/next-auth.d.ts.tmpl`.

**Not provisioned:** `lib/db.ts` (boot-seeded), `pages/index.tsx` (template home in image),
`pages/api/mobile/auth/**` (mobile scaffold stays in image). `pages/_app.tsx` ships in the
image for empty-S3 boots; auth re-provision overwrites the S3 copy from this tree.

**Local dev:** resolve templates before `npm run dev`:

```bash
npm run auth:local   # emits signup.ts, authorize.ts, next-auth.d.ts
npm run dev
```

Re-provisioning overwrites the S3 copy from this tree. Agents may extend
`middleware.ts` `PROTECTED_PREFIXES` — re-provision resets to template default.
