import { env } from './config/env.js';
import { createSupabaseClients } from './config/supabase.js';

const DEFAULT_ADMIN_EMAIL = 'campusfix.admin@gmail.com';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--admin-email' && argv[i + 1]) {
      args.adminEmail = argv[i + 1].trim().toLowerCase();
      i += 1;
    } else if (arg === '--staff-email' && argv[i + 1]) {
      args.staffEmail = argv[i + 1].trim().toLowerCase();
      i += 1;
    }
  }
  return args;
}

async function findAuthUserByEmail(adminClient, targetEmail) {
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw new Error(`Failed to query Supabase Auth users: ${error.message}`);
    }

    const users = data?.users || [];
    const match = users.find((u) => (u.email || '').trim().toLowerCase() === targetEmail);
    if (match) return match;

    if (users.length < perPage) {
      return null;
    }
    page += 1;
  }
}

async function main() {
  const cli = parseArgs(process.argv.slice(2));
  const adminEmail = (cli.adminEmail || process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL)
    .trim()
    .toLowerCase();
  const staffEmail = (cli.staffEmail || process.env.STAFF_EMAIL || '').trim().toLowerCase();

  if (!staffEmail) {
    console.error('Error: Staff account email is required.');
    console.error('Usage: node src/init-roles.js --staff-email <staff-email>');
    process.exit(1);
  }

  if (adminEmail === staffEmail) {
    console.error('Error: Admin email and Staff email must be different accounts.');
    process.exit(1);
  }

  const { enabled, adminClient } = createSupabaseClients(env);
  if (!enabled || !adminClient) {
    console.error('Error: Supabase backend environment variables are not configured.');
    process.exit(1);
  }

  // 1. Confirm both target Auth users exist
  const adminAuthUser = await findAuthUserByEmail(adminClient, adminEmail);
  if (!adminAuthUser) {
    throw new Error(`Auth user not found for admin email: ${adminEmail}`);
  }

  const staffAuthUser = await findAuthUserByEmail(adminClient, staffEmail);
  if (!staffAuthUser) {
    throw new Error(`Auth user not found for staff email: ${staffEmail}`);
  }

  console.log(`Confirmed Auth users exist:\n- Admin: ${adminEmail} (${adminAuthUser.id})\n- Staff: ${staffEmail} (${staffAuthUser.id})`);

  // 2. Confirm both profiles exist before updating
  const { data: existingProfiles, error: profileLookupError } = await adminClient
    .from('profiles')
    .select('id, email, role')
    .in('id', [adminAuthUser.id, staffAuthUser.id]);

  if (profileLookupError) {
    throw new Error(`Failed to check existing profiles: ${profileLookupError.message}`);
  }

  const adminProfile = (existingProfiles || []).find((p) => p.id === adminAuthUser.id);
  const staffProfile = (existingProfiles || []).find((p) => p.id === staffAuthUser.id);

  if (!adminProfile) {
    throw new Error(`Profile row not found in public.profiles for admin: ${adminEmail}`);
  }
  if (!staffProfile) {
    throw new Error(`Profile row not found in public.profiles for staff: ${staffEmail}`);
  }

  console.log(
    `Current roles:\n- ${adminProfile.email}: ${adminProfile.role}\n- ${staffProfile.email}: ${staffProfile.role}`
  );

  // 3. Update only these two specified accounts via service_role client
  const { error: adminUpdateError } = await adminClient
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', adminAuthUser.id);

  if (adminUpdateError) {
    throw new Error(`Failed to assign admin role to ${adminEmail}: ${adminUpdateError.message}`);
  }

  const { error: staffUpdateError } = await adminClient
    .from('profiles')
    .update({ role: 'staff' })
    .eq('id', staffAuthUser.id);

  if (staffUpdateError) {
    throw new Error(`Failed to assign staff role to ${staffEmail}: ${staffUpdateError.message}`);
  }

  // 4. Verify the updated roles afterward
  const { data: verifiedProfiles, error: verifyError } = await adminClient
    .from('profiles')
    .select('id, email, role')
    .in('id', [adminAuthUser.id, staffAuthUser.id]);

  if (verifyError) {
    throw new Error(`Failed to verify updated roles: ${verifyError.message}`);
  }

  console.log('Verified updated roles:');
  for (const row of verifiedProfiles || []) {
    console.log(`- ${row.email} (${row.id}): role=${row.role}`);
  }
}

main().catch((err) => {
  console.error('Role initialization failed:', err.message);
  process.exit(1);
});
