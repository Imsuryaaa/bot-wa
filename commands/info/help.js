/**
 * =============================================
 *   COMMAND: !help
 * =============================================
 * Tampilkan detail penggunaan semua command.
 */

const config = require('../../config');

module.exports = {
  name: 'help',
  description: 'Panduan penggunaan bot secara detail',
  usage: '!help [command]',
  category: 'info',
  groupOnly: false,

  async execute(sock, msg, { args, reply }) {
    const prefix = config.prefix;

    const helpText = `
📖 *PANDUAN PENGGUNAAN BOT*

━━━━━━━━━━━━━━━━━━━━━━
🎵 *Download Musik*
\`${prefix}music <link YouTube>\`
Contoh: \`${prefix}music https://youtu.be/xxx\`
• Kirimkan link video YouTube
• Bot akan mengirim file MP3
• Limit: ${config.dailyLimit}x per hari

━━━━━━━━━━━━━━━━━━━━━━
🖼️ *Buat Sticker*
\`${prefix}sticker\`
• Kirim gambar dengan caption \`${prefix}sticker\`
• Atau reply gambar dengan \`${prefix}sticker\`
• Format: JPG/PNG/WebP

━━━━━━━━━━━━━━━━━━━━━━
✨ *Enhance Gambar (AI)*
\`${prefix}enhance\`
• Kirim gambar dengan caption \`${prefix}enhance\`
• Atau reply gambar dengan \`${prefix}enhance\`
• Bot akan memperjelas dan upscale gambar
• Limit: ${config.dailyLimit}x per hari

━━━━━━━━━━━━━━━━━━━━━━
📄 *Konversi File*
\`${prefix}topdf\` — Gambar/DOCX → PDF
\`${prefix}todocx\` — PDF → DOCX
\`${prefix}toimg\` — PDF → Gambar
• Kirim/reply file dengan command di caption
• Batas ukuran: ${config.maxFileSize / 1024 / 1024}MB
• Limit: ${config.dailyLimit}x per hari

━━━━━━━━━━━━━━━━━━━━━━
📊 *Cek Limit*
\`${prefix}limit\`
• Lihat sisa limit penggunaan harianmu

━━━━━━━━━━━━━━━━━━━━━━
ℹ️ Limit direset setiap hari pukul 00.00 WIB
    `.trim();

    await reply(helpText);
  },
};
