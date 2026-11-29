# Golden Break · שבירת זהב

Mobile-first eight-ball — **Stage 1** local pass-and-play, plus **Stage 2** accounts, coins, shop, and Supabase-backed economy (no online matchmaking yet).

## Run locally

```bash
npm install
cp .env.example .env.local   # optional for Stage 2 auth/shop
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Local **pass & play** works with no login. Shop, coins, daily bonus, and profile require Google sign-in when Supabase env vars are set.

## Verification

```bash
npm test
npm run lint
npm run build
```

## Supabase setup (project owner)

Do **not** commit secrets. Create your own free [Supabase](https://supabase.com) project:

1. **New project** (free tier) and note **Project URL**, **anon key**, and **service role key** (Settings → API).
2. **Authentication → Providers → Google**: enable Google OAuth. Add redirect URL:
   - `http://localhost:3000/auth/callback` (local)
   - `https://YOUR_PRODUCTION_DOMAIN/auth/callback` (production)
3. **SQL Editor**: run in order:
   - `supabase/migrations/20251129000000_stage2_schema.sql`
   - `supabase/seed_catalog.sql`
4. Copy keys into `.env.local` (see `.env.example`).
5. Redeploy or restart `npm run dev`.

### Schema overview

| Table | Purpose |
| --- | --- |
| `profiles` | Player display, equipped cue/table, referral code |
| `game_settings` | Economy defaults (mirrors `src/config/economy.ts`) |
| `cues`, `table_skins` | Shop catalog |
| `user_cues`, `user_table_skins`, `user_tables` | Ownership / unlocks |
| `coin_ledger` | **All** balance changes (welcome, daily, shop) |
| `daily_bonus_claims` | One claim per Israel calendar day |
| `referrals` | Invite skeleton for Stage 3 rewards |

RLS allows players to read their own rows and public catalog; **writes to the ledger go through the Next.js API** using the service role (see `src/lib/economy/coins.ts`).

### Economy defaults (`src/config/economy.ts`)

- Starting coins: **1000** (once, server-side welcome ledger entry)
- Daily bonus: **300** (Asia/Jerusalem calendar day)
- Referral rewards: configured but payout logic completes in Stage 3
- High-stake table unlock: **2500** coins
- Rewarded ads: **TODO** — UI disabled, **no fake coins**

## Stage 2 features

- Google Auth only (Supabase)
- Lobby: balance, equipped cue/table, daily bonus, invite link (`?ref=CODE`)
- Shop: 10 cues (8+ original names), table skins, high-stake unlock
- Equipped cue affects **aim guide length** and **max shot power** in-game
- Equipped table skin changes felt/rail colors on the Phaser table

## Still out of scope (Stage 3+)

Online matchmaking, invite rooms, friends chat, leagues/XP, admin dashboard, real rewarded ads, referral payouts.

## Stage 1 notes

- Hebrew RTL default; English LTR toggle in lobby
- Deterministic 120 Hz physics in-repo; Phaser for render/input only
- Optional cue spin UI remains a Stage 1 TODO; spin **stats** display in shop for future use