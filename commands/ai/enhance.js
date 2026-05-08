/**
 * =============================================
 *   COMMAND: !enhance
 * =============================================
 * Enhance/perjelas gambar menggunakan AI (Replicate.com).
 *
 * Cara pakai:
 * 1. Kirim gambar dengan caption !enhance
 * 2. Reply gambar dengan !enhance
 */

const { enhanceImage } = require('../../services/enhanceService');
const { downloadMedia } = require('../../utils/messageHelper');
const { useLimit, getRemainingLimit } = require('../../database/db');
const { formatFileSize } = require('../../utils/messageHelper');
const config = require('../../config');

module.exports = {
  name: 'enhance',
  description: 'Enhance/perjelas gambar menggunakan AI',
  usage: '!enhance (kirim/reply gambar)',
  category: 'ai',
  groupOnly: true,
  limited: true, // terkena limit harian

  async execute(sock, msg, { senderNumber, groupId, isImage, isQuotedImage, quoted, reply, react }) {
    // Cek apakah ada gambar
    if (!isImage && !isQuotedImage) {
      return reply(
        '❌ *Tidak ada gambar!*\n\n' +
        '📌 Cara pakai:\n' +
        '• Kirim gambar dengan caption `!enhance`\n' +
        '• Atau reply gambar dengan `!enhance`'
      );
    }

    // Cek sisa limit
    const remaining = getRemainingLimit(senderNumber, 'enhance');
    if (remaining <= 0) {
      return reply(config.messages.limitReached.replace('{limit}', config.dailyLimit));
    }

    await react('⏳');
    await reply(`${config.messages.processing}\n\n✨ Proses enhance gambar bisa memakan waktu 30-60 detik...`);

    try {
      // Download gambar
      let imageBuffer;

      if (isImage) {
        imageBuffer = await downloadMedia(sock, msg);
      } else if (isQuotedImage) {
        const quotedMsg = {
          key: {
            remoteJid: msg.key.remoteJid,
            id: msg.message?.extendedTextMessage?.contextInfo?.stanzaId,
            participant: msg.message?.extendedTextMessage?.contextInfo?.participant,
          },
          message: quoted,
        };
        imageBuffer = await downloadMedia(sock, quotedMsg);
      }

      if (!imageBuffer || imageBuffer.length === 0) {
        throw new Error('Gagal mengunduh gambar.');
      }

      // Cek ukuran (batas 5MB untuk enhance)
      if (imageBuffer.length > 5 * 1024 * 1024) {
        return reply(
          `❌ Gambar terlalu besar! (${formatFileSize(imageBuffer.length)})\n` +
          `Batas untuk enhance: 5 MB`
        );
      }

      // Kurangi limit
      useLimit(senderNumber, 'enhance');

      // Proses enhance
      const enhancedBuffer = await enhanceImage(imageBuffer, 4);

      // Kirim gambar hasil
      await sock.sendMessage(
        groupId,
        {
          image: enhancedBuffer,
          caption: '✨ *Gambar berhasil di-enhance (4x upscale)*',
        },
        { quoted: msg }
      );

      await react('✅');
    } catch (error) {
      await react('❌');
      await reply(
        `❌ *Gagal enhance gambar!*\n\n` +
        `Alasan: ${error.message}`
      );
    }
  },
};
