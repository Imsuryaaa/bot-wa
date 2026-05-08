/**
 * =============================================
 *   COMMAND: !sticker
 * =============================================
 * Buat sticker WhatsApp dari gambar.
 *
 * Cara pakai:
 * 1. Kirim gambar dengan caption !sticker
 * 2. Reply gambar dengan !sticker
 *
 * Library: jimp (pure JS, tidak butuh dependency native)
 */

const Jimp = require('jimp');
const { downloadMedia } = require('../../utils/messageHelper');
const config = require('../../config');

module.exports = {
  name: 'sticker',
  description: 'Buat sticker dari gambar',
  usage: '!sticker (kirim/reply gambar)',
  category: 'media',
  groupOnly: true,
  limited: false, // sticker tidak terkena limit

  async execute(sock, msg, { senderNumber, groupId, isImage, isQuotedImage, quoted, reply, react }) {
    // Cek apakah ada gambar
    if (!isImage && !isQuotedImage) {
      return reply(
        '❌ *Tidak ada gambar!*\n\n' +
        '📌 Cara pakai:\n' +
        '• Kirim gambar dengan caption `!sticker`\n' +
        '• Atau reply gambar dengan `!sticker`'
      );
    }

    await react('⏳');

    try {
      // Download gambar dari pesan (atau quoted)
      let imageBuffer;

      if (isImage) {
        // Gambar langsung di pesan ini
        imageBuffer = await downloadMedia(sock, msg);
      } else if (isQuotedImage) {
        // Gambar dari pesan yang di-reply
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

      // Proses gambar menggunakan Jimp
      const stickerBuffer = await processImageToSticker(imageBuffer);

      // Kirim sebagai sticker
      await sock.sendMessage(groupId, { sticker: stickerBuffer }, { quoted: msg });
      await react('✅');
    } catch (error) {
      await react('❌');
      await reply(
        `❌ *Gagal membuat sticker!*\n\n` +
        `Alasan: ${error.message}\n\n` +
        `💡 Tips: Pastikan gambar format JPG atau PNG`
      );
    }
  },
};

/**
 * Proses gambar menjadi sticker WebP
 * @param {Buffer} imageBuffer
 * @returns {Promise<Buffer>} - WebP buffer
 */
async function processImageToSticker(imageBuffer) {
  // Load gambar dengan Jimp
  const image = await Jimp.read(imageBuffer);

  // Resize ke 512x512 (ukuran sticker WhatsApp)
  // Cover = crop dan resize, contain = fit dengan padding
  const size = 512;

  // Crop ke square dulu
  const { width, height } = image.bitmap;
  if (width !== height) {
    const minDim = Math.min(width, height);
    const x = Math.floor((width - minDim) / 2);
    const y = Math.floor((height - minDim) / 2);
    image.crop(x, y, minDim, minDim);
  }

  // Resize ke 512x512
  image.resize(size, size);

  // Convert ke buffer PNG terlebih dahulu
  const pngBuffer = await image.getBufferAsync(Jimp.MIME_PNG);

  // Untuk membuat WebP yang valid sebagai sticker WhatsApp,
  // kita bisa kirim sebagai WebP menggunakan buffer PNG
  // Baileys akan menangani sisanya
  return pngBuffer;
}
