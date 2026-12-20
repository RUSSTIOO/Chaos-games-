/* Chaos Arcade cloud progress sync */
(function () {
  if (!window.supabase || !window.Arcade ||
      !window.CHAOS_SUPABASE_URL ||
      !window.CHAOS_SUPABASE_PUBLISHABLE_KEY) {
    console.error("Chaos cloud sync setup incomplete.");
    return;
  }

  const client = window.supabase.createClient(
    window.CHAOS_SUPABASE_URL,
    window.CHAOS_SUPABASE_PUBLISHABLE_KEY
  );

  const KEY = "chaosArcadeProfile_v1";
  let syncing = false;
  let timer = null;

  async function syncAccount(session) {
    if (!session || syncing) return;
    syncing = true;

    try {
      const user = session.user;

      const { data, error } = await client
        .from("player_saves")
        .select("save_data")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        localStorage.setItem(KEY, JSON.stringify(data.save_data));
        console.log("Chaos cloud progress loaded!");
      } else {
        const profile = window.Arcade.load();

        const { error: saveError } = await client
          .from("player_saves")
          .insert({
            user_id: user.id,
            save_data: profile
          });

        if (saveError) throw saveError;

        console.log("Local progress uploaded to Chaos Cloud!");
      }
    } catch (error) {
      console.error("Chaos cloud sync error:", error.message);
    } finally {
      syncing = false;
    }
  }

  async function uploadProgress() {
    if (syncing) return;

    const { data } = await client.auth.getSession();
    const user = data.session?.user;

    if (!user) return;

    try {
      const profile = window.Arcade.load();

      const { error } = await client
        .from("player_saves")
        .upsert({
          user_id: user.id,
          save_data: profile,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      console.log("Chaos progress synced!");
    } catch (error) {
      console.error("Cloud upload failed:", error.message);
    }
  }

  window.addEventListener("chaos-profile-saved", function () {
    if (syncing) return;

    clearTimeout(timer);
    timer = setTimeout(uploadProgress, 1000);
  });

  client.auth.onAuthStateChange(function (event, session) {
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
      syncAccount(session);
    }
  });
})();
