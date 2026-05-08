/**
 * =============================================
 *   UTILS - MESSAGE HELPER
 * =============================================
 * Fungsi-fungsi pembantu untuk operasi pesan WhatsApp.
 * Digunakan di seluruh command handler.
 */

const config = require('../config');

/**
 * Kirim pesan teks biasa ke grup/chat
 * @param {Object} sock - Koneksi Baileys
 * @param {string} jid - ID chat/grup (misal: 1234@g.us)
 * @param {string} text - Isi pesan
 * @param {Object} quoted - Pesan yang di-quote (opsional)
 */
async function sendText(sock, jid, text, quoted = null) {
  const options = { text };
  if (quoted) options.quoted = quoted;
  return sock.sendMessage(jid, options);
}

/**
 * Kirim gambar ke grup/chat
 * @param {Object} sock - Koneksi Baileys
 * @param {string} jid - ID chat/grup
 * @param {Buffer|string} image - Buffer gambar atau URL
 * @param {string} caption - Caption gambar (opsional)
 * @param {Object} quoted - Pesan yang di-quote (opsional)
 */
async function sendImage(sock, jid, image, caption = '', quoted = null) {
  const msg = {
    image: Buffer.isBuffer(image) ? image : { url: image },
    caption,
  };
  const options = {};
  if (quoted) options.quoted = quoted;
  return sock.sendMessage(jid, msg, options);
}

/**
 * Kirim audio (voice note atau musik) ke grup/chat
 * @param {Object} sock - Koneksi Baileys
 * @param {string} jid - ID chat/grup
 * @param {Buffer|string} audio - Buffer audio atau URL
 * @param {boolean} ptt - true = voice note (push-to-talk)
 * @param {Object} quoted - Pesan yang di-quote (opsional)
 */
async function sendAudio(sock, jid, audio, ptt = false, quoted = null) {
  const msg = {
    audio: Buffer.isBuffer(audio) ? audio : { url: audio },
    mimetype: 'audio/mpeg',
    ptt,
  };
  const options = {};
  if (quoted) options.quoted = quoted;
  return sock.sendMessage(jid, msg, options);
}

/**
 * Kirim sticker ke grup/chat
 * @param {Object} sock - Koneksi Baileys
 * @param {string} jid - ID chat/grup
 * @param {Buffer} sticker - Buffer sticker (format WebP)
 * @param {Object} quoted - Pesan yang di-quote (opsional)
 */
async function sendSticker(sock, jid, sticker, quoted = null) {
  const msg = { sticker };
  const options = {};
  if (quoted) options.quoted = quoted;
  return sock.sendMessage(jid, msg, options);
}

/**
 * Kirim dokumen/file ke grup/chat
 * @param {Object} sock - Koneksi Baileys
 * @param {string} jid - ID chat/grup
 * @param {Buffer} document - Buffer file
 * @param {string} filename - Nama file dengan ekstensi
 * @param {string} mimetype - MIME type file
 * @param {Object} quoted - Pesan yang di-quote (opsional)
 */
async function sendDocument(sock, jid, document, filename, mimetype, quoted = null) {
  const msg = { document, filename, mimetype };
  const options = {};
  if (quoted) options.quoted = quoted;
  return sock.sendMessage(jid, msg, options);
}

/**
 * React (emoji) ke pesan tertentu
 * @param {Object} sock - Koneksi Baileys
 * @param {string} jid - ID chat
 * @param {Object} msg - Object pesan yang di-react
 * @param {string} emoji - Emoji reaction
 */
async function reactToMessage(sock, jid, msg, emoji) {
  return sock.sendMessage(jid, {
    react: {
      text: emoji,
      key: msg.key,
    },
  });
}

/**
 * Kirim pesan reply ke pesan tertentu
 * @param {Object} sock - Koneksi Baileys
 * @param {string} jid - ID chat
 * @param {string} text - Isi reply
 * @param {Object} quoted - Pesan yang di-reply
 */
async function reply(sock, jid, text, quoted) {
  return sendText(sock, jid, text, quoted);
}

/**
 * Download media dari pesan WhatsApp
 * @param {Object} sock - Koneksi Baileys
 * @param {Object} msg - Object pesan lengkap
 * @returns {Buffer} - Buffer media
 */
async function downloadMedia(sock, msg) {
  const { downloadMediaMessage } = require('@whiskeysockets/baileys');
  return downloadMediaMessage(msg, 'buffer', {});
}

/**
 * Ekstrak info dari pesan masuk
 * @param {Object} msg - Raw message dari Baileys
 * @returns {Object} - Info yang sudah diekstrak
 */
function extractMessageInfo(msg) {
  const msgType = Object.keys(msg.message || {})[0];
  const body =
    msg.message?.conversation ||
    msg.message?.extendedTextMessage?.text ||
    msg.message?.imageMessage?.caption ||
    msg.message?.videoMessage?.caption ||
    msg.message?.documentMessage?.caption ||
    '';

  const isGroup = msg.key?.remoteJid?.endsWith('@g.us');
  const sender = isGroup
    ? msg.key?.participant || msg.participant
    : msg.key?.remoteJid;

  const senderNumber = sender?.split('@')[0] || '';
  const groupId = isGroup ? msg.key?.remoteJid : null;

  // Cek apakah pesan berisi media
  const isImage = msgType === 'imageMessage';
  const isVideo = msgType === 'videoMessage';
  const isAudio = msgType === 'audioMessage';
  const isDocument = msgType === 'documentMessage';
  const isSticker = msgType === 'stickerMessage';
  const hasMedia = isImage || isVideo || isAudio || isDocument;

  // Cek apakah ini reply dari pesan lain
  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
  const quotedType = quoted ? Object.keys(quoted)[0] : null;

  return {
    msgType,
    body,
    isGroup,
    sender,
    senderNumber,
    groupId,
    isImage,
    isVideo,
    isAudio,
    isDocument,
    isSticker,
    hasMedia,
    quoted,
    quotedType,
    isQuotedImage: quotedType === 'imageMessage',
    isQuotedDocument: quotedType === 'documentMessage',
  };
}

/**
 * Parse command dari teks pesan
 * @param {string} text - Teks pesan
 * @param {string} prefix - Prefix command (default dari config)
 * @returns {{ isCommand, command, args, fullArgs }}
 */
function parseCommand(text, prefix = config.prefix) {
  if (!text.startsWith(prefix)) {
    return { isCommand: false, command: '', args: [], fullArgs: '' };
  }

  const withoutPrefix = text.slice(prefix.length).trim();
  const parts = withoutPrefix.split(/\s+/);
  const command = parts[0].toLowerCase();
  const args = parts.slice(1);
  const fullArgs = args.join(' ');

  return { isCommand: true, command, args, fullArgs };
}

/**
 * Format nomor WhatsApp ke format standar
 * Misal: 08xxx → 628xxx
 * @param {string} number - Nomor WhatsApp mentah
 * @returns {string} - Nomor terformat
 */
function formatNumber(number) {
  let num = number.replace(/[^0-9]/g, '');
  if (num.startsWith('0')) num = '62' + num.slice(1);
  if (!num.startsWith('62')) num = '62' + num;
  return num;
}

/**
 * Mention user dari nomor
 * @param {string} number - Nomor WhatsApp
 * @returns {string} - @628xxx format
 */
function mentionUser(number) {
  return `@${number.split('@')[0]}`;
}

/**
 * Format ukuran file ke string yang mudah dibaca
 * @param {number} bytes - Ukuran dalam bytes
 * @returns {string} - Misal: "1.5 MB"
 */
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

/**
 * Format durasi detik ke mm:ss
 * @param {number} seconds
 * @returns {string}
 */
function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Delay/sleep async
 * @param {number} ms - Milidetik
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
  sendText,
  sendImage,
  sendAudio,
  sendSticker,
  sendDocument,
  reactToMessage,
  reply,
  downloadMedia,
  extractMessageInfo,
  parseCommand,
  formatNumber,
  mentionUser,
  formatFileSize,
  formatDuration,
  sleep,
};
