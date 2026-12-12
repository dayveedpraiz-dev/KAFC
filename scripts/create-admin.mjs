// Bootstrap (or promote) a KCFA dashboard administrator.
//
//   npm run create-admin -- --email you@example.com --name "Your Name"
//   npm run create-admin -- --email helper@example.com --role admin
//   npm run create-admin -- --email you@example.com --reset-password
//
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the
// environment (npm run loads .env.local automatically). The password is
// typed at a hidden prompt, or taken from ADMIN_PASSWORD for automation.
// If the auth user already exists, its password is left unchanged unless
// --reset-password is given (the way back in if a super admin forgets it).
//
// Run this from your own machine only. Never ship the service-role key to
// the browser or commit it.

import { createClient } from '@supabase/supabase-js'

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback
}

function fail(message) {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

function promptHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process
    if (!stdin.isTTY) fail('No terminal to prompt in. Set ADMIN_PASSWORD instead.')
    stdout.write(question)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    let value = ''
    const onData = (ch) => {
      if (ch === '\r' || ch === '\n' || ch === '\u0004') {
        stdin.setRawMode(false)
        stdin.pause()
        stdin.off('data', onData)
        stdout.write('\n')
        resolve(value)
      } else if (ch === '\u0003') {
        stdout.write('\n')
        process.exit(130)
      } else if (ch === '\u007f' || ch === '\b') {
        value = value.slice(0, -1)
      } else {
        value += ch
      }
    }
    stdin.on('data', onData)
  })
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  fail('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (for example in .env.local).')
}

const email = String(arg('email', '')).trim().toLowerCase()
const fullName = arg('name', null)
const role = arg('role', 'super_admin')
const resetPassword = process.argv.includes('--reset-password')
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Pass a valid --email.')
if (!['super_admin', 'admin'].includes(role)) fail('--role must be super_admin or admin.')

const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

async function findUser(target) {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 })
    if (error) fail(`Could not list users: ${error.message}`)
    const hit = data.users.find((u) => u.email?.toLowerCase() === target)
    if (hit) return hit
    if (data.users.length < 200) return null
  }
  return null
}

async function askPassword() {
  const password = process.env.ADMIN_PASSWORD || (await promptHidden(`Password for ${email} (min 10 characters): `))
  if (password.length < 10) fail('Password must be at least 10 characters.')
  if (password.length > 72) fail('Password must be at most 72 characters.')
  return password
}

let user = await findUser(email)
if (user && resetPassword) {
  const { error } = await supabase.auth.admin.updateUserById(user.id, { password: await askPassword() })
  if (error) fail(`Could not reset the password: ${error.message}`)
  console.log(`• Reset the password for ${email}.`)
} else if (user) {
  console.log(`• Found existing auth user ${email}; keeping their password.`)
} else {
  const password = await askPassword()
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: fullName ? { full_name: fullName } : {},
  })
  if (error) fail(`Could not create the user: ${error.message}`)
  user = data.user
  console.log(`• Created auth user ${email}.`)
}

const { error: upsertError } = await supabase
  .from('admin_users')
  .upsert({ user_id: user.id, email, full_name: fullName, role, is_active: true }, { onConflict: 'user_id' })
if (upsertError) fail(`Could not save the admin role: ${upsertError.message}`)

console.log(`✔ ${email} is now an active ${role === 'super_admin' ? 'super admin' : 'admin'}.`)
console.log('  Sign in at /admin/login.')
