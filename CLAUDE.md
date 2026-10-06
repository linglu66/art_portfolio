# CLAUDE.md — fishlooker.com (art portfolio)

Solo project. Ling (fishlooker) is an NYC-based illustrator / comic artist. You are
the only developer here. This file is your memory of how the project works — keep it
current when you learn something non-obvious.

## Stack & structure
- Next.js 15 (App Router) + TypeScript + Tailwind. Content-driven from files under `content/`.
- Key routes:
  - `/` (home) and `/markets` both render **`components/markets-page.tsx`** (shared component —
    edit that one file to change either page). Home used to be the `portfolio.yaml` masonry grid;
    that old grid now lives only in git history.
  - `/shop` — storefront driven by `content/products.json` (see Stripe below).
  - Other content routes: `/comics`, `/drawings`, `/creative-tech`, `/projects`, `/about`.
- Content files:
  - `content/portfolio.yaml` — pieces for the (former) home grid / `/piece/[id]` pages.
  - `content/products.json` — shop products.
  - `content/projects.yaml` — creative-tech projects.
- Page metadata (title, Open Graph) lives in **`app/layout.tsx`**, not per-page.

## Deploy — just push
- **`git push` to the `vercel-deploy` branch triggers the deploy** via Vercel's GitHub
  integration. No CLI step. Vercel builds on its own servers.
- Remote: `git@github.com:linglu66/art_portfolio.git`. `main` is the GitHub default.
  Confirm with Ling whether `vercel-deploy` or `main` is Vercel's *production* branch before
  assuming a push goes live (it may only produce a preview URL).
- The `npm run deploy` script (`gh-pages -d out`) is a legacy GitHub Pages path — not the
  current deploy flow.
- Commit message co-author line to end commits with:
  `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`

## Building locally
- Use **npm** on this branch. `package-lock.json` is the only tracked lockfile here, so that's
  what Vercel installs with. (`main` also tracks a `pnpm-lock.yaml` — do NOT let one appear on
  `vercel-deploy`; adding it would silently switch Vercel to pnpm.)
- Image optimization is ON on this branch, so `sharp` must actually build. Recent npm defers
  install scripts: if you see `npm warn install-scripts ... sharp`, run
  `npm install-scripts approve sharp`. That writes an `allowScripts` block into `package.json` —
  revert it (`git checkout -- package.json`), it's a local-machine concern, not a repo change.
- **On macOS this is fine** — `npx next build` and `npx next dev` both work (verified 2026-09-09).
  The warning below applies to Ling's Windows machine only.
- On Windows, a running dev server locks `.next`. `npx next build` fails with
  `EPERM: operation not permitted, open '...\.next\trace'`. This is a file lock, not a code bug.
- `npx tsc --noEmit` reports pre-existing errors for `@/content/*.yaml` imports and `js-yaml`
  (handled by Next's webpack loader at build time). Ignore those; they're not real.
- To verify a change, trust the Vercel build (watch it / `/vercel:logs`) rather than building locally.

## Images — watch case & filenames (IMPORTANT)
- Images live in `public/images/` (and `public/images/product_photos/`, `.../markets/`,
  `.../workshops/`). Referenced as `/images/...`.
- Ling frequently drops new image files with **capitalized, spaced, or typo'd names**
  (e.g. `Double blossom_lightbg.png`, `Talisman Combo——2A.png`, `Angel.png`, `duckstack (2).png`).
- **Vercel's Linux filesystem is case-sensitive** — always rename new assets to clean
  lowercase `snake_case` (e.g. `talisman_combo_2a.png`) and reference them exactly, or images
  break in production even though they work on local Windows.
- When Ling says "use the new X image, drop the old one," the new file usually has a variant
  name; find it (`ls | grep -i x`), replace the old reference, and delete the stale file.
- Check aspect ratios of new images with Python PIL to set `aspectRatio` correctly:
  `python3 -c "from PIL import Image; print(Image.open('f.png').size)"`.

## Markets/home gallery (`components/markets-page.tsx`)
- Gallery is an `artSections` array; each section has `{ title, cols, images[] }`.
  `cols` is a literal Tailwind class string — must stay a literal (never built dynamically),
  or Tailwind won't emit the utility.
- **Responsive column counts (2026-09-09):** every section is
  `columns-1 md:columns-2 lg:columns-3` (+ `xl:columns-4` for "risograph prints").
  So: phone 1 col → **tablet (768–1023px) 2 cols** → laptop 3 → wide 4. Previously these jumped
  from 1 straight to 3–4 at `md`, which was far too cramped on an iPad. Keep `md:columns-2` on any
  new section you add.
- Layout: slim sticky text sidebar on the left (`md:sticky md:top-8 md:self-start`), big masonry
  gallery on the right (`grid md:grid-cols-[1fr_5fr]`, container `max-w-[2000px]`).
- Section headings use a dotted bottom rule.

## Home page gallery is edited at /admin (not in code)

The gallery used to be a hardcoded `artSections` array in `markets-page.tsx`. It now lives in
**Vercel Blob** and is edited on the live site at `fishlooker.com/admin` — no redeploy needed.

- `lib/gallery.ts` — types, `SEED_GALLERY` (the fallback / first-run content), `COLUMN_CLASSES`,
  and `parseGallery()`. **Editing the seed array does not change the live site** once a gallery
  has been saved to Blob; the seed is only used when Blob is empty or unreachable.
- `lib/gallery-store.ts` — Blob read/write. Reads are wrapped in `unstable_cache` tagged
  `gallery`; saving calls `revalidateTag`, which is what makes an edit show up immediately on a
  statically-prerendered `/`. `/` and `/markets` also carry `export const revalidate = 300` as a
  backstop so a missed purge self-heals in 5 minutes.
- `lib/admin-auth.ts` — single password (`ADMIN_PASSWORD`) exchanged for an HMAC-signed,
  14-day, HttpOnly cookie. No user accounts, no session store.
- `app/api/admin/{login,logout,gallery,upload}` — all guarded by `isAuthenticated()`.
  **Uploads go browser → Blob directly** via `@vercel/blob/client`; the file never passes through
  a function, which is deliberate (a serverless body caps at 4.5MB and Ling's photos are bigger).
- `app/admin/page.tsx` — the editor. Up/down buttons rather than drag (used on a phone).

Things that will bite you:
- **`cols` is gone.** Sections store `maxColumns: 2 | 3 | 4` and `COLUMN_CLASSES` maps it to a
  literal Tailwind string. Never let a class name become editable data — Tailwind can only emit
  classes it can see in source.
- **Every fetch to `/api/admin/*` needs a trailing slash**, same as `/api/checkout/` — otherwise
  `trailingSlash: true` 308-redirects it.
- `parseGallery()` drops anything malformed and `isAllowedSrc()` only permits `/images/...` paths
  and `*.public.blob.vercel-storage.com` URLs, so a stored value can never point `next/image` at
  an arbitrary host. Validate on write *and* read; don't loosen this.
- New gallery images live in Blob, **not** in `public/images/`. Uploads are renamed to lowercase
  `snake_case` on the way in, so the case-sensitivity trap above is handled automatically for
  them — but it still applies to anything committed to `public/images/` by hand.

### Env vars this needs
| var | where | what |
|---|---|---|
| `BLOB_READ_WRITE_TOKEN` | added automatically when a Blob store is connected to the project | storage |
| `ADMIN_PASSWORD` | set by hand in Vercel → Settings → Environment Variables | the /admin password |
| `ADMIN_SESSION_SECRET` | optional | signing key; falls back to `ADMIN_PASSWORD` |

Without `BLOB_READ_WRITE_TOKEN` the site still renders `SEED_GALLERY` and `/admin` shows a
banner with saving disabled — that is the intended local-dev experience. To run the editor
locally: `ADMIN_PASSWORD=whatever npx next dev`.

## Shop & Stripe
- Products: `content/products.json`, typed by `lib/products.ts`. Each product needs
  `priceIds: { test, live }` = Stripe **Price** IDs. Checkout (`app/api/checkout/route.ts`)
  picks the ID matching the secret key's mode; the client only sends slug + quantity, so Stripe
  is the source of truth for the amount. The `price` string in JSON is display-only.
- A product with **both priceIds empty shows "coming soon"** (`isUnlisted`) and can't be bought.
- `.env.local` (gitignored) holds a **live** `STRIPE_SECRET_KEY` and publishable key, so you
  *can* create Stripe products/prices from here. To add a sellable product:
    `set -a && . ./.env.local && set +a && node scripts/create-stripe-products.mjs`
  The script is idempotent — it skips anything that already has a Price ID for the key's mode,
  creates product+price for the rest from the `price` string, and writes the IDs back into
  `content/products.json`. It creates **live** objects, so check Stripe for an existing product
  of the same name first (`stripe.products.list`) to avoid duplicates.
  Never print the key's value; never ask Ling to paste a secret key into the chat.
  **On the Mac the key lives in `~/.env.local` (home folder, shared across projects), not the repo.**
  It's a *restricted* `rk_live_` key (Products + Prices write only). Load with
  `set -a && . ~/.env.local && set +a`. If it's gone, ask Ling to make a new restricted key.
- To change the price of an existing product, don't blank its priceIds (the script would make a
  duplicate product) — create a new price on the existing Stripe product, set it as
  `default_price`, archive the old price, and write the new ID into products.json.
- **Pushing from the Mac:** remote is HTTPS; auth is via `gh` (installed 2026-09-29 at
  `/opt/homebrew/bin/gh` — not on PATH, use the full path). `git push` works through it.
- Ling works from two machines: **always `git fetch` and check `HEAD..origin/vercel-deploy`
  before starting**, or you'll redo work that's already on GitHub.
- **Shop photos live in `public/images/lightbg/*_lightbg.png`** (Ling's light-background scans).
  Use those for products; only fall back to `product_photos/` if there's no lightbg scan.
- `stripe` npm package (^20) is installed. Shipping is a flat `SHIPPING_CENTS` (currently $7),
  waived by codes in `FREE_SHIPPING_CODES` (`FREESHIP`, `MARKET`).

## Working style with Ling
- Fast, iterative visual tweaks — expect many small follow-ups (sizing, ordering, labels).
- Ling moves quickly and interrupts; keep changes small and committed in logical batches.
- She uses relative language ("bigger", "mix it up", "move it up") — make a confident concrete
  choice and note what you did rather than over-asking.
