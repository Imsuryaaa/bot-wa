/**
 * =============================================
 *   COMMAND HANDLER - LOADER & ROUTER
 * =============================================
 * Memuat semua command secara otomatis dari folder /commands
 * dan mengarahkan pesan ke command yang tepat.
 */

const fs = require('fs');
const path = require('path');
const { botLogger } = require('../utils/logger');
const { parseCommand, extractMessageInfo, reply: replyFn } = require('../utils/messageHelper');
const { checkCooldown, setCooldown } = require('../utils/rateLimiter');
const { isAdmin, logActivity } = require('../database/db');
const config = require('../config');

// Map untuk menyimpan semua command: { 'ping': commandObject, ... }
const commands = new Map();

/**
 * Load semua file command dari folder /commands secara rekursif
 */
function loadCommands() {
  const commandsDir = path.join(__dirname, '../commands');
  loadFromDir(commandsDir);

  botLogger.info(`📦 Loaded ${commands.size} command(s): ${[...commands.keys()].join(', ')}`);
}

function loadFromDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      // Rekursif ke sub-folder
      loadFromDir(fullPath);
    } else if (entry.name.endsWith('.js')) {
      try {
        const command = require(fullPath);

        // Command bisa berupa object tunggal atau array (misal adminManager.js)
        const commandList = Array.isArray(command) ? command : [command];

        for (const cmd of commandList) {
          if (cmd.name && typeof cmd.execute === 'function') {
            commands.set(cmd.name.toLowerCase(), cmd);
          }
        }
      } catch (err) {
        botLogger.error(`❌ Error loading command ${entry.name}: ${err.message}`);
      }
    }
  }
}

/**
 * Handle pesan masuk dan arahkan ke command yang sesuai
 * @param {Object} sock - Koneksi Baileys
 * @param {Object} msg - Pesan masuk dari Baileys
 */
async function handleMessage(sock, msg) {
  try {
    // Skip pesan dari diri sendiri
    if (msg.key.fromMe) return;

    // Skip jika pesan tidak memiliki content
    if (!msg.message) return;

    // Ekstrak info pesan
    const info = extractMessageInfo(msg);
    const { body, isGroup, senderNumber, groupId, isImage, isDocument, isQuotedImage, isQuotedDocument, quoted, quotedType } = info;

    // === MODE GRUP ONLY ===
    if (config.groupOnly && !isGroup) {
      // Balas di private chat jika bukan grup
      if (body && body.startsWith(config.prefix)) {
        await sock.sendMessage(msg.key.remoteJid, {
          text: config.messages.groupOnly,
        });
      }
      return;
    }

    // === PARSE COMMAND ===
    const { isCommand, command, args, fullArgs } = parseCommand(body);

    if (!isCommand) return; // Bukan command, abaikan

    // Cari command di registry
    const cmd = commands.get(command);

    if (!cmd) {
      // Command tidak dikenal
      await sock.sendMessage(
        msg.key.remoteJid,
        {
          text: config.messages.unknownCommand.replace('{prefix}', config.prefix),
        },
        { quoted: msg }
      );
      return;
    }

    // === CEK GRUP ONLY ===
    if (cmd.groupOnly && !isGroup) {
      await sock.sendMessage(msg.key.remoteJid, {
        text: config.messages.groupOnly,
      });
      return;
    }

    // === CEK ADMIN ONLY ===
    if (cmd.adminOnly && !isAdmin(senderNumber)) {
      await sock.sendMessage(
        msg.key.remoteJid,
        { text: '❌ Command ini hanya bisa digunakan oleh *Admin Bot*.' },
        { quoted: msg }
      );
      return;
    }

    // === RATE LIMIT / COOLDOWN ===
    // Admin bypass cooldown
    if (!isAdmin(senderNumber)) {
      const { onCooldown, remaining } = checkCooldown(senderNumber);
      if (onCooldown) {
        await sock.sendMessage(
          msg.key.remoteJid,
          { text: `⏳ Tunggu ${remaining} detik sebelum menggunakan command lagi.` },
          { quoted: msg }
        );
        return;
      }
    }

    // Set cooldown untuk user ini
    setCooldown(senderNumber);

    // === LOG AKTIVITAS ===
    botLogger.command(senderNumber, `${config.prefix}${command}`, groupId);

    // === HELPER FUNCTIONS untuk dikirim ke command ===
    const jid = msg.key.remoteJid;

    const helpers = {
      args,
      fullArgs,
      senderNumber,
      groupId,
      isGroup,
      isImage: info.isImage,
      isVideo: info.isVideo,
      isAudio: info.isAudio,
      isDocument: info.isDocument,
      isQuotedImage,
      isQuotedDocument,
      quoted,
      quotedType,

      // Fungsi helper yang bisa langsung digunakan di command
      reply: (text) => sock.sendMessage(jid, { text }, { quoted: msg }),
      react: (emoji) => sock.sendMessage(jid, { react: { text: emoji, key: msg.key } }),
      sendImage: (image, caption = '') =>
        sock.sendMessage(jid, {
          image: Buffer.isBuffer(image) ? image : { url: image },
          caption,
        }, { quoted: msg }),
      sendAudio: (audio, ptt = false) =>
        sock.sendMessage(jid, {
          audio: Buffer.isBuffer(audio) ? audio : { url: audio },
          mimetype: 'audio/mpeg',
          ptt,
        }, { quoted: msg }),
    };

    // === EKSEKUSI COMMAND ===
    await cmd.execute(sock, msg, helpers);

    // Log sukses
    logActivity(senderNumber, command, groupId, 'success');
  } catch (error) {
    botLogger.error(`Error in handleMessage: ${error.message}`);
    botLogger.error(error.stack);

    // Kirim pesan error ke user
    try {
      await sock.sendMessage(
        msg.key.remoteJid,
        { text: config.messages.error },
        { quoted: msg }
      );
    } catch {
      // Abaikan jika gagal kirim error message
    }
  }
}

module.exports = { loadCommands, handleMessage, commands };
