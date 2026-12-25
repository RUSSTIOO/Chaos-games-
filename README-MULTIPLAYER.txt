# Chaos Arcade — private-room multiplayer package

## Included
- Game pages with a shared Online Multiplayer room panel.
- Six-digit private room creation and joining.
- Shareable invite links.
- A shared Supabase Realtime channel/event transport (`chaos-multiplayer.js`).
- `MULTIPLAYER-SETUP.sql` to create the shared room table and RPC functions.
- One shared Supabase client for sign-in, cloud saves and multiplayer sessions.

## Important status note
The room system provides private-room creation, joining, presence and broadcast transport.
Each game's real-time controls/state synchronization remains game-specific and should be
tested with two separate signed-in accounts before being described as fully reliable.

## Install
1. Back up your current GitHub branch.
2. Run `MULTIPLAYER-SETUP.sql` in the Supabase SQL Editor.
3. Upload the updated files while preserving the project folder structure.
4. Keep the existing `arcade.js`, `supabase-auth.js`, `supabase-config.js`, and `supabase-sync.js` files.
5. Test sign-in, create/join, invite links and gameplay on two devices.

## Notes
- Quick Match has been removed; private room codes and invite links remain.
- The Claw now renders remote claw movement with interpolation and sends host state at a lower rate to reduce guest-side jitter.
- Snowball remains included in the allowed private-room game list.
