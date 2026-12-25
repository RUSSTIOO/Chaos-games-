window.CHAOS_SUPABASE_URL = "https://xwhrybuydthnyfkgomqx.supabase.co";
window.CHAOS_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2NNqiqIhMPF-SxKtVchkWg_HvLmMNlP";

// Winterfest expires at midnight after 13 January 2027 (Iraq time, UTC+03:00).
// This keeps the event active throughout 13/01/2027 and expires it automatically
// at the start of 14/01/2027.
window.CHAOS_WINTERFEST_END_AT = "2027-01-14T00:00:00+03:00";


// One Supabase client shared by account, cloud-save and multiplayer code.
window.getChaosSupabaseClient = function () {
  if (!window.supabase || !window.CHAOS_SUPABASE_URL || !window.CHAOS_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Supabase configuration is incomplete.");
  }
  if (!window.chaosSupabaseClient) {
    window.chaosSupabaseClient = window.supabase.createClient(
      window.CHAOS_SUPABASE_URL, window.CHAOS_SUPABASE_PUBLISHABLE_KEY
    );
  }
  return window.chaosSupabaseClient;
};
