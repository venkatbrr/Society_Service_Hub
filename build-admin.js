const fs = require('fs');
const path = require('path');

// Load .env if present and environment variables not already set
['.env', '.env.local'].forEach((envFile) => {
  if (!fs.existsSync(envFile)) return;
  const envContent = fs.readFileSync(envFile, 'utf8');
  envContent.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const match = trimmed.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      let val = match[2].trim().replace(/^["']|["']$/g, '').split('#')[0].trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  });
});

function copyFolderSync(from, to) {
  if (!fs.existsSync(to)) {
    fs.mkdirSync(to, { recursive: true });
  }
  fs.readdirSync(from).forEach((element) => {
    const fromPath = path.join(from, element);
    const toPath = path.join(to, element);
    const stat = fs.lstatSync(fromPath);
    if (stat.isFile()) {
      fs.copyFileSync(fromPath, toPath);
    } else if (stat.isDirectory()) {
      copyFolderSync(fromPath, toPath);
    }
  });
}

copyFolderSync('admin-dashboard', 'dist/admin');
copyFolderSync('admin-dashboard', 'public/admin');
console.log('Copied admin-dashboard to dist/admin and public/admin');

const targets = [
  path.join('dist', 'admin', 'js', 'supabase-config.js'),
  path.join('public', 'admin', 'js', 'supabase-config.js'),
];

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '';

if (!url || !key) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

for (const file of targets) {
  let contents = fs.readFileSync(file, 'utf8');
  contents = contents
    .split('__SUPABASE_URL__').join(url)
    .split('__SUPABASE_ANON_KEY__').join(key)
    .split('__GOOGLE_WEB_CLIENT_ID__').join(googleClientId);
  fs.writeFileSync(file, contents);
}

console.log(`Injected Supabase config into admin console (${url})`);
