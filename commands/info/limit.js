/**
 * =============================================
 *   COMMAND: !limit
 * =============================================
 * Tampilkan sisa limit penggunaan fitur harian.
 */

const { getLimitStatus, isAdmin } = require('../../database/db');
const config = require('../../config');

module.exports = {
  name: 'limit',
  description: 'Cek sisa limit penggunaan harian',
  usage: '!limit',
  category: 'info',
  groupOnly: false,

  async execute(sock, msg, { senderNumber, reply }) {
    const status = getLimitStatus(senderNumber);
    const adminStatus = isAdmin(senderNumber);

    const today = new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Jakarta',
    });

    let text = `📊 *Limit Penggunaan Harianmu*\n`;
    text += `📅 ${today}\n\n`;

    if (adminStatus) {
      text += `👑 Kamu adalah *Admin Bot*\n`;
      text += `✅ Semua fitur: *Unlimited*\n`;
    } else {
      text += `👤 Status: *User Biasa*\n`;
      text += `📌 Batas harian: *${config.dailyLimit}x per fitur*\n\n`;
      text += `━━━━━━━━━━━━━━━\n`;

      const featureNames = {
        music: '🎵 Music Download',
        enhance: '✨ Image Enhance',
        topdf: '📄 Convert → PDF',
        todocx: '📝 Convert → DOCX',
        toimg: '🖼️ Convert → Gambar',
      };

      for (const [feature, info] of Object.entries(status)) {
        const label = featureNames[feature] || feature;
        const bar = generateBar(info.used, config.dailyLimit);
        const remaining = info.remaining;
        const emoji = remaining > 0 ? '🟢' : '🔴';
        text += `${emoji} ${label}\n`;
        text += `   ${bar} (${info.used}/${config.dailyLimit} | sisa: ${remaining})\n`;
      }

      text += `\n⏰ Reset: 00.00 WIB`;
    }

    await reply(text);
  },
};

/**
 * Generate progress bar teks
 * @param {number} used - Sudah dipakai
 * @param {number} max - Maksimum
 * @returns {string} - "████░░░░"
 */
function generateBar(used, max) {
  const filled = Math.min(used, max);
  const empty = max - filled;
  return '█'.repeat(filled) + '░'.repeat(empty);
}
