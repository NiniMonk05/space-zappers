# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Space Zappers is a browser-based Space Invaders game built with React, TypeScript, and Nostr integration. Players pay 21 sats via Lightning to play, with scores published to Nostr for a decentralized leaderboard.

## Tech Stack

- **React 18** + **TypeScript** + **Vite**
- **TailwindCSS 3** + **shadcn/ui** (Radix-based components)
- **Nostrify** for Nostr protocol integration
- **TanStack Query** for data fetching/caching
- **Lightning payments** via LNbits webhook + invoice generation

## Commands

```bash
npm run dev      # Start game (8088) + score service (8089) concurrently
npm run build    # Production build (outputs to dist/)
npm run test     # Full validation: TypeScript check, ESLint, Vitest, then build
npm run deploy   # Build and deploy via nostr-deploy-cli
```

### Local Development Setup
1. Create `.env.local` with:
   ```
   GAME_NSEC=nsec1...
   VITE_GAME_PUBKEY=<64-char-hex-pubkey>
   LNBITS_URL=https://<lnbits-host>
   LNBITS_INVOICE_KEY=<game wallet invoice key>
   ```
2. Run `npm run dev` - starts both frontend and score service
3. Access game at http://localhost:8088

Always run `npm run test` after making changes to validate TypeScript, linting, and tests pass.

## Architecture

### Core Game Files
- `src/pages/Game.tsx` - Main game page with payment flow, keyboard handling, game loop
- `src/components/GameCanvas.tsx` - Canvas rendering with pixel art sprites
- `src/lib/gameEngine.ts` - Game state, physics, collision detection
- `src/lib/audioEngine.ts` - Sound effects and background music
- `src/lib/keys.ts` - Which keys belong to the game, and which to dialogs, menus and text fields
- `src/lib/spatialNav.ts` - Arrow keys move focus between buttons (menus, dialogs) for TV remotes
- `src/lib/tvMode.ts` - TV mode (`?tv=1`): auto-fire, big 10-foot UI, no cursor; desktop unchanged

### TV Mode (`?tv=1`)
For the TV in the lounge (Sofa launcher, SofaBaton remote: arrows, OK = Enter, Back = Escape, one key at a time).
The cannon fires by itself, the header's small buttons move into the start/pause/game-over menus, and
page chrome and dialogs are enlarged with CSS `zoom` (`tvZoom()`). In every mode: the main button of each
screen gets focus, arrows move focus between buttons, Escape/`p` pause, and leaving the window pauses.

### Nostr Integration
- `src/components/NostrProvider.tsx` - Nostr context setup
- `src/hooks/useNostrPublish.ts` - Publish events to Nostr
- `src/hooks/useGameScores.ts` - Query leaderboard (kind 30762 via Gamestr)
- `src/hooks/usePaymentConfirmation.ts` - Listen for payment events (kind 8550)
- `src/components/LeaderboardEntry.tsx` - Displays player name via profile lookup

### Score Service
The `score-service/` directory contains a Node.js API that signs score events with the game's private key (GAME_NSEC). This prevents players from faking scores.

### Lightning Payment Flow
1. User clicks "Pay 21 sats" → `src/hooks/useInvoicePayment.ts` calls `POST /api/invoice`
2. `score-service/invoices.js` creates the invoice on LNbits with `LNBITS_INVOICE_KEY` (server-side env only)
3. Frontend polls `GET /api/invoice/<payment_hash>` and starts the game when it returns `paid: true`
4. Never put an LNbits key (or any secret) in a `VITE_*` variable: Vite bakes those into the public bundle

### NWC (Nostr Wallet Connect)
- `src/hooks/useNWC.ts` - NWC connection management
- `src/hooks/useNWCContext.ts` - React context for NWC
- `src/hooks/useWallet.ts` - Unified wallet interface (NWC + WebLN)
- Connections stored in localStorage (`nwc-connections`, `nwc-active-connection`)
- Persists indefinitely until user disconnects or clears browser data
- Payment priority: NWC → WebLN → Manual invoice

### Event Kinds (see NIP.md)
- **Kind 30762**: Game scores ([Gamestr spec](https://gamestr.io/developers)) - signed by game, not player
- **Kind 8550**: Payment confirmations from webhook

### Provider Hierarchy (App.tsx)
QueryClientProvider → AppProvider → NostrProvider → NWCProvider → UnheadProvider

## Project Structure

```
src/
├── components/
│   ├── ui/              # shadcn/ui components
│   ├── auth/            # Login, signup, account switching
│   ├── comments/        # Nostr comment system
│   └── GameCanvas.tsx   # Game rendering
├── hooks/               # Custom React hooks (useNostr, useAuthor, etc.)
├── lib/                 # Utilities (gameEngine, audioEngine, etc.)
├── pages/               # Route components
└── contexts/            # React contexts
```

## ESLint Custom Rules

Custom rules in `eslint-rules/`:
- `no-inline-script` - Blocks inline `<script>` tags in HTML
- `no-placeholder-comments` - Flags "// In a real..." comments
- `require-webmanifest` - Ensures web manifest link exists

## Key Patterns

### Querying Game Scores
```typescript
// Scores are queried by game author pubkey (relays don't index #game tag)
const GAME_PUBKEY = import.meta.env.VITE_GAME_PUBKEY;
const events = await gamePool.query([{ kinds: [30762], authors: [GAME_PUBKEY], limit: 100 }], { signal });
```

### Publishing Scores (via API)
```typescript
// Client calls score service API, which signs with GAME_NSEC
await fetch('/api/publish-score', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ playerPubkey, score, level }),
});
```

### User Authentication
```typescript
const { user } = useCurrentUser();
if (!user) return <LoginArea />;
```

## Testing

- Uses Vitest with jsdom environment
- Wrap components in `TestApp` for required providers
- Test files: `*.test.tsx` alongside components

## Production URLs

- **Primary**: https://spacezappers.com (may become https://lnvaders.com in future)
- **Local dev**: http://localhost:8088
- **Container**: http://localhost:3001

## Docker Deployment

**IMPORTANT**: Do NOT deploy to production unless the user explicitly asks. The user often tests changes on localhost:8088 first before deploying.

The container is defined in the apps-stack docker-compose of the BenGWeeks/black-panther repo, not in this repository. It runs on the server `black-panther`, where the live checkout is `/opt/black-panther`. That checkout is owned by the `services` user, and Docker needs root (log in as `benadmin` and use sudo).

**The build is pinned to a commit.** `apps-stack/docker-compose.yml` builds from `https://github.com/NiniMonk05/space-zappers.git#<commit>`, so a deploy means:
1. Merge here. The commit to deploy is `main`'s merge commit.
2. Open a PR on BenGWeeks/black-panther that moves the pin to that commit (one line, like black-panther#97 and #108), and merge it.
3. On black-panther, bring `/opt/black-panther` up to date (`sudo -u services git pull`). The checkout may hold local commits, so rebase rather than reset.
4. Rebuild and restart, as below.

**Prerequisites**: `GAME_NSEC` (score signing), `LNBITS_URL` and `LNBITS_INVOICE_KEY` (payments) must be passed to the `space-zappers` service from `/opt/black-panther/apps-stack/.env`. Missing values disable the matching endpoint (503) rather than stopping the service.

```bash
# Build the new image (--no-cache so the nginx package is reinstalled, not reused from an old layer)
cd /opt/black-panther/apps-stack
docker compose build --no-cache space-zappers

# Recreate only this container
docker compose up -d --no-deps --force-recreate space-zappers

# Verify score service started (should show "Score service listening on 127.0.0.1:3002" and "Invoices: enabled (21-21 sats)")
docker logs space-zappers --tail 5

# Verify container is running locally (should return 200)
curl -s -o /dev/null -w "%{http_code}" http://localhost:3001

# Verify production site is working
curl -s -o /dev/null -w "%{http_code}" https://spacezappers.com
```

The container runs on port 3001 and includes both nginx (serving static files) and the score-service API.

## Icon Generation

To regenerate the apple-touch-icon.png from the favicon.svg (e.g., after updating the favicon):

```bash
npx resvg-cli --fit-width 180 --fit-height 180 public/favicon.svg public/apple-touch-icon.png
```

## Important Notes

- Always read AGENTS.md for detailed Nostr integration patterns
- Check NIP.md for custom event kind specifications
- See WEBHOOK.md for LNbits webhook setup documentation
- See [docs/TROUBLESHOOTING.adoc](./docs/TROUBLESHOOTING.adoc) for known issues and solutions
- Game costs 21 sats to play (free mode available for testing)
- Scores only publishable for paid games
- Do not deploy to the docker container before we confirm it's working locally
- Use npm run test before committing and pushing (or deploying)
- When coming across a problem and finding a solution relevant to end users/administrators, document it in docs/TROUBLESHOOTING.adoc (single table with Problem/Solution columns)
- Always check the GitHub actions runs after pushing
- Always check the GitHub action runs after pushing to GitHub
- `DialogContent` requires a `DialogTitle` for the component to be accessible for screen reader users.