# Oddly content packs — format & authoring guide

Adding a pack is a **data change, not a code change**: drop one JSON file in
`src/content/packs/` and add one import + one line to the `PACKS` array in
`src/content/index.ts`. The store screen, setup pack picker, filters and
engine pick it up automatically. `npm test` validates every shipped pack.

## Pack envelope

Every pack is one JSON object:

| Field | Type | Rules |
|---|---|---|
| `schemaVersion` | `1` | Bump when the item shape changes. The loader refuses unknown versions. |
| `id` | string | Lowercase kebab-case, ≥3 chars, unique across packs (`food-kitchen-table`). |
| `title`, `subtitle` | string | Shown in the store and setup. |
| `lanes` | `Lane[]` | Any of `couples`, `friends`, `gatherings`. Gatherings packs **must** set `familyFriendly: true`. |
| `mode` | `ModeId` | Must match `kind` (table below). |
| `kind` | `PackKind` | Determines the item shape. |
| `language` | string | BCP-47-ish tag, e.g. `en`, `es-MX`. Packs are localised by shipping a sibling pack with a different `language` (and usually `region`) — the UI dictionary is separate. |
| `region` | string | `"global"` or a region key for local-culture packs. |
| `themes` | string[] | Free tags for the store, e.g. `["food", "travel", "work", "spicy", "local"]`. |
| `difficulty` | `easy \| medium \| hard` | Display + future adaptive dealing. |
| `heat` | `sweet \| spicy \| deep` (optional) | Pack-level ceiling/intensity. |
| `familyFriendly` | boolean | If `false`, the pack is filtered out entirely in Gatherings and whenever the family-friendly filter is on. |
| `premium` | boolean | `true` = needs Plus or a one-off $1.99 purchase. Free-tier default-pack selection always prefers a free pack, so a free host is never paywalled into starting a round. |
| `version`, `author`, `updated` | string | `updated` is `YYYY-MM-DD`. |

**Minimum 30 items per pack** (enforced by `validatePack` in `src/content/validate.ts` and tested).

## Kinds and item shapes

| `kind` | `mode` | Item fields |
|---|---|---|
| `words` | `odd-one-out`, `odd-one-out-two`, `team-clash` | `id`, `text`, `category`, optional `familyFriendly` |
| `question-pairs` | `same-question` | `id`, `same`, `odd`, `category`, optional `familyFriendly` |
| `prompts` | `who-said-sorry-first` | `id`, `text`, optional `category`, `heat`, `familyFriendly` |
| `know-me` | `know-me` | `id`, `text`, `options` (exactly 3), optional `category`, `heat` |
| `cards` | `deeper` | `id`, `text`, `heat` (`sweet\|spicy\|deep`), optional `followUp`, `familyFriendly` |
| `dares` | `dare-dice` | `id`, `text`, `intensity` (1, 2 or 3), optional `familyFriendly` |

Item `id`s must be unique within the pack. Ids are tracked in `session.usedItemIds` so a game night doesn't repeat items until the pool is exhausted (then it reshuffles the full filtered pool rather than failing).

### Editorial rules per kind

- **Words:** group items into categories of ~3 (e.g. Bread: Sourdough/Croissant/Bagel). The engine uses same-category words as decoys for the impostor's guess, so tight categories make that guess a real decision. Keep words one or two words, avoid near-homographs.
- **Question pairs:** `same` and `odd` differ by one small twist (best/worst, Friday/Sunday, 100/1000) so answers sound plausible until the reveal.
- **Prompts / Know Me:** heat-tag honestly; the filter hides anything above the selected heat. Know Me `options` must be three genuinely different answers, none obviously "correct".
- **Cards:** balance the three heats (shipped Deeper pack: 12/12/12). The deck is dealt light→deep from the chosen starting heat; `followUp` is an optional second beat shown under the card.
- **Dares:** keep intensity honest (1 = say/do something mild, 3 = boldest you're comfortable shipping). Balance intensities (shipped pack: 10/10/10) — the die picks the tier.

## Filtering

`itemPassesFilter` (`src/content/types.ts`) applies two gates at deal time:

1. **Family friendly:** when on, an item passes only if the pack is `familyFriendly` and the item is not explicitly `familyFriendly: false`. Gatherings forces this on.
2. **Heat ceiling:** an item with a `heat` above the selected level is excluded (Sweet items always pass a Spicy/Deep ceiling).

A pack is playable when at least one item survives the filter (`isPackPlayable`); the setup screen only offers playable packs.

## Shipped packs (16, all original content)

| Pack | Kind | Mode | Items | Language | Lane(s) | Tier |
|---|---|---|---|---|---|---|
| `food-kitchen-table` "Kitchen Table" | words | odd-one-out | 36 | en | friends, gatherings | Free |
| `travel-tales` "Travel Tales" | words | odd-one-out | 34 | en | friends, gatherings | Plus / $1.99 |
| `movie-night` "Movie Night" | words | odd-one-out | 36 | en | friends, gatherings | Free |
| `naija-screen` "Naija Night" | words | odd-one-out | 44 | en | friends, gatherings | Free |
| `naija-life` "Naija Everyday" | words | odd-one-out | 33 | en | friends, gatherings | Free |
| `fiesta-palabras` "Fiesta de Palabras" | words | odd-one-out | 33 | es | friends, gatherings | Free |
| `same-question-starter` "Almost the Same" | question-pairs | same-question | 30 | en | friends, gatherings | Free |
| `same-question-naija` "Naija Questions" | question-pairs | same-question | 32 | en | friends, gatherings | Free |
| `hot-seat-starter` "Hot Seat Starter" | hot-seat | hot-seat | 32 | en | friends, gatherings | Free |
| `team-clash-starter` "Naija Showdown" | words | team-clash | 32 | en | gatherings | Free |
| `who-said-sorry-first` "Who Said Sorry First?" | prompts | who-said-sorry-first | 40 | en | couples | Free |
| `couples-know-me` "Know Me" | know-me | know-me | 30 | en | couples | Free |
| `know-me-naija` "Know Me: Naija" | know-me | know-me | 32 | en | couples | Free |
| `two-of-us` "Two of Us" | words | odd-one-out-two | 30 | en | couples | Free |
| `couples-deeper` "Deeper" | cards | deeper | 36 (12 sweet / 12 spicy / 12 deep) | en | couples | Plus / $1.99 |
| `dare-dice-classic` "Dare Dice: Classic" | dares | dare-dice | 30 (10 per intensity) | en | couples | Plus / $1.99 |

More regional packs are the same envelope with a `language`/`region` tag and local themes — no engine change. Remote/cloud pack delivery (optional sync) is intentionally not built in this prototype; packs are bundled, and the loader boundary (`src/content/index.ts`) is where a remote fetch would slot in.

## Checklist for a new pack

1. Write the JSON, ≥30 items, ids unique, heats/intensities balanced.
2. Import it in `src/content/index.ts` and add it to `PACKS`.
3. `npm test` — `validatePack` + catalog tests must pass.
4. Play one round from setup with the pack selected; check the store card, pack picker and (if premium) the paywall/shop state.
