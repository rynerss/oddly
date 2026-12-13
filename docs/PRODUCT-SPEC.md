# Oddly — Product Spec (v0.1.0 prototype)

Working title **Oddly** (placeholder, rename freely). One phone, no accounts, no setup. Pick a lane, add names, pass the phone, play, reveal, score, rematch.

## Lanes

| Lane | Players | Theme | Notes |
|---|---|---|---|
| Couples | 2 | `night` — dark, candlelit | Intimate/funny/a little spicy. Only layout where private handoffs are the default every turn. |
| Friends | 3–8 | `party` — bright | Bluffing, accusation, banter. |
| Gatherings | 4–20 | `party` — bright | `familyFriendly` forced on; `quickDeal` on by default. Team Clash plays in this lane. |

## Modes

### Playable in this build

**Odd One Out (`odd-one-out`, Friends + Gatherings, free)**
Everyone privately sees the same secret word except 1–3 impostors (clamped to leave ≥2 crew). Options: discussion timer (Off / 1:00 / 1:30 / 2:00), Blind Impostor (impostor sees only the category), quick-deal (skip handoff screens, for big groups). One clue word each aloud → discuss → group taps accusation(s) → impostor gets one multiple-choice guess at the word (4 options incl. the real word + same-category decoys). Scoring: crew +1 each if every impostor caught; surviving impostors +2 each; correct guess +2 bonus (even if caught).

**Odd One Out for Two (`odd-one-out-two`, Couples, free)**
Four words: three come from one category, one from another. Both partners see the same four words, agree out loud, then tap the stranger together. Both partners score +1 when they find it; a miss scores nothing. No handoff — one screen, one tap.

**Same Question, Different Question (`same-question`, Friends + Gatherings, free)**
Everyone sees the same question except one player, who sees a slightly different one. All answer aloud; group taps the answer that felt off. Scoring mirrors Odd One Out (crew +1 / odd player +2).

**Who Said Sorry First? (`who-said-sorry-first`, Couples, free)**
"Who is more likely to…" prompts. Both partners pick secretly, one at a time (picker cannot pick themselves — the tile is shown as "You" and disabled). Match = both pick the same person → +1 each.

**Know Me (`know-me`, Couples, free)**
Partner A answers about themselves privately from 3 options; Partner B (after a handoff screen) guesses A's answer. Exact match → +1 each. Actor rotates by round number.

**Deeper (`deeper`, Couples, free)**
Card deck escalating Sweet → Spicy → Deep. Player picks a starting heat in setup; deck is ordered light→deep; "Warmer" jumps to the next heat tier; "Next card" advances; "End the night" finishes. Cards may carry an optional `followUp` prompt shown under the card.

**Dare Dice (`dare-dice`, Couples, free)**
Roll a die → intensity 1/2/3 → a dare of that intensity. Complete it (+1 to roller) or spend one of 3 Skip Tokens. Rollers rotate. Low-stakes only.

**Hot Seat (`hot-seat`, Friends + Gatherings, free)**
One player answers a multiple-choice question privately; every other player predicts that answer, one hand-off at a time. Each correct prediction scores +1; if nobody lands it, the sitter gets +1.

**Team Clash (`team-clash`, Gatherings, free)**
The app splits the seats into Team One and Team Two (alternating) and hides one impostor in each team. Both teams get the same word; impostors see only the category. Teams say one clue each out loud, then each team accuses one player from the other team. A team that lands the other team's impostor scores +1 each; an impostor nobody accuses escapes with +2. Both sides can score in one round.

### Designed, not playable this build

None. Every mode in the picker starts a round (`available: true` for all nine in `src/game/modes.ts`).

## Core loop & flows

1. **Splash / lane picker** (`src/app/index.tsx`) — three lane cards, game-night count, streak, pack count. Header links to Packs and Settings.
2. **Mode picker + rules** (`src/app/modes/[lane].tsx`) — Free/Coming-soon chips, player range, "2 min rounds". Tapping a mode opens a sheet: rules steps, pack chip, avatars, **Start round**, and **20-second look** (stepped "how to play" walkthrough at `src/app/how/[mode].tsx` — a tap-through of the 3–4 real steps, not a video).
3. **Player setup** (`src/app/setup.tsx`) — names (prefilled Sam/Alex/Noor/… so a first game needs zero typing), avatar picker (tap avatar to cycle the 12 SVG avatars), add/remove guests up to the seat limit, round settings (impostors stepper, blind impostor, timer, heat, family-friendly, pack picker, quick deal), then **Start the round**. Duplicate/empty names block start with a message.
4. **Pass-the-phone privacy** — `HandoffScreen` ("Hand the phone to Sam / Everyone else: eyes up"), then `HoldToReveal`: hold the circle to see the secret; releasing starts a ~2s auto-hide countdown with a "Got it · N" button so nobody can linger and nobody is stranded. Screen-reader activation also reveals (then auto-hides).
5. **Round screens** — turn order, category chip, discussion `TimerRing` (90s default for group modes), clue capture (optional, for the share card), question displays. All answering is on-device; there is no per-player device.
6. **Vote** (`src/screens/VoteView.tsx`) — tap-to-accuse tiles, selection count, clue-logging for the share card. Reveal is gated until a valid selection exists.
7. **Impostor guess** — multiple-choice word guess after the vote, whether caught or not.
8. **Result** (`src/app/result.tsx`) — headline (crew wins / impostor escapes / you matched / cards in), the answer, per-round points, game-night total, streak, share section, a gentle Support nudge, **Rematch** (bottom sheet: same players/settings, "Deal again" = next round; "Change mode" ends session) and **Change mode**.
9. **Screens:** Packs/store (`store.tsx` — free pack browser), Support (`support.tsx` — optional tips via Paystack/NOWPayments), Settings (`settings.tsx`), Challenge (`challenge.tsx`).

**Rematch in ≤2 taps:** Result → Rematch → Deal again.

## Acceptance tests (verified by hand in the web build)

- **Four people, Odd One Out, < 3 min, no instructions:** lane → mode → rules sheet → setup (names prefilled) → hold-to-reveal ×4 → clues → vote → guess → result. Done with the prefilled roster in well under 3 minutes; the rules are on the sheet and every screen names the next action.
- **Two partners, Know Me, first reveal < 60s:** lane → mode → setup → Start → answer → handoff → guess → reveal. Also driven for Who Said Sorry First and Deeper.

## Monetization

- **The game is payless.** Every mode, every pack and every seat count (up to each lane's maximum) is free for everyone, forever. There is no paywall, no subscription and no account — `canPlayMode`/`canUsePack` always return true and `seatLimit` returns the lane maximum (`src/state/GameProvider.tsx`).
- **Optional one-time tips** keep it free: the Support screen (`src/app/support.tsx`) opens public **Paystack** (fiat) or **NOWPayments** (crypto) donation links with the supporter-chosen amount and email templated in (`src/platform/donations.ts`, env-configured — see `PAYMENTS.md`). A tip buys nothing in-game, so no secret keys, no backend and no webhook verification are needed; providers handle receipts/refunds on their own pages.
- The Packs screen is a free pack browser (pick the pack for the next round); the result-screen card is a gentle "support us" nudge, not an ad.

## Growth & sharing

- **Share card** (`src/ui/ShareCard.tsx`): 4:5 card for chat thumbnails, critical content in a centre-safe band for 9:16 Reels export. Group variant: "Same word. One impostor." headline, player avatars, logged clues, and a **hidden answer** ("▇▇▇▇") the viewer taps to reveal. Couple variant shows the headline/answer directly.
- **Challenge link** (`src/game/link.ts`): `oddly://challenge?v=1&m=…&p=…&s=<seed>&n=<players>` plus a web link on the live build (`EXPO_PUBLIC_SITE_URL`, default `https://oddly-livid.vercel.app/challenge?…`). Opening it deals the identical round (same seed → same word/impostor for Odd One Out; verified in tests) with prefilled, renamable players. Short 5-char display code (`NXKFH`) shown on the card.
- **Share card image** (`src/platform/shareImage.ts`): captures the on-screen card as a PNG and opens the system share sheet; on web, where file sharing is limited, the image downloads instead.
- **Streaks / game-night counter:** local only (`recordRoundPlayed` in `src/game/session.ts`): game nights count sessions, streak = consecutive days, shown on home, result and settings. No social network, no accounts.
- Reveal animations and sounds are screen-record friendly (chunky buttons, big type, haptics + a reveal sting).

## Visual & sound design

- Warm flat illustrated SVG avatars (12 specs in `src/ui/Avatar.tsx`: varied skin tones, hair styles, glasses/earrings — no external images, no copied characters).
- Bold rounded type: Baloo 2 (display) + Nunito (body), loaded via `@expo-google-fonts`.
- Chunky tactile buttons: bordered, offset-edge (primary edge colour), large touch targets, one-handed.
- **Dual themes:** `party` (bright cream/orange/teal) for Friends/Gatherings; `night` (deep plum, amber primary, rose accent) for Couples — candlelit and readable in dim rooms. Both are high-contrast; status is never colour-only (icons + labels + shapes).
- Haptics (`expo-haptics`) + locally generated WAV sounds (`assets/sounds/`, `scripts/generate-sounds.mjs`: tap/reveal/win/lose/tick) via `expo-audio`. Both toggleable in Settings.
- Original content only — no Splash name/art/word lists.

## Technical

- Expo SDK 58 / React Native 0.88 / React 19, Expo Router file routes under `src/app/` (every file is a screen; non-route code lives outside `src/app/`).
- Local state only: `GameProvider` (context) + AsyncStorage persistence for prefs/stats. Fully offline; content packs are bundled JSON (see `docs/CONTENT-PACKS.md`) — remote pack delivery is a data swap behind the same loader, not built in this prototype.
- Deterministic engine: seeded RNG (`src/game/random.ts`); rounds are pure functions (`src/game/rounds.ts`, `scoring.ts`) unit-tested with `node:test` (`src/game/engine.test.ts`, `src/content/content.test.ts`, `src/i18n/i18n.test.ts`).
- Accessibility: large-text toggle ("Bigger type"), accessibility labels/roles/states on every control, screen-reader-friendly hold-to-reveal, colour-blind-safe palettes (good/bad also carry icons/text), min 44pt targets.
- Localization: EN source dictionary + complete ES UI dictionary (`src/i18n/`), key-by-key fallback; pack content localised separately by `language` tag.

## Commands

```bash
npm test            # engine + content + i18n tests
npx tsc --noEmit    # typecheck
npx expo start      # dev server (web build used for verification)
npm run sounds      # regenerate bundled WAV effects
```
