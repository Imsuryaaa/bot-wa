/**
 * =============================================
 *   COMMAND: !menu
 * =============================================
 * Menampilkan daftar semua command yang tersedia.
 */

const config = require('../../config');
const { isAdmin } = require('../../database/db');

module.exports = {
  name: 'menu',
  description: 'Tampilkan semua command yang tersedia',
  usage: '!menu',
  category: 'info',
  groupOnly: false, // menu bisa dilihat di PM

  async execute(sock, msg, { senderNumber, reply }) {
    const adminStatus = isAdmin(senderNumber) ? '👑 Admin Bot' : '👤 User Biasa';
    const prefix = config.prefix;

    const menuText = `
╔══════════════════════════╗
║   🤖 *${config.botName}* v${config.botVersion}   ║
╚══════════════════════════╝

👋 Halo! Saya adalah bot WhatsApp grup.
📊 Status kamu: ${adminStatus}
⚡ Prefix: \`${prefix}\`

━━━━━━━━━━━━━━━━━━━━━━
📋 *INFO & UMUM*
━━━━━━━━━━━━━━━━━━━━━━
• \`${prefix}menu\` — Tampilkan menu ini
• \`${prefix}help\` — Bantuan detail command
• \`${prefix}ping\` — Cek status bot
• \`${prefix}limit\` — Cek sisa limit harian

━━━━━━━━━━━━━━━━━━━━━━
🎵 *MEDIA (Terkena Limit)*
━━━━━━━━━━━━━━━━━━━━━━
• \`${prefix}music <link YouTube>\` — Download musik
• \`${prefix}sticker\` — Buat sticker dari gambar

━━━━━━━━━━━━━━━━━━━━━━
🖼️ *IMAGE AI (Terkena Limit)*
━━━━━━━━━━━━━━━━━━━━━━
• \`${prefix}enhance\` — Perjelas/enhance gambar

━━━━━━━━━━━━━━━━━━━━━━
📄 *CONVERT FILE (Terkena Limit)*
━━━━━━━━━━━━━━━━━━━━━━
• \`${prefix}topdf\` — Konvert gambar/docx → PDF
• \`${prefix}todocx\` — Konvert PDF → DOCX
• \`${prefix}toimg\` — Konvert PDF → Gambar

━━━━━━━━━━━━━━━━━━━━━━
👑 *ADMIN BOT*
━━━━━━━━━━━━━━━━━━━━━━
• \`${prefix}addadmin <nomor>\` — Tambah admin
• \`${prefix}deladmin <nomor>\` — Hapus admin

━━━━━━━━━━━━━━━━━━━━━━
⚠️ *Catatan:*
• Bot hanya aktif di grup WhatsApp
• User biasa: ${config.dailyLimit}x/hari untuk fitur berbintang
• Admin bot: unlimited akses
    `.trim();

    await reply(menuText);
  },
};
