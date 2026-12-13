# Oddly prototype — what was cut or simplified, and why

Scope of this build: a clickable, fully playable prototype of the complete flow for **Odd One Out, Odd One Out for Two, Same Question, Hot Seat, Team Clash, Who Said Sorry First?, Know Me, Deeper and Dare Dice**, plus store/support/settings/share/challenge screens. Everything below was deliberately cut or simplified for the prototype; nothing here is a silent omission.

## Modes not playable in this build

None. All nine modes start a round. **Odd One Out for Two** deals four words: three from one category and one stranger. The pair agree on the stranger and tap it together, and both score a point when they get it right.

## Flow simplifications

- **Clue capture is optional and manual.** Odd One Out clues are spoken aloud; the app only logs them if the group taps "Log the clues for the share card" and types them at vote time. No voice capture — pass-the-phone party games shouldn't feel like they're recording you, and silent typing keeps the pace.
- **Impostor guess is multiple-choice (4 options), not free text.** Same-category decoys make it a real decision, it's one-handed, and it avoids spelling/accent friction ("normalizeWord" still strips accents for scoring). Free-text entry is a settings-level change if playtesting wants it.
- **Who Said Sorry First? forbids picking yourself.** The picker's own tile is disabled and labelled "You". The brief's loop is "both tap a pick secretly, app reveals the match" — mutual picks are the match, and self-picks would only create dead rounds. The engine ignores self-picks as a backstop.
- **Team Clash trades accusation, not written clues.** Both teams get the same word, each team has one hidden impostor, and clues are spoken (not typed or swapped). Each team then accuses one player from the other team. The brief's cross-team clue trading is a richer flow that needs its own screen; this version keeps one phone in one hand and still scores catching and fooling.
- **Discussion timer doesn't auto-advance the game.** On expiry it shows "Time's up — go to the vote" and leaves the button to the group. Auto-advancing mid-argument kills the fun; the timer is a nudge, not a referee.
- **"20-second look" is a tap-through, not an animation/video.** It walks the mode's real steps (same copy as the rules card) with Next/"Let's play". A produced animation can replace it later without changing the flow.
- **Sheets are bounded in-screen panels, not native modals.** React Native `Modal` overflowed the web viewport during verification (buttons unreachable); the custom `Sheet` keeps everything reachable on web and native at phone sizes.

## Content & localization simplifications

- **16 packs ship, brief asked for ≥3 samples.** All 16 have ≥30 items and validate in tests. Themes covered: food, travel, relationships, everyday/icebreakers, movies, Nigerian food/music/everyday life, couples, and a Team Clash word pack. Work packs are still one JSON file each (see `docs/CONTENT-PACKS.md`).
- **UI is fully EN + ES; packs are mostly EN.** One Spanish word pack (`fiesta-palabras`) ships so Spanish players have bundled content. More packs are siblings with a `language`/`region` tag.
- **No remote/cloud pack sync.** Packs are bundled JSON. The brief marks cloud sync optional; the loader boundary in `src/content/index.ts` is where downloadable packs would slot in.

## Monetization simplifications

- **The game is payless; tips are external donation links.** Every mode, pack and seat count is free. The Support screen opens public Paystack/NOWPayments payment links with the chosen amount/email templated in (`src/platform/donations.ts`, setup in `PAYMENTS.md`). Because a tip unlocks nothing, there are no secret keys in the app, no backend, and no webhook/verification flow to build or secure.
- **There is no ad network.** The result screen shows a gentle "Support Oddly" nudge linking to the same donation screen — never an interruptive ad, and never between a reveal and the rematch button.
- **Seat counts are the lane maximums** (2 / 8 / 20) for everyone; there is no free-vs-paid seat tier.

## Sharing simplifications

- **Share card image export uses the device share sheet.** `src/platform/shareImage.ts` captures the card with `react-native-view-shot` and hands the PNG to `expo-sharing`. When the platform cannot share a file, the web build downloads the image instead. Text/link sharing still works via `src/platform/share.ts`.
- **Challenge links point at the live web build.** The full payload (`mode/pack/seed/players`) travels in the URL and round-trips to the same seed; `shareLink()` uses `EXPO_PUBLIC_SITE_URL` (default `https://oddly-livid.vercel.app`) and opens `/challenge`. Decoding is strict — bad mode/pack/seed links fall back to a friendly error screen.

## Visual/sound simplifications

- **Avatars are one parametric SVG system** (12 specs: skin tone, hair style, glasses, earrings) rather than bespoke illustrations per character. It keeps the bundle offline and lets players cycle a look without assets; richer/more diverse sets can be added as more specs.
- **Sounds are generated WAVs** (`scripts/generate-sounds.mjs` → tap/reveal/win/lose/tick), not composed music. They're behind one provider (`SoundProvider`) so real audio drops in without UI changes.
- **No TV/host cast screen for Gatherings** in this build. The brief lists it as a capability of the lane; the prototype plays 4–20 on the one phone with quick-deal on. Casting (second-screen clues/results) is the biggest remaining Gatherings feature.
- **Name "Oddly" and final brand art are placeholders**, chosen per the brief's "rename freely".

## Technical simplifications

- **Web build was the verification target** (Expo web via Metro, driven in a browser). Native iOS/Android behaviour (real haptics, audio session, deep-link `oddly://` handling) shares the same code but should get one device pass before store submission; nothing platform-specific is stubbed differently on web.
- **State is in-memory session + AsyncStorage prefs/stats.** No accounts, no backend — per brief. Session itself isn't persisted (a killed app loses the current night, scores included); worth adding if playtesting shows otherwise. Stats count finished rounds per mode on the phone and show them in Settings — nothing is uploaded.
- **The removed online layer is deleted, not stubbed.** `server/`, `protocol.ts`, `online.ts`, the invite helpers, `expo-camera`, the QR library and `ws` are gone, so there is no unused camera permission, dead socket code or second link format to maintain.
