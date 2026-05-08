/**
 * =============================================
 *   INDEX.JS - ENTRY POINT UTAMA BOT
 * =============================================
 * File utama yang menginisialisasi koneksi WhatsApp
 * dan menjalankan semua fitur bot.
 *
 * Mode pairing (pilih salah satu di .env):
 *   USE_PAIRING_CODE=false  → QR Code di terminal (default, untuk lokal)
 *   USE_PAIRING_CODE=true   → Pairing code 8 digit (untuk Render/server)
 *
 * Cara menjalankan:
 * node index.js
 */

require('dotenv').config();

const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  fetchLatestBaileysVersion,
} = require('@whiskeysockets/baileys');

const pino = require('pino');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');

const config = require('./config');
const { initDatabase } = require('./database/db');
const { loadCommands, handleMessage } = require('./utils/commandHandler');
const { cleanTempFolder } = require('./utils/fileHelper');
const { botLogger } = require('./utils/logger');

// Pastikan folder yang dibutuhkan ada
const requiredDirs = [config.paths.auth, config.paths.temp, './database'];
for (const dir of requiredDirs) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Counter untuk reconnect
let reconnectCount = 0;
const MAX_RECONNECT = 10;

/**
 * Fungsi utama untuk memulai bot WhatsApp
 */
async function startBot() {
  // Inisialisasi database
  initDatabase();

  // Load semua command dari folder /commands
  loadCommands();

  // Dapatkan versi Baileys terbaru
  const { version, isLatest } = await fetchLatestBaileysVersion();
  botLogger.info(`Baileys version: ${version.join('.')}, isLatest: ${isLatest}`);

  // Load atau buat auth state
  const { state, saveCreds } = await useMultiFileAuthState(config.paths.auth);

  // Tentukan mode pairing:
  // USE_PAIRING_CODE=true  → pairing code 8 digit (cocok untuk Render/server)
  // USE_PAIRING_CODE=false → QR code di terminal (default, cocok untuk lokal)
  const usePairingCode = process.env.USE_PAIRING_CODE === 'true';

  // Buat koneksi WhatsApp
  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }), // Matikan log internal Baileys
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })),
    },
    // printQRInTerminal dimatikan karena kita handle sendiri di event
    printQRInTerminal: false,
    generateHighQualityLinkPreview: false,
    defaultQueryTimeoutMs: 60000,
    keepAliveIntervalMs: 15000, // Keep alive setiap 15 detik
    connectTimeoutMs: 60000,
  });

  // =============================================
  //   EVENT: UPDATE KONEKSI
  // =============================================
  // Flag agar pairing code hanya diminta sekali
  let pairingRequested = false;

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    // =========================================================
    //   MODE QR CODE (default — USE_PAIRING_CODE=false)
    // =========================================================
    if (qr && !usePairingCode) {
      botLogger.info('━'.repeat(50));
      botLogger.info('📱 Scan QR code berikut dengan WhatsApp kamu:');
      botLogger.info('   WhatsApp → ⋮ → Perangkat Tertaut → Tautkan Perangkat');
      botLogger.info('━'.repeat(50));

      // Tampilkan QR di terminal (ukuran kecil agar muat)
      qrcode.generate(qr, { small: true });

      botLogger.info('━'.repeat(50));
      botLogger.info('⏳ QR akan kedaluwarsa dalam ~60 detik. Scan sekarang!');
    }

    // =========================================================
    //   MODE PAIRING CODE (USE_PAIRING_CODE=true di .env)
    // =========================================================
    if (usePairingCode && !sock.authState.creds.registered && !pairingRequested) {
      pairingRequested = true; // Jangan request dua kali
      const phoneNumber = config.botNumber;

      if (phoneNumber && phoneNumber !== '628xxxxxxxxxx') {
        try {
          // Tunggu sebentar agar socket siap
          await new Promise(r => setTimeout(r, 2000));

          const code = await sock.requestPairingCode(phoneNumber.replace(/[^0-9]/g, ''));
          botLogger.info('━'.repeat(50));
          botLogger.info('🔑 PAIRING CODE: ' + code);
          botLogger.info('━'.repeat(50));
          botLogger.info('📱 Buka WhatsApp → ⋮ → Perangkat Tertaut → Tautkan dengan Nomor Telepon');
          botLogger.info('📱 Masukkan kode 8 digit di atas');
        } catch (err) {
          pairingRequested = false; // Reset agar bisa coba lagi
          botLogger.error('Gagal mendapatkan pairing code: ' + err.message);
        }
      } else {
        botLogger.warn('⚠️ BOT_NUMBER belum diset di .env!');
        botLogger.warn('⚠️ Isi BOT_NUMBER dengan nomor WhatsApp bot (format: 628xxx)');
        botLogger.warn('⚠️ Contoh: BOT_NUMBER=6281234567890');
      }
    }

    // === CONNECTED ===
    if (connection === 'open') {
      reconnectCount = 0;
      botLogger.success('✅ Bot berhasil terhubung ke WhatsApp!');
      botLogger.info(`📱 Nomor bot: ${sock.user?.id}`);
      botLogger.info(`📦 Command tersedia: ${config.prefix}menu`);
    }

    // === DISCONNECTED ===
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      botLogger.warn(`⚠️ Koneksi terputus (code: ${statusCode})`);

      if (shouldReconnect && reconnectCount < MAX_RECONNECT) {
        reconnectCount++;
        const delay = Math.min(reconnectCount * 5000, 30000); // Maksimum 30 detik
        botLogger.info(`🔄 Reconnect ke-${reconnectCount} dalam ${delay / 1000} detik...`);

        setTimeout(startBot, delay);
      } else if (statusCode === DisconnectReason.loggedOut) {
        botLogger.error('❌ Bot ter-logout! Hapus folder /auth dan jalankan ulang untuk pairing ulang.');
        process.exit(1);
      } else {
        botLogger.error('❌ Terlalu banyak reconnect. Restart manual diperlukan.');
        process.exit(1);
      }
    }
  });

  // =============================================
  //   EVENT: SIMPAN CREDENTIALS
  // =============================================
  sock.ev.on('creds.update', saveCreds);

  // =============================================
  //   EVENT: PESAN MASUK
  // =============================================
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    // Hanya proses pesan baru (type: notify)
    if (type !== 'notify') return;

    for (const msg of messages) {
      // Skip pesan dari diri sendiri
      if (msg.key.fromMe) continue;

      // Skip pesan status WhatsApp (broadcast)
      if (msg.key.remoteJid === 'status@broadcast') continue;

      // Proses pesan
      await handleMessage(sock, msg);
    }
  });

  // =============================================
  //   EVENT: AUTO REJECT CALL
  // =============================================
  sock.ev.on('call', async (calls) => {
    for (const call of calls) {
      // Tolak panggilan yang masuk (status: 'offer')
      if (call.status === 'offer') {
        botLogger.info(`📞 Menolak panggilan dari: ${call.from}`);

        try {
          // Reject call
          await sock.rejectCall(call.id, call.from);

          // Opsional: Kirim pesan penjelasan
          await sock.sendMessage(call.from, {
            text: config.messages.callReject,
          });
        } catch (err) {
          botLogger.error(`Gagal reject call: ${err.message}`);
        }
      }
    }
  });

  // =============================================
  //   EVENT: GROUP UPDATES (Update anggota grup)
  // =============================================
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    // Bisa digunakan untuk welcome message
    // Aktifkan jika diperlukan
    /*
    if (action === 'add') {
      for (const participant of participants) {
        await sock.sendMessage(id, {
          text: `👋 Selamat datang @${participant.split('@')[0]} di grup ini!`,
          mentions: [participant],
        });
      }
    }
    */
  });

  return sock;
}

// =============================================
//   JALANKAN BOT
// =============================================
botLogger.info('🚀 Memulai WhatsApp Bot...');
botLogger.info(`📌 Prefix: ${config.prefix}`);
botLogger.info(`📌 Group Only: ${config.groupOnly}`);
botLogger.info(`📌 Daily Limit: ${config.dailyLimit}x`);

startBot().catch(err => {
  botLogger.error('Fatal error saat start bot: ' + err.message);
  botLogger.error(err.stack);
  process.exit(1);
});

// =============================================
//   CLEANUP: Hapus file temp setiap 30 menit
// =============================================
setInterval(() => {
  cleanTempFolder(30);
}, 30 * 60 * 1000);

// =============================================
//   HANDLE UNHANDLED ERRORS
// =============================================
process.on('uncaughtException', (err) => {
  botLogger.error(`Uncaught Exception: ${err.message}`);
  botLogger.error(err.stack);
  // Jangan exit, biarkan bot tetap jalan
});

process.on('unhandledRejection', (reason) => {
  botLogger.error(`Unhandled Rejection: ${reason}`);
  // Jangan exit
});
