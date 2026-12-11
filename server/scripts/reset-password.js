const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const { db } = require('../src/db/database');

function sanitizePhone(phone) {
  let cleaned = String(phone || '').replace(/[\s-]/g, '');
  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }
  return cleaned;
}

function main() {
  const [, , rawPhone, newPassword] = process.argv;

  if (!rawPhone || !newPassword) {
    console.error('Usage: node scripts/reset-password.js <10-digit-phone> <newPassword>');
    process.exit(1);
  }

  const phone = sanitizePhone(rawPhone);
  if (!/^\d{10}$/.test(phone)) {
    console.error('Error: Phone number must be a valid 10-digit mobile number.');
    process.exit(1);
  }

  if (String(newPassword).length < 8) {
    console.error('Error: New password must be at least 8 characters long.');
    process.exit(1);
  }

  const farmer = db.prepare('SELECT id, full_name, phone FROM farmers WHERE phone = ?').get(phone);
  if (!farmer) {
    console.error(`Error: No farmer account found for phone ${phone}.`);
    process.exit(1);
  }

  const passwordHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE farmers SET password_hash = ? WHERE id = ?').run(passwordHash, farmer.id);

  console.log(`Password updated for ${farmer.full_name} (${farmer.phone}).`);
  process.exit(0);
}

main();
