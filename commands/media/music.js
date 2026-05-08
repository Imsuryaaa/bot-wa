/**
 * =============================================
 *   COMMAND: !music
 * =============================================
 * Download musik dari YouTube dan kirim ke grup.
 *
 * Cara pakai:
 * !music https://youtu.be/xxxxxxxx
 * !music https://www.youtube.com/watch?v=xxxxxxxx
 */

const { downloadYouTubeAudio, downloadBuffer } = require('../../services/musicService');
const { useLimit, getRemainingLimit } = require('../../database/db');
const { formatDuration, formatFileSize } = require('../../utils/messageHelper');
const config = require('../../config');

module.exports = {
  name: 'music',
  description: 'Download musik dari YouTube',
  usage: '!music <link YouTube>',
  category: 'media',
  groupOnly: true,
  limited: true, // terkena limit harian

  async execute(sock, msg, { args, fullArgs, senderNumber, groupId, reply, react }) {
    // Cek apakah ada URL
    if (!fullArgs) {
      return reply(
        '❌ *Format salah!*\n\n' +
        '📌 Cara pakai:\n' +
        '`!music <link YouTube>`\n\n' +
        '📌 Contoh:\n' +
        '`!music https://youtu.be/dQw4w9WgXcQ`'
      );
    }

    // Cek sisa limit
    const remaining = getRemainingLimit(senderNumber, 'music');
    if (remaining <= 0) {
      return reply(
        config.messages.limitReached.replace('{limit}', config.dailyLimit)
      );
    }

    await react('⏳');
    await reply(`${config.messages.processing}\n\n🔗 URL: ${fullArgs}`);

    try {
      // Dapatkan info dan URL audio
      const musicInfo = await downloadYouTubeAudio(fullArgs);

      // Kurangi limit sebelum download
      useLimit(senderNumber, 'music');

      await reply(
        `🎵 *${musicInfo.title}*\n` +
        (musicInfo.duration ? `⏱️ Durasi: ${formatDuration(musicInfo.duration)}\n` : '') +
        `📥 Sedang mendownload...`
      );

      // Download audio buffer
      const audioBuffer = await downloadBuffer(musicInfo.fileUrl);

      // Cek ukuran file
      if (audioBuffer.length > config.maxAudioSize) {
        return reply(
          `❌ File terlalu besar! (${formatFileSize(audioBuffer.length)})\n` +
          `Batas maksimum: ${formatFileSize(config.maxAudioSize)}`
        );
      }

      // Kirim audio
      await sock.sendMessage(groupId, {
        audio: audioBuffer,
        mimetype: 'audio/mpeg',
        ptt: false,
      }, { quoted: msg });

      await react('✅');
    } catch (error) {
      await react('❌');
      await reply(
        `❌ *Gagal download musik!*\n\n` +
        `Alasan: ${error.message}\n\n` +
        `💡 Tips:\n` +
        `• Pastikan link YouTube valid\n` +
        `• Coba link video lain\n` +
        `• Jika error API: Daftarkan API key di .env`
      );
    }
  },
};
