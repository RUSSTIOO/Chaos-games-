/* Chaos Arcade cloud progress sync */
(function () {
  "use strict";

  var KEY = "chaosArcadeProfile_v1";
  var status = document.getElementById("account-status");

  if (!window.supabase || !window.Arcade ||
      !window.CHAOS_SUPABASE_URL ||
      !window.CHAOS_SUPABASE_PUBLISHABLE_KEY) {
    console.error("Chaos cloud sync: required scripts are missing.");
    if (status) status.textContent = "Cloud sync could not start. Check the setup files.";
    return;
  }

  // Use a separate client instance; Supabase Auth shares the browser session.
  var client = window.supabase.createClient(
    window.CHAOS_SUPABASE_URL,
    window.CHAOS_SUPABASE_PUBLISHABLE_KEY
  );

  var syncing = false;
  var queued = false;
  var timer = null;
  var initializedUser = null;

  // Remember unsent progress across page changes.
  var USER_KEY = "chaosSyncUser";
  var PENDING_KEY = "chaosSyncPending";
  var applyingCloud = false;

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) {
    try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {}
  }
  function hasPending(userId) {
    return (read(PENDING_KEY) || "").split("|")[0] === userId;
  }

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function localProfile() {
    return window.Arcade.load();
  }

  async function uploadCurrent(userId) {
    var profile = localProfile();
    var sent = read(PENDING_KEY);
    var result = await client
      .from("player_saves")
      .upsert({
        user_id: userId,
        save_data: profile,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });

    if (result.error) throw result.error;
    // Keep the flag if something new was saved during the upload.
    if (read(PENDING_KEY) === sent) write(PENDING_KEY, null);
    setStatus("Signed in. Cloud progress synced! ☁️");
  }

  async function initializeAccount(session) {
    if (!session || !session.user) return;
    var userId = session.user.id;
    if (initializedUser === userId || syncing) return;

    syncing = true;
    write(USER_KEY, userId);
    setStatus("Checking your Chaos cloud save...");

    try {
      var result = await client
        .from("player_saves")
        .select("save_data,updated_at")
        .eq("user_id", userId)
        .maybeSingle();

      if (result.error) throw result.error;

      if (hasPending(userId) && result.data && result.data.save_data) {
        var localStamp = Number(localProfile()._chaosUpdatedAt || 0);
        var cloudStamp = Date.parse(result.data.updated_at || 0) || 0;
        if (localStamp > cloudStamp) await uploadCurrent(userId);
        else { applyingCloud = true; window.Arcade.save(result.data.save_data); applyingCloud = false; write(PENDING_KEY, null); setStatus("Newer cloud progress loaded! ☁️"); }
      } else if (hasPending(userId)) {
        await uploadCurrent(userId);
      } else if (result.data && result.data.save_data) {
        applyingCloud = true;
        window.Arcade.save(result.data.save_data);
        applyingCloud = false;
        write(PENDING_KEY, null);
        setStatus("Cloud progress loaded! ☁️");
      } else {
        // First login: preserve and upload this device's existing progress.
        var inserted = await client
          .from("player_saves")
          .insert({
            user_id: userId,
            save_data: localProfile(),
            updated_at: new Date().toISOString()
          });

        if (inserted.error) throw inserted.error;
        write(PENDING_KEY, null);
        setStatus("Your first Chaos cloud save is ready! ☁️");
      }

      initializedUser = userId;
    } catch (error) {
      console.error("Chaos cloud sync error:", error);
      setStatus("Cloud sync error: " + (error.message || "Please try again."));
    } finally {
      syncing = false;
      if (queued) {
        queued = false;
        scheduleUpload();
      }
    }
  }

  async function uploadProgress() {
    if (syncing) {
      queued = true;
      return;
    }

    var sessionResult = await client.auth.getSession();
    if (sessionResult.error) {
      console.error("Chaos session check failed:", sessionResult.error);
      return;
    }

    var session = sessionResult.data.session;
    if (!session || !session.user) return;

    // Never upload before this account's cloud save has been checked.
    if (initializedUser !== session.user.id) {
      await initializeAccount(session);
      return;
    }

    syncing = true;
    try {
      await uploadCurrent(session.user.id);
    } catch (error) {
      console.error("Chaos cloud upload failed:", error);
      setStatus("Cloud upload failed: " + (error.message || "Please try again."));
    } finally {
      syncing = false;
      if (queued) {
        queued = false;
        scheduleUpload();
      }
    }
  }

  function scheduleUpload() {
    clearTimeout(timer);
    timer = setTimeout(uploadProgress, 900);
  }

  window.addEventListener("chaos-profile-saved", function () {
    if (applyingCloud) return;
    var userId = read(USER_KEY);
    if (userId) write(PENDING_KEY, userId + "|" + Date.now() + Math.random());
    scheduleUpload();
  });

  // Initialize immediately in case the account session already exists.
  client.auth.getSession().then(function (result) {
    if (result.error) throw result.error;
    return initializeAccount(result.data.session);
  }).catch(function (error) {
    console.error("Chaos cloud initialization failed:", error);
    setStatus("Cloud connection error: " + (error.message || "Please refresh."));
  });

  client.auth.onAuthStateChange(function (event, session) {
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
      // Defer network work outside the auth callback.
      Promise.resolve().then(function () {
        initializeAccount(session);
      });
    }
    if (event === "SIGNED_OUT") {
      initializedUser = null;
      write(USER_KEY, null);
      setStatus("Not signed in. Your local progress is safe.");
    }
  });
})();
