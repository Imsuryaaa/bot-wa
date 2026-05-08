/**
 * =============================================
 *   COMMAND: !topdf, !todocx, !toimg
 * =============================================
 * Konversi file menggunakan CloudConvert API.
 *
 * Cara pakai:
 * - Kirim file/gambar dengan caption !topdf / !todocx / !toimg
 * - Atau reply file dengan command tersebut
 */

const { convertFile } = require('../../services/convertService');
const { downloadMedia, formatFileSize } = require('../../utils/messageHelper');
const { useLimit, getRemainingLimit } = require('../../database/db');
const config = require('../../config');

// Format MIME type ke ekstensi
const mimeToExt = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/msword': 'doc',
};

// MIME type untuk output
const extToMime = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  png: 'image/png',
};

/**
 * Factory function untuk membuat command converter
 */
function createConvertCommand(commandName, targetFormat, allowedInputs, description) {
  return {
    name: commandName,
    description,
    usage: `!${commandName} (kirim/reply file)`,
    category: 'convert',
    groupOnly: true,
    limited: true,

    async execute(sock, msg, { senderNumber, groupId, msgType, isImage, isDocument, isQuotedImage, isQuotedDocument, quoted, reply, react }) {
      // Tentukan apakah ada file/gambar
      const hasFile = isImage || isDocument;
      const hasQuotedFile = isQuotedImage || isQuotedDocument;

      if (!hasFile && !hasQuotedFile) {
        return reply(
          `❌ *Tidak ada file!*\n\n` +
          `📌 Cara pakai:\n` +
          `• Kirim file dengan caption \`!${commandName}\`\n` +
          `• Atau reply file dengan \`!${commandName}\`\n\n` +
          `📌 Format yang didukung: ${allowedInputs.join(', ')}`
        );
      }

      // Cek limit
      const featureName = commandName; // 'topdf', 'todocx', 'toimg'
      const remaining = getRemainingLimit(senderNumber, featureName);
      if (remaining <= 0) {
        return reply(config.messages.limitReached.replace('{limit}', config.dailyLimit));
      }

      await react('⏳');
      await reply(`${config.messages.processing}\n\n🔄 Mengkonversi ke ${targetFormat.toUpperCase()}...`);

      try {
        // Tentukan pesan target untuk download
        let targetMsg = msg;
        let targetMsgType = msgType;

        if (!hasFile && hasQuotedFile) {
          // File dari quoted message
          const quotedType = isQuotedImage ? 'imageMessage' : 'documentMessage';
          targetMsg = {
            key: {
              remoteJid: msg.key.remoteJid,
              id: msg.message?.extendedTextMessage?.contextInfo?.stanzaId,
              participant: msg.message?.extendedTextMessage?.contextInfo?.participant,
            },
            message: quoted,
          };
          targetMsgType = quotedType;
        }

        // Download file
        const fileBuffer = await downloadMedia(sock, targetMsg);

        if (!fileBuffer || fileBuffer.length === 0) {
          throw new Error('Gagal mengunduh file.');
        }

        // Cek ukuran
        if (fileBuffer.length > config.maxFileSize) {
          return reply(
            `❌ File terlalu besar! (${formatFileSize(fileBuffer.length)})\n` +
            `Batas maksimum: ${formatFileSize(config.maxFileSize)}`
          );
        }

        // Tentukan format sumber
        let msgData;
        if (hasFile) {
          msgData = isImage
            ? msg.message?.imageMessage
            : msg.message?.documentMessage;
        } else {
          msgData = isQuotedImage ? quoted?.imageMessage : quoted?.documentMessage;
        }

        const mimetype = msgData?.mimetype || 'application/octet-stream';
        const fromFormat = mimeToExt[mimetype];

        if (!fromFormat) {
          throw new Error(`Format file tidak dikenal: ${mimetype}`);
        }

        // Cek apakah format didukung untuk konversi ini
        if (!allowedInputs.includes(fromFormat)) {
          return reply(
            `❌ Format *${fromFormat.toUpperCase()}* tidak didukung untuk konversi ini.\n` +
            `📌 Format yang bisa dikonversi ke ${targetFormat.toUpperCase()}: ${allowedInputs.join(', ')}`
          );
        }

        // Kurangi limit
        useLimit(senderNumber, featureName);

        // Konversi file
        const resultBuffer = await convertFile(fileBuffer, fromFormat, targetFormat);

        // Nama file output
        const originalName = msgData?.fileName || 'file';
        const baseName = originalName.replace(/\.[^.]+$/, '');
        const outputFilename = `${baseName}.${targetFormat}`;
        const outputMime = extToMime[targetFormat] || 'application/octet-stream';

        // Kirim file hasil
        await sock.sendMessage(
          groupId,
          {
            document: resultBuffer,
            fileName: outputFilename,
            mimetype: outputMime,
            caption: `✅ *File berhasil dikonversi!*\n📄 ${outputFilename} (${formatFileSize(resultBuffer.length)})`,
          },
          { quoted: msg }
        );

        await react('✅');
      } catch (error) {
        await react('❌');
        await reply(
          `❌ *Gagal mengkonversi file!*\n\n` +
          `Alasan: ${error.message}`
        );
      }
    },
  };
}

// Export semua command konversi
module.exports = [
  createConvertCommand(
    'topdf',
    'pdf',
    ['jpg', 'jpeg', 'png', 'webp', 'docx', 'doc'],
    'Konversi gambar/DOCX ke PDF'
  ),
  createConvertCommand(
    'todocx',
    'docx',
    ['pdf'],
    'Konversi PDF ke DOCX'
  ),
  createConvertCommand(
    'toimg',
    'jpg',
    ['pdf'],
    'Konversi PDF ke gambar JPG'
  ),
];
