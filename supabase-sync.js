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

  // Reuse the same client created by the account script when available.
  // On game pages, create it once here so multiplayer can reuse it too.
  var client = window.chaosSupabaseClient ||
    (window.chaosSupabaseClient = window.supabase.createClient(
      window.CHAOS_SUPABASE_URL,
      window.CHAOS_SUPABASE_PUBLISHABLE_KEY
    ));

  var syncing = false;
  var queued = false;
  var timer = null;
  var initializedUser = null;

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function localProfile() {
    return window.Arcade.load();
  }

  async function uploadCurrent(userId) {
    var profile = localProfile();
    var result = await client
      .from("player_saves")
      .upsert({
        user_id: userId,
        save_data: profile,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });

    if (result.error) throw result.error;
    setStatus("Signed in. Cloud progress synced! ☁️");
  }

  async function initializeAccount(session) {
    if (!session || !session.user) return;
    var userId = session.user.id;
    if (initializedUser === userId || syncing) return;

    syncing = true;
    setStatus("Checking your Chaos cloud save...");

    try {
      var result = await client
        .from("player_saves")
        .select("save_data")
        .eq("user_id", userId)
        .maybeSingle();

      if (result.error) throw result.error;

      if (result.data && result.data.save_data) {
        // Existing cloud save is authoritative on this account.
        window.Arcade.save(result.data.save_data);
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
      setStatus("Not signed in. Your local progress is safe.");
    }
  });
})();
