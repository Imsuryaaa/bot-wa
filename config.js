require('dotenv').config();

/**
 * =============================================
 *   KONFIGURASI UTAMA BOT
 * =============================================
 * Semua konfigurasi bot dipusatkan di sini.
 * Ubah nilai sesuai kebutuhan Anda.
 */

const config = {
  // === INFO BOT ===
  botName: 'WA Bot',
  botVersion: '1.0.0',
  botNumber: process.env.BOT_NUMBER || '',

  // === OWNER / SUPER ADMIN ===
  // Nomor owner tidak bisa dihapus dari admin
  ownerNumber: (process.env.OWNER_NUMBER || '').split(',').map(n => n.trim()).filter(Boolean),

  // === PREFIX COMMAND ===
  prefix: process.env.PREFIX || '!',

  // === MODE ===
  // true = bot hanya aktif di grup
  groupOnly: process.env.GROUP_ONLY !== 'false',

  // === BATAS PENGGUNAAN HARIAN (USER BIASA) ===
  dailyLimit: parseInt(process.env.DAILY_LIMIT || '3'),

  // === FITUR YANG TERKENA LIMIT ===
  limitedFeatures: ['music', 'enhance', 'topdf', 'todocx', 'toimg'],

  // === BATAS UKURAN FILE (dalam bytes) ===
  maxFileSize: 50 * 1024 * 1024, // 50 MB
  maxAudioSize: 30 * 1024 * 1024, // 30 MB

  // === API KEYS ===
  api: {
    // Music Downloader (RapidAPI - youtube-mp36)
    music: {
      url: process.env.MUSIC_API_URL || 'https://youtube-mp36.p.rapidapi.com/dl',
      key: process.env.MUSIC_API_KEY || '',
      host: process.env.MUSIC_API_HOST || 'youtube-mp36.p.rapidapi.com',
    },

    // Image Enhance (Replicate.com)
    replicate: {
      key: process.env.REPLICATE_API_KEY || '',
      baseUrl: 'https://api.replicate.com/v1',
    },

    // File Convert (CloudConvert.com)
    cloudConvert: {
      key: process.env.CLOUDCONVERT_API_KEY || '',
      baseUrl: 'https://api.cloudconvert.com/v2',
    },

    // Image Upload (ImgBB - untuk menyimpan gambar sementara)
    imgbb: {
      key: process.env.IMGBB_API_KEY || '',
      url: 'https://api.imgbb.com/1/upload',
    },
  },

  // === PATH ===
  paths: {
    auth: './auth',
    temp: './temp',
    database: './database/bot.db',
  },

  // === PESAN DEFAULT ===
  messages: {
    groupOnly: '❌ Bot ini hanya dapat digunakan di grup WhatsApp.',
    callReject: '🤖 Maaf, bot tidak dapat menerima panggilan telepon.',
    limitReached: '⏳ Kamu telah mencapai batas penggunaan harian ({limit}x). Reset besok pukul 00.00.',
    unknownCommand: '❓ Command tidak dikenal. Ketik *{prefix}menu* untuk melihat daftar command.',
    error: '❌ Terjadi kesalahan. Coba lagi nanti.',
    processing: '⏳ Sedang diproses, mohon tunggu...',
  },

  // === RATE LIMIT ===
  // Cooldown per user dalam milidetik (5 detik)
  cooldown: 5000,
};

module.exports = config;
