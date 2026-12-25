# Chaos Arcade — All-nine multiplayer room package

## Included
- Nine game pages with a shared Online Multiplayer room panel.
- Automatic Quick Match queue: players are paired with another player searching the same game.
- Search cancellation and automatic room connection when a match is found.
- Six-digit private room creation and joining.
- Shareable invite links.
- A shared Supabase Realtime channel/event transport (`chaos-multiplayer.js`).
- `MULTIPLAYER-SETUP.sql` to create the shared room table and RPC functions.
- Existing home page, arcade profile scripts, and Supabase auth/cloud-save scripts.

## Important status note
This package implements the shared room/lobby connection, not finished multiplayer gameplay.
The individual games still need their own state/input synchronization and server-side move validation.
The shared script exposes `window.chaosMP.sendEvent(payload)` and listens for
`chaos:game-event`; game-specific controls have not yet been wired to these events.
Do not advertise these pages as fully playable online until each game has been integrated
and tested with two separate signed-in accounts.

## Install
1. Back up your current GitHub branch.
2. Run the updated `MULTIPLAYER-SETUP.sql` in the Supabase SQL Editor. It adds the Quick Match queue and RPC functions.
3. Upload the nine updated HTML pages and `chaos-multiplayer.js` to the same folder as
   `supabase-config.js`.
4. Keep the existing `arcade.js`, `supabase-auth.js`, `supabase-config.js`, and
   `supabase-sync.js` files.
5. Test account sign-in, create/join, invite links, and Realtime presence on two devices.

## File naming
The source archive contained `bowling-cloud-sync.html`, while `index.html` links to
`bowling.html`. The package supplies the updated page as `bowling.html` so the homepage link works.


## Quick Match behavior
- Quick Match is game-specific: a player searching Sumo is only paired with another Sumo player.
- The page polls the authenticated matchmaking RPC until a room is assigned; the player can cancel while waiting.
- If nobody else is searching that game, the player remains in the queue until another player joins.
- Matchmaking creates the room and connects both clients to its Realtime channel. This does not by itself add game-specific move/state synchronization to games that do not already have it.


## Merged update status
- Quick Match queue is included in the shared multiplayer helper and SQL setup.
- Sumo and The Claw game-specific multiplayer integrations are included.
- Snowball has the Quick Match / room-finding interface; its actual game-state
  synchronization must be tested separately before describing it as fully playable online.
- Other games can use the shared matchmaking lobby, but lobby matchmaking alone does
  not mean their gameplay state is synchronized.
- Test each game with two separate signed-in accounts against the live Supabase project.
