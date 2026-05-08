/**
 * =============================================
 *   COMMAND: !addadmin & !deladmin
 * =============================================
 * Manajemen admin bot (hanya bisa dijalankan owner/admin).
 */

const { addAdmin, removeAdmin, isAdmin, getAllAdmins } = require('../../database/db');
const { formatNumber } = require('../../utils/messageHelper');

module.exports = [
  // === !addadmin ===
  {
    name: 'addadmin',
    description: 'Tambah admin bot baru (khusus admin)',
    usage: '!addadmin <nomor>',
    category: 'admin',
    groupOnly: true,
    adminOnly: true,

    async execute(sock, msg, { args, senderNumber, reply }) {
      if (!args[0]) {
        return reply(
          '❌ *Format salah!*\n\nGunakan: `!addadmin <nomor>`\nContoh: `!addadmin 628123456789`'
        );
      }

      const targetNumber = formatNumber(args[0]);

      if (isAdmin(targetNumber)) {
        return reply(`⚠️ Nomor *${targetNumber}* sudah menjadi admin bot.`);
      }

      const success = addAdmin(targetNumber, senderNumber);

      if (success) {
        await reply(
          `✅ *Berhasil!*\n\nNomor *${targetNumber}* telah ditambahkan sebagai admin bot.`
        );
      } else {
        await reply('❌ Gagal menambahkan admin. Coba lagi.');
      }
    },
  },

  // === !deladmin ===
  {
    name: 'deladmin',
    description: 'Hapus admin bot (khusus admin)',
    usage: '!deladmin <nomor>',
    category: 'admin',
    groupOnly: true,
    adminOnly: true,

    async execute(sock, msg, { args, senderNumber, reply }) {
      if (!args[0]) {
        return reply(
          '❌ *Format salah!*\n\nGunakan: `!deladmin <nomor>`\nContoh: `!deladmin 628123456789`'
        );
      }

      const targetNumber = formatNumber(args[0]);

      // Cek apakah itu owner
      const config = require('../../config');
      if (config.ownerNumber.includes(targetNumber)) {
        return reply('❌ Tidak dapat menghapus owner dari daftar admin.');
      }

      if (!isAdmin(targetNumber)) {
        return reply(`⚠️ Nomor *${targetNumber}* bukan admin bot.`);
      }

      const success = removeAdmin(targetNumber);

      if (success) {
        await reply(
          `✅ *Berhasil!*\n\nNomor *${targetNumber}* telah dihapus dari daftar admin bot.`
        );
      } else {
        await reply('❌ Gagal menghapus admin. Coba lagi.');
      }
    },
  },

  // === !listadmin ===
  {
    name: 'listadmin',
    description: 'Lihat daftar admin bot',
    usage: '!listadmin',
    category: 'admin',
    groupOnly: false,
    adminOnly: true,

    async execute(sock, msg, { reply }) {
      const admins = getAllAdmins();

      if (admins.length === 0) {
        return reply('📋 Tidak ada admin bot saat ini.');
      }

      const config = require('../../config');
      let text = `👑 *Daftar Admin Bot* (${admins.length})\n\n`;

      admins.forEach((num, i) => {
        const isOwner = config.ownerNumber.includes(num);
        text += `${i + 1}. ${num} ${isOwner ? '(Owner)' : ''}\n`;
      });

      await reply(text);
    },
  },
];
