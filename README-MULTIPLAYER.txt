# Chaos Arcade — All-nine multiplayer room package

## Included
- Nine game pages with a shared Online Multiplayer room panel.
- Six-digit room creation and joining.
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
2. Run `MULTIPLAYER-SETUP.sql` once in the Supabase SQL Editor.
3. Upload the nine updated HTML pages and `chaos-multiplayer.js` to the same folder as
   `supabase-config.js`.
4. Keep the existing `arcade.js`, `supabase-auth.js`, `supabase-config.js`, and
   `supabase-sync.js` files.
5. Test account sign-in, create/join, invite links, and Realtime presence on two devices.

## File naming
The source archive contained `bowling-cloud-sync.html`, while `index.html` links to
`bowling.html`. The package supplies the updated page as `bowling.html` so the homepage link works.
