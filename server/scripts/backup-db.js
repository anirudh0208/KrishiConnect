const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const Database = require('better-sqlite3');

function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join('');
}

async function backupDatabase({ sourcePath, destPath } = {}) {
  const rawDbPath = sourcePath || (process.env.DB_PATH ? process.env.DB_PATH.trim() : '');
  const resolvedSource = rawDbPath
    ? path.resolve(rawDbPath)
    : path.join(__dirname, '..', 'data', 'market.db');

  if (!fs.existsSync(resolvedSource)) {
    throw new Error(`Source database not found at ${resolvedSource}`);
  }

  const defaultBackupDir = path.join(path.dirname(resolvedSource), 'backups');
  const resolvedDest = destPath
    ? path.resolve(destPath)
    : path.join(defaultBackupDir, `market-backup-${formatTimestamp()}.db`);

  fs.mkdirSync(path.dirname(resolvedDest), { recursive: true });

  const db = new Database(resolvedSource, { fileMustExist: true });
  try {
    db.pragma('busy_timeout = 5000');
    await db.backup(resolvedDest);
    return { source: resolvedSource, destination: resolvedDest };
  } finally {
    db.close();
  }
}

if (require.main === module) {
  const argDest = process.argv[2];
  backupDatabase({ destPath: argDest })
    .then(({ source, destination }) => {
      console.log(JSON.stringify({ status: 'ok', source, destination }));
    })
    .catch((err) => {
      console.error(JSON.stringify({ status: 'error', error: err.message }));
      process.exit(1);
    });
}

module.exports = {
  backupDatabase,
};
