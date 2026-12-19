import { isSupabaseConfigured, getSupabaseAdmin } from '../config/supabase.js';
import { createSeedState } from '../data/seedState.js';
import { syncToSupabase } from '../services/store.js';

async function main() {
  if (!isSupabaseConfigured()) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env');
    process.exit(1);
  }

  const sb = getSupabaseAdmin();
  console.log('Checking Supabase connection and schema...');

  const { error: schemaErr } = await sb.from('organizations').select('id').limit(1);
  if (schemaErr) {
    console.error('Supabase schema check failed. Please execute backend/supabase/setup_all.sql in your Supabase SQL Editor first.');
    console.error(schemaErr.message);
    process.exit(1);
  }

  const seed = createSeedState();
  await syncToSupabase(seed);
  console.log('Supabase tables verified and seeded cleanly (2-record demo state ready).');
}

main().catch(err => {
  console.error(err.message || err);
  process.exit(1);
});
