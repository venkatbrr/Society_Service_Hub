// Replaced at build time by build-admin.js
window.WOORU_SUPABASE_URL = '__SUPABASE_URL__';
window.WOORU_SUPABASE_ANON_KEY = '__SUPABASE_ANON_KEY__';
window.WOORU_GOOGLE_WEB_CLIENT_ID = '__GOOGLE_WEB_CLIENT_ID__';

window.supabaseClient = window.supabase.createClient(
  window.WOORU_SUPABASE_URL,
  window.WOORU_SUPABASE_ANON_KEY
);
