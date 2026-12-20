/* Chaos Arcade shared online-room lobby.
   Room creation/joining and realtime event transport are provided here.
   Game-specific input/state synchronization must be connected by each game's
   controls before two players can play the actual game together. */
(() => {
  const GAME = (location.pathname.split("/").pop() || "").replace(/\.html$/i, "").replace("-cloud-sync", "");
  const $ = (id) => document.getElementById(id);
  let client = null, user = null, room = null, channel = null, busy = false;

  function setStatus(message) { const el = $("chaos-mp-status"); if (el) el.textContent = message; }
  function configClient() {
    if (!window.supabase || !window.CHAOS_SUPABASE_URL || !window.CHAOS_SUPABASE_PUBLISHABLE_KEY) {
      throw new Error("Supabase configuration was not found. Open this game from your configured Chaos Arcade site.");
    }
    if (!client) {
      client = window.chaosSupabaseClient ||
        (window.chaosSupabaseClient = window.supabase.createClient(
          window.CHAOS_SUPABASE_URL,
          window.CHAOS_SUPABASE_PUBLISHABLE_KEY
        ));
    }
    return client;
  }
  async function requireUser() {
    const sb = configClient();
    // Wait for Supabase to restore the saved browser session before checking the user.
    const { data: sessionData, error: sessionError } = await sb.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) {
      throw new Error("No active sign-in was found on this site. Sign in on the Chaos Arcade home page, then reopen this game.");
    }

    const { data, error } = await sb.auth.getUser();
    if (error) throw error;
    user = data.user;
    if (!user) throw new Error("Your Chaos Account session is not available. Sign in again on the Chaos Arcade home page.");
    return user;
  }
  function closeChannel() {
    if (channel && client) client.removeChannel(channel);
    channel = null;
  }
  function attachRoom(nextRoom) {
    room = nextRoom;
    closeChannel();
    channel = client.channel("chaos-room-" + room.id, { config: { broadcast: { self: false }, presence: { key: user.id } } });
    channel.on("broadcast", { event: "game-event" }, ({ payload }) => {
      if (typeof window.chaosMP?.onGameEvent === "function") window.chaosMP.onGameEvent(payload);
      window.dispatchEvent(new CustomEvent("chaos:game-event", { detail: payload }));
    });
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const count = Object.keys(state).length;
      setStatus("Room " + room.code + " · " + (count > 1 ? "Friend connected" : "Waiting for your friend") +
        " · Room lobby connected; game controls still need their game-specific sync.");
    });
    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({ user_id: user.id, game: GAME, joined_at: new Date().toISOString() });
        setStatus("Room " + room.code + " connected. Share the code or invite link. Game-state syncing is not yet enabled for this game.");
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        setStatus("Realtime connection problem. Check your connection and try again.");
      }
    });
    $("chaos-mp-room-info").hidden = false;
    $("chaos-mp-room-code").textContent = "Room code: " + room.code;
    const invite = new URL(location.href);
    invite.searchParams.set("room", room.code);
    $("chaos-mp-copy").dataset.invite = invite.toString();
  }
  async function runBusy(button, action) {
    if (busy) return;
    busy = true; if (button) button.disabled = true;
    try { await action(); }
    catch (error) { setStatus(error?.message || "Something went wrong."); }
    finally { busy = false; if (button) button.disabled = false; }
  }
  async function createRoom() {
    await runBusy($("chaos-mp-create"), async () => {
      await requireUser();
      const { data, error } = await client.rpc("create_chaos_room", { p_game: GAME });
      if (error) throw error;
      const created = Array.isArray(data) ? data[0] : data;
      if (!created?.id) throw new Error("The room could not be created.");
      attachRoom(created);
    });
  }
  async function joinRoom(code) {
    await runBusy($("chaos-mp-join"), async () => {
      await requireUser();
      const clean = String(code || "").replace(/\D/g, "").slice(0, 6);
      if (clean.length !== 6) throw new Error("Enter the full 6-digit room code.");
      const { data, error } = await client.rpc("join_chaos_room", { p_game: GAME, p_code: clean });
      if (error) throw error;
      const joined = Array.isArray(data) ? data[0] : data;
      if (!joined?.id) throw new Error("Could not join that room.");
      attachRoom(joined);
    });
  }
  async function sendEvent(payload) {
    if (!channel || !room) throw new Error("Join a room before sending a game event.");
    return channel.send({ type: "broadcast", event: "game-event", payload: { game: GAME, room_code: room.code, sender_id: user?.id, data: payload } });
  }
  function leave() {
    closeChannel(); room = null;
    $("chaos-mp-room-info").hidden = true;
    const url = new URL(location.href); url.searchParams.delete("room");
    history.replaceState({}, "", url);
    setStatus("You left the room. Create a new room or join a friend.");
  }

  function mount() {
    if ($("chaos-mp-panel")) return;
    const panel = document.createElement("section");
    panel.id = "chaos-mp-panel";
    panel.style.cssText = "max-width:460px;margin:14px auto;padding:14px;border:2px solid #8b5cf6;border-radius:16px;background:rgba(20,15,35,.96);color:#fff;font:inherit;display:grid;gap:10px;box-sizing:border-box";
    panel.innerHTML = `
      <div style="font-weight:800;text-align:center;font-size:1.1em">🌐 Online Multiplayer</div>
      <div id="chaos-mp-status" role="status" aria-live="polite">Sign in first, then create a room or join a friend.</div>
      <button id="chaos-mp-create" type="button" style="padding:11px;border:0;border-radius:10px;background:#8b5cf6;color:white;font-weight:700">Create room</button>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
        <input id="chaos-mp-code" inputmode="numeric" maxlength="6" placeholder="6-digit code" aria-label="6-digit room code" style="width:150px;padding:10px;border-radius:9px;border:1px solid #aaa;text-align:center;letter-spacing:3px;font:inherit">
        <button id="chaos-mp-join" type="button" style="padding:10px;border:0;border-radius:9px;background:#51416f;color:white;font-weight:700">Join room</button>
      </div>
      <div id="chaos-mp-room-info" hidden style="text-align:center;display:grid;gap:8px">
        <b id="chaos-mp-room-code"></b>
        <button id="chaos-mp-copy" type="button" style="padding:10px;border:1px solid #a78bfa;border-radius:9px;background:transparent;color:white">Copy invite link</button>
        <button id="chaos-mp-leave" type="button" style="padding:9px;border:1px solid #777;border-radius:9px;background:transparent;color:white">Leave room</button>
      </div>
      <small style="opacity:.8">Room and invite connection are ready. Actual gameplay synchronization is a separate game-specific step.</small>`;
    const target = document.querySelector("main") || document.querySelector(".wrap") || document.body;
    target.appendChild(panel);
    $("chaos-mp-create").addEventListener("click", createRoom);
    $("chaos-mp-join").addEventListener("click", () => joinRoom($("chaos-mp-code").value));
    $("chaos-mp-code").addEventListener("input", () => { $("chaos-mp-code").value = $("chaos-mp-code").value.replace(/\D/g, "").slice(0, 6); });
    $("chaos-mp-copy").addEventListener("click", async () => {
      const link = $("chaos-mp-copy").dataset.invite;
      if (!link) return setStatus("Create or join a room first.");
      try { await navigator.clipboard.writeText(link); setStatus("Invite link copied."); }
      catch { setStatus("Copy was blocked by the browser. Share the 6-digit code instead."); }
    });
    $("chaos-mp-leave").addEventListener("click", leave);
    const incoming = new URLSearchParams(location.search).get("room");
    if (incoming) { $("chaos-mp-code").value = incoming; joinRoom(incoming); }
  }

  window.chaosMP = {
    get room() { return room; },
    get user() { return user; },
    sendEvent,
    onGameEvent: null,
    leave
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once: true });
  else mount();
})();
