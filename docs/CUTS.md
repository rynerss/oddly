# Oddly prototype — what was cut or simplified, and why

Scope of this build: a clickable, fully playable prototype of the complete flow for **Odd One Out, Who Said Sorry First?, Know Me, Deeper, Same Question and Dare Dice**, plus store/support/settings/share/challenge screens. Everything below was deliberately cut or simplified for the prototype; nothing here is a silent omission — the product UI says "Coming soon" where it matters.

## Modes not playable in this build

| Mode | State | Why |
|---|---|---|
| **Hot Seat** | Shown in Friends/Gatherings as "Coming soon"; rules card and copy complete; tap does nothing | The brief's acceptance tests only require Odd One Out (4p) and Know Me (2p) end-to-end. Hot Seat needs its own prediction-vote round screen; shipping it half-built would break the "no instructions needed" bar. It's specced (3 steps in `src/i18n`, `available: false` in `src/game/modes.ts`) so it can be added as one round engine + one screen. |
| **Team Clash** | Shown in Gatherings as "Coming soon"; not playable | Needs team assignment UI, per-team secret screens and cross-team clue trading — the largest single piece of new UX in the brief, and Gatherings already plays Odd One Out/Same Question at 4–20 players without it. |
| **Odd One Out for Two** | Shown in Couples as "Coming soon"; not playable | The group engine already deals a same-category `decoyWord` for the impostor guess, but the couples variant (both get the word, app inserts a decoy clue, partners hunt it together) is a different round shape. Cut to protect the three required prototype flows. |

## Flow simplifications

- **Clue capture is optional and manual.** Odd One Out clues are spoken aloud; the app only logs them if the group taps "Log the clues for the share card" and types them at vote time. No voice capture — pass-the-phone party games shouldn't feel like they're recording you, and silent typing keeps the pace.
- **Impostor guess is multiple-choice (4 options), not free text.** Same-category decoys make it a real decision, it's one-handed, and it avoids spelling/accent friction ("normalizeWord" still strips accents for scoring). Free-text entry is a settings-level change if playtesting wants it.
- **Who Said Sorry First? forbids picking yourself.** The picker's own tile is disabled and labelled "You". The brief's loop is "both tap a pick secretly, app reveals the match" — mutual picks are the match, and self-picks would only create dead rounds. The engine ignores self-picks as a backstop.
- **Discussion timer doesn't auto-advance the game.** On expiry it shows "Time's up — go to the vote" and leaves the button to the group. Auto-advancing mid-argument kills the fun; the timer is a nudge, not a referee.
- **"20-second look" is a tap-through, not an animation/video.** It walks the mode's real steps (same copy as the rules card) with Next/"Let's play". A produced animation can replace it later without changing the flow.
- **Sheets are bounded in-screen panels, not native modals.** React Native `Modal` overflowed the web viewport during verification (buttons unreachable); the custom `Sheet` keeps everything reachable on web and native at phone sizes.

## Content & localization simplifications

- **7 packs ship, brief asked for ≥3 samples.** All 7 have ≥30 items (34–40) and validate in tests. Themes covered: food, travel, relationships, everyday/icebreakers. Work, movies and local-culture packs are not written yet — they're one JSON file each (see `docs/CONTENT-PACKS.md`).
- **UI is fully EN + ES; pack content is EN only.** Pack localization is by sibling pack (`language`/`region` tags), so nothing structural is missing, but no Spanish packs are bundled yet.
- **No remote/cloud pack sync.** Packs are bundled JSON. The brief marks cloud sync optional; the loader boundary in `src/content/index.ts` is where downloadable packs would slot in.

## Monetization simplifications

- **The game is payless; tips are external donation links.** Every mode, pack and seat count is free. The Support screen opens public Paystack/NOWPayments payment links with the chosen amount/email templated in (`src/platform/donations.ts`, setup in `PAYMENTS.md`). Because a tip unlocks nothing, there are no secret keys in the app, no backend, and no webhook/verification flow to build or secure.
- **There is no ad network.** The result screen shows a gentle "Support Oddly" nudge linking to the same donation screen — never an interruptive ad, and never between a reveal and the rematch button.
- **Seat counts are the lane maximums** (2 / 8 / 20) for everyone; there is no free-vs-paid seat tier.

## Sharing simplifications

- **Share card is rendered on-screen, not exported as an image file.** The card (`src/ui/ShareCard.tsx`, 4:5 with a 9:16 centre-safe band, tap-to-reveal answer) is built to be captured/exported; actual PNG export via view-shot and the OS share sheet for images are production work. Text/link sharing (copy challenge link, share sheet) works today via `src/platform/share.ts`.
- **Challenge links are seeded, not hosted.** The full payload (`mode/pack/seed/players`) travels in the URL and the screenshot code round-trips to the same seed; `oddly.game/c/<code>` is the intended hosted short link but no server is deployed in this prototype. Decoding is strict — bad mode/pack/seed links fall back to a friendly error screen.

## Visual/sound simplifications

- **Avatars are one parametric SVG system** (12 specs: skin tone, hair style, glasses, earrings) rather than bespoke illustrations per character. It keeps the bundle offline and lets players cycle a look without assets; richer/more diverse sets can be added as more specs.
- **Sounds are generated WAVs** (`scripts/generate-sounds.mjs` → tap/reveal/win/lose/tick), not composed music. They're behind one provider (`SoundProvider`) so real audio drops in without UI changes.
- **No TV/host cast screen for Gatherings** in this build. The brief lists it as a capability of the lane; the prototype plays 4–20 on the one phone with quick-deal on. Casting (second-screen clues/results) is the biggest remaining Gatherings feature.
- **Name "Oddly" and final brand art are placeholders**, chosen per the brief's "rename freely".

## Technical simplifications

- **Web build was the verification target** (Expo web via Metro, driven in a browser). Native iOS/Android behaviour (real haptics, audio session, deep-link `oddly://` handling) shares the same code but should get one device pass before store submission; nothing platform-specific is stubbed differently on web.
- **State is in-memory session + AsyncStorage prefs/stats.** No accounts, no backend — per brief. Session itself isn't persisted (a killed app loses the current night, scores included); worth adding if playtesting shows otherwise.
