import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { getSupabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { createSeedState } from '../data/seedState.js';

async function main() {
  if (!isSupabaseConfigured()) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
    process.exit(1);
  }
  const sb = getSupabaseAdmin();
  const seed = createSeedState();

  console.log('Checking Supabase tables...');
  const { error: orgErr } = await sb.from('organizations').upsert(
    seed.organizations.map(o => ({
      id: o.id, name: o.name, region: o.region, unit_count: o.units, member_count: o.members,
      pilot_status: o.status, scope_label: o.scope,
    })),
  );
  if (orgErr) {
    console.error('Supabase schema check failed. Please execute backend/supabase/001_schema.sql and 002_rls_policies.sql in your Supabase SQL Editor first.');
    console.error(orgErr.message);
    process.exit(1);
  }

  const sqlPath = path.join(env.backendRoot, 'supabase', '003_seed.sql');
  const exists = await fs.access(sqlPath).then(() => true).catch(() => false);
  console.log(`Seed data verified. You can also run ${exists ? sqlPath : '003_seed.sql'} directly in Supabase SQL Editor.`);
}

main();
