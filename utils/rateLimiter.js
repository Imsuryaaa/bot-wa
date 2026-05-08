/**
 * =============================================
 *   UTILS - RATE LIMITER
 * =============================================
 * Mencegah spam command dari satu user.
 * Menggunakan in-memory Map (reset saat restart).
 */

const config = require('../config');

// Map untuk menyimpan waktu terakhir user menggunakan command
// { "628xxx": timestamp }
const cooldowns = new Map();

/**
 * Cek apakah user sedang dalam cooldown
 * @param {string} number - Nomor WhatsApp user
 * @returns {{ onCooldown: boolean, remaining: number }} - remaining dalam detik
 */
function checkCooldown(number) {
  const now = Date.now();
  const lastUsed = cooldowns.get(number);

  if (!lastUsed) return { onCooldown: false, remaining: 0 };

  const elapsed = now - lastUsed;
  const cooldownMs = config.cooldown;

  if (elapsed < cooldownMs) {
    const remaining = Math.ceil((cooldownMs - elapsed) / 1000);
    return { onCooldown: true, remaining };
  }

  return { onCooldown: false, remaining: 0 };
}

/**
 * Set waktu penggunaan command untuk user
 * @param {string} number - Nomor WhatsApp user
 */
function setCooldown(number) {
  cooldowns.set(number, Date.now());
}

/**
 * Hapus cooldown user (untuk admin bypass)
 * @param {string} number - Nomor WhatsApp user
 */
function clearCooldown(number) {
  cooldowns.delete(number);
}

module.exports = { checkCooldown, setCooldown, clearCooldown };
