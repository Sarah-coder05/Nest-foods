// Create a staff login with a temporary password (they must change it on first sign in).
// Usage (from nest-foods/):
//   npm run staff:create -- --name "Sarah Moses" --email someone@example.com --role super_admin
//   npm run staff:create -- --name "Blessing A." --phone "0803 123 4567"          (role defaults to admin)
// The temporary password is appended to staff-passwords.local.txt (never committed),
// not printed, so it does not end up in logs.
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';

const env = Object.fromEntries(fs.readFileSync(path.join(process.cwd(), '.env.local'), 'utf8').split('\n')
  .filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : undefined; };

const name = arg('name')?.trim();
const role = arg('role') ?? 'admin';
const email = arg('email')?.trim().toLowerCase();
let phone = arg('phone')?.replace(/\D/g, '');
if (phone?.startsWith('0') && phone.length === 11) phone = `234${phone.slice(1)}`;
if (!name || !['admin', 'super_admin'].includes(role) || (!email && !phone)) {
  console.error('Need --name, and --email or --phone; --role is admin or super_admin.'); process.exit(1);
}
if (phone && !/^234\d{10}$/.test(phone)) { console.error('Phone must be a Nigerian mobile number.'); process.exit(1); }

// Staff who sign in by phone get an address that can never receive mail (.invalid is reserved).
const loginEmail = email ?? `${phone}@phone.nestfood.invalid`;
const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
const group = () => Array.from(crypto.randomBytes(4), (b) => alphabet[b % alphabet.length]).join('');
const tempPassword = `${group()}-${group()}-${group()}`;

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await supabase.auth.admin.createUser({ email: loginEmail, password: tempPassword, email_confirm: true });
if (error) { console.error('Could not create the login:', error.message); process.exit(1); }

const { error: staffError } = await supabase.from('staff').insert({
  id: data.user.id, name, phone: phone ?? null, login_email: loginEmail, role, must_change_password: true,
});
if (staffError) {
  await supabase.auth.admin.deleteUser(data.user.id); // undo the half-made login
  console.error('Could not add the staff record:', staffError.message); process.exit(1);
}

const file = path.join(process.cwd(), 'staff-passwords.local.txt');
if (!fs.existsSync(file)) fs.writeFileSync(file, 'Nest Food staff temporary passwords. Each person must change theirs on first sign in.\nDelete this file once everyone has signed in.\n\n');
fs.appendFileSync(file, `${name} (${role === 'super_admin' ? 'super admin' : 'sales staff'})\n  Sign in with: ${email ?? phone}\n  Temporary password: ${tempPassword}\n\n`);
console.log(`Created ${role} login for ${name}. Temporary password saved in staff-passwords.local.txt`);
