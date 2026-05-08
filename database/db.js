/**
 * =============================================
 *   DATABASE - JSON FILE BASED
 * =============================================
 * Database sederhana berbasis file JSON.
 * Tidak butuh library native (SQLite dll) sehingga
 * kompatibel dengan semua platform termasuk Render.com.
 *
 * Struktur data (database/bot.json):
 * {
 *   "admins": ["628xxx", "628yyy"],
 *   "userLimits": {
 *     "628xxx": {
 *       "2024-01-15": { "music": 2, "enhance": 1 }
 *     }
 *   },
 *   "activityLog": [ ... ]
 * }
 */

const fs = require('fs');
const path = require('path');
const config = require('../config');

// Path file database
const DB_PATH = path.resolve('./database/bot.json');

// Pastikan folder database ada
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// =============================================
//   DATABASE CORE (Read / Write)
// =============================================

/**
 * Baca data dari file JSON
 * @returns {Object} - Data database
 */
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return getDefaultDB();
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return getDefaultDB();
  }
}

/**
 * Tulis data ke file JSON
 * @param {Object} data - Data yang akan disimpan
 */
function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Struktur data database default
 */
function getDefaultDB() {
  return {
    admins: [],
    userLimits: {},
    activityLog: [],
  };
}

/**
 * Inisialisasi database (buat file jika belum ada)
 */
function initDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    writeDB(getDefaultDB());
  }
  console.log('✅ Database (JSON) berhasil diinisialisasi:', DB_PATH);
}

// =============================================
//   ADMIN MANAGEMENT
// =============================================

/**
 * Cek apakah nomor adalah admin bot
 * @param {string} number - Nomor WhatsApp (tanpa @s.whatsapp.net)
 * @returns {boolean}
 */
function isAdmin(number) {
  // Owner selalu admin
  if (config.ownerNumber.includes(number)) return true;

  const db = readDB();
  return db.admins.includes(number);
}

/**
 * Tambah admin baru
 * @param {string} number - Nomor yang akan dijadikan admin
 * @param {string} addedBy - Nomor yang menambahkan
 * @returns {boolean}
 */
function addAdmin(number, addedBy) {
  const db = readDB();

  if (db.admins.includes(number)) return false; // Sudah ada

  db.admins.push(number);
  writeDB(db);
  return true;
}

/**
 * Hapus admin
 * @param {string} number - Nomor yang akan dihapus
 * @returns {boolean}
 */
function removeAdmin(number) {
  // Tidak bisa hapus owner
  if (config.ownerNumber.includes(number)) return false;

  const db = readDB();
  const index = db.admins.indexOf(number);

  if (index === -1) return false;

  db.admins.splice(index, 1);
  writeDB(db);
  return true;
}

/**
 * Ambil semua admin
 * @returns {string[]}
 */
function getAllAdmins() {
  const db = readDB();
  // Gabungkan owner + admin dari database (deduplicate)
  return [...new Set([...config.ownerNumber, ...db.admins])];
}

// =============================================
//   LIMIT MANAGEMENT
// =============================================

/**
 * Ambil tanggal hari ini (format YYYY-MM-DD WIB)
 * @returns {string}
 */
function getToday() {
  return new Date().toLocaleDateString('id-ID', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).split('/').reverse().join('-');
}

/**
 * Ambil sisa limit user untuk fitur tertentu
 * @param {string} number - Nomor WhatsApp
 * @param {string} feature - Nama fitur
 * @returns {number} - Sisa limit
 */
function getRemainingLimit(number, feature) {
  if (isAdmin(number)) return 999;

  const db = readDB();
  const today = getToday();

  const used = db.userLimits?.[number]?.[today]?.[feature] || 0;
  return Math.max(0, config.dailyLimit - used);
}

/**
 * Catat penggunaan limit (kurangi 1)
 * @param {string} number - Nomor WhatsApp
 * @param {string} feature - Nama fitur
 * @returns {boolean} - true jika masih ada limit
 */
function useLimit(number, feature) {
  if (isAdmin(number)) return true;

  const remaining = getRemainingLimit(number, feature);
  if (remaining <= 0) return false;

  const db = readDB();
  const today = getToday();

  // Inisialisasi struktur jika belum ada
  if (!db.userLimits) db.userLimits = {};
  if (!db.userLimits[number]) db.userLimits[number] = {};
  if (!db.userLimits[number][today]) db.userLimits[number][today] = {};

  const current = db.userLimits[number][today][feature] || 0;
  db.userLimits[number][today][feature] = current + 1;

  writeDB(db);
  return true;
}

/**
 * Ambil status limit semua fitur untuk user
 * @param {string} number - Nomor WhatsApp
 * @returns {Object} - { feature: { used, remaining } }
 */
function getLimitStatus(number) {
  if (isAdmin(number)) {
    return config.limitedFeatures.reduce((acc, f) => {
      acc[f] = { used: 0, remaining: 999, isAdmin: true };
      return acc;
    }, {});
  }

  const db = readDB();
  const today = getToday();
  const todayData = db.userLimits?.[number]?.[today] || {};

  return config.limitedFeatures.reduce((acc, f) => {
    const used = todayData[f] || 0;
    acc[f] = { used, remaining: Math.max(0, config.dailyLimit - used) };
    return acc;
  }, {});
}

// =============================================
//   ACTIVITY LOG
// =============================================

/**
 * Catat log aktivitas
 * @param {string} number - Nomor pengirim
 * @param {string} command - Command yang dijalankan
 * @param {string} groupId - ID grup
 * @param {string} status - Status (success/error/limit)
 */
function logActivity(number, command, groupId, status = 'success') {
  try {
    const db = readDB();
    if (!db.activityLog) db.activityLog = [];

    // Simpan max 500 log terakhir
    db.activityLog.push({
      number,
      command,
      groupId,
      status,
      createdAt: new Date().toISOString(),
    });

    if (db.activityLog.length > 500) {
      db.activityLog = db.activityLog.slice(-500);
    }

    writeDB(db);
  } catch {
    // Tidak kritis
  }
}

module.exports = {
  initDatabase,
  isAdmin,
  addAdmin,
  removeAdmin,
  getAllAdmins,
  getRemainingLimit,
  useLimit,
  getLimitStatus,
  logActivity,
};
