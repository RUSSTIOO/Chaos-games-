
/* Chaos Arcade account system */
(function () {
  const status = document.getElementById("account-status");
  const form = document.getElementById("account-form");
  if (!status || !form) return;

  const signUp = document.getElementById("account-signup");
  const signOut = document.getElementById("account-signout");
  const username = document.getElementById("account-username");
  const email = document.getElementById("account-email");
  const password = document.getElementById("account-password");

  const url = window.CHAOS_SUPABASE_URL;
  const key = window.CHAOS_SUPABASE_PUBLISHABLE_KEY;

  if (!window.supabase || !url || !key ||
      url.startsWith("YOUR_") || key.startsWith("YOUR_")) {
    status.textContent =
      "Supabase setup is incomplete. Add your project settings first.";
    return;
  }

  // Reuse one Supabase client across account, cloud-save and multiplayer scripts.
  const client = window.chaosSupabaseClient ||
    (window.chaosSupabaseClient = window.supabase.createClient(url, key));

  function message(text) {
    status.textContent = text;
  }

  async function refresh() {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;

    const user = data.session?.user || null;
    form.hidden = !!user;
    signOut.hidden = !user;

    if (!user) {
      message("Not signed in. Your local progress is safe.");
      return;
    }

    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("username")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;

    message("Signed in as " +
      (profile?.username || "Chaos player") +
      ". Cloud progress syncing comes next!");
  }

  refresh().catch((error) => message("Connection error: " + error.message));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = document.getElementById("account-signin");
    button.disabled = true;
    message("Signing in...");

    try {
      const { error } = await client.auth.signInWithPassword({
        email: email.value.trim(),
        password: password.value
      });
      if (error) throw error;
      password.value = "";
      await refresh();
    } catch (error) {
      message(error.message);
    } finally {
      button.disabled = false;
    }
  });

  signUp.addEventListener("click", async () => {
    const name = username.value.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,20}$/.test(name)) {
      message("Username must be 3–20 lowercase letters, numbers or underscores.");
      return;
    }

    if (!email.value.trim() || password.value.length < 6) {
      message("Enter a valid email and a password of at least 6 characters.");
      return;
    }

    signUp.disabled = true;
    message("Creating account...");

    try {
      const { data, error } = await client.auth.signUp({
        email: email.value.trim(),
        password: password.value,
        options: { data: { username: name } }
      });

      if (error) throw error;
      password.value = "";

      if (data.session) {
        await refresh();
      } else {
        message("Account created! Check your email to confirm it.");
      }
    } catch (error) {
      message(error.message);
    } finally {
      signUp.disabled = false;
    }
  });

  signOut.addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) message(error.message);
    else await refresh();
  });
})();
