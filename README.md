# Chaos Arcade — Winterfest + Snowball Showdown Upgrade

Deploy the contents of this folder to the same root as the current Chaos Arcade site. Keep the existing Supabase project and `player_saves` table; this upgrade extends the existing JSON profile rather than creating a second account system.

## New features

- Snowflake wallet and reward tracking in the existing Chaos profile.
- +2 snowflakes for a win in each existing arcade game; +5 for a Snowball Showdown win. Losses and draws award none.
- Snowball Showdown is a playable desktop/mobile mini-game. During the configured Winterfest window it is free. Outside the event, it asks for confirmation and costs 100 snowflakes once; the unlock is permanent.
- Snowflake balance and unlock state are part of the existing `player_saves.save_data` cloud profile.
- Cloud initialization compares the local save timestamp with the cloud row timestamp when unsent local progress exists.
- Shared visual polish and seasonal snow styling are applied without replacing the original Chaos Arcade theme.

## Required Winterfest configuration

The supplied archive did **not** contain an event start/end timestamp or expiration function. To avoid inventing an expiration date, `supabase-config.js` includes:

```js
window.CHAOS_WINTERFEST_END_AT = null;
```

Replace `null` with the real existing event end timestamp in ISO-8601 format, including its timezone, using the exact date and timezone from your existing event schedule. No date is pre-filled or assumed. The event is treated as inactive while this value is unset. Once the configured time passes, the Winterfest panel and seasonal styling switch off automatically and Snowball Showdown uses the 100-snowflake unlock flow.

## Local storage and cloud sync

Local progress remains in `chaosArcadeProfile_v1`. Signed-in users sync the expanded profile through the existing Chaos Account / Supabase `player_saves` row. No SQL migration is required because the added values are fields inside the existing `save_data` JSON object.

## Controls

- Desktop: A/D or Left/Right to move; Space to throw.
- Mobile: hold ◀ / ▶ and tap THROW.
- Three hits wins; three hits taken loses.

## Testing notes

JavaScript syntax checks and isolated profile/reward/unlock logic tests passed. A live Supabase account/cloud round-trip was not performed in this environment. Browser automation against localhost was blocked by the execution environment, so full visual/device testing remains to be done after deployment.
