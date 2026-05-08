# 🤖 WhatsApp Group Bot - Berbasis Baileys

Bot WhatsApp modern berbasis Node.js menggunakan library Baileys (WhatsApp Web API). Modular, scalable, dan siap deploy ke Render.com secara gratis.

## ✨ Fitur

| Fitur | Command | Limit |
|-------|---------|-------|
| 📋 Menu bot | `!menu` | Bebas |
| ❓ Bantuan | `!help` | Bebas |
| 🏓 Ping bot | `!ping` | Bebas |
| 📊 Cek limit | `!limit` | Bebas |
| 🎵 Download musik YouTube | `!music <url>` | 3x/hari |
| 🖼️ Buat sticker | `!sticker` | Bebas |
| ✨ Enhance gambar AI | `!enhance` | 3x/hari |
| 📄 Konvert ke PDF | `!topdf` | 3x/hari |
| 📝 Konvert ke DOCX | `!todocx` | 3x/hari |
| 🖼️ Konvert PDF ke gambar | `!toimg` | 3x/hari |
| 👑 Tambah admin | `!addadmin` | Admin only |
| ❌ Hapus admin | `!deladmin` | Admin only |

---

## 🚀 Setup Lokal (Laptop/PC)

### 1. Install Node.js

Download dari: https://nodejs.org (pilih versi LTS terbaru, minimal v18)

Verifikasi:
```bash
node --version   # harus v18+
npm --version
```

### 2. Clone / Download Project

Jika dari GitHub:
```bash
git clone https://github.com/username/bot-wa.git
cd bot-wa
```

Atau langsung masuk folder project:
```bash
cd e:\Project\Gabut\bot-wa
```

### 3. Install Dependencies

```bash
npm install
```

> ⏳ Proses ini bisa memakan waktu 1-3 menit karena Baileys cukup berat.

### 4. Konfigurasi .env

```bash
# Copy template
cp .env.example .env
```

Edit file `.env`:
```env
BOT_NUMBER=628xxxxxxxxxx      # Nomor WA bot (format 62xxx)
OWNER_NUMBER=628xxxxxxxxxx    # Nomor kamu sebagai owner/admin
PREFIX=!                      # Prefix command

# Isi API key sesuai panduan di bawah
MUSIC_API_KEY=xxx
REPLICATE_API_KEY=xxx
CLOUDCONVERT_API_KEY=xxx
IMGBB_API_KEY=xxx
```

### 5. Jalankan Bot

```bash
node index.js
```

### 6. Pairing Code (Hubungkan ke WhatsApp)

Saat pertama kali jalan, bot akan menampilkan:
```
🔑 PAIRING CODE: XXXX-XXXX
```

**Cara memasukkan pairing code:**
1. Buka WhatsApp di HP
2. Ketuk menu ⋮ (tiga titik) → **Perangkat Tertaut**
3. Ketuk **Tautkan Perangkat**
4. Pilih **Tautkan dengan Nomor Telepon**
5. Masukkan nomor bot (`628xxx...`)
6. Masukkan kode 8 digit yang muncul di terminal

> ✅ Bot berhasil terhubung ketika muncul pesan: `Bot berhasil terhubung ke WhatsApp!`

---

## 📦 Struktur Project

```
bot-wa/
├── index.js                 # Entry point utama
├── config.js                # Konfigurasi global bot
├── package.json             # Dependencies npm
├── .env                     # Variabel environment (JANGAN di-commit!)
├── .env.example             # Template .env
├── .gitignore
├── render.yaml              # Konfigurasi Render deployment
│
├── commands/                # Semua command bot (1 command = 1 file)
│   ├── info/
│   │   ├── menu.js          # !menu
│   │   ├── ping.js          # !ping
│   │   ├── help.js          # !help
│   │   └── limit.js         # !limit
│   ├── media/
│   │   ├── music.js         # !music
│   │   └── sticker.js       # !sticker
│   ├── ai/
│   │   └── enhance.js       # !enhance
│   ├── convert/
│   │   └── convert.js       # !topdf, !todocx, !toimg
│   └── admin/
│       └── adminManager.js  # !addadmin, !deladmin, !listadmin
│
├── services/                # Layer API eksternal
│   ├── musicService.js      # YouTube download via API
│   ├── enhanceService.js    # Image enhance via Replicate
│   └── convertService.js    # File convert via CloudConvert
│
├── utils/                   # Helper & utility functions
│   ├── commandHandler.js    # Auto-loader & router command
│   ├── messageHelper.js     # Fungsi bantu kirim pesan
│   ├── rateLimiter.js       # Cooldown anti-spam
│   ├── fileHelper.js        # Manajemen file temp
│   └── logger.js            # Logging system
│
├── database/
│   ├── db.js                # SQLite database operations
│   └── bot.db               # File database (auto-created)
│
├── auth/                    # Credentials WhatsApp (auto-created)
└── temp/                    # File sementara (auto-created)
```

---

## 🔑 API Keys yang Dibutuhkan

### 1. 🎵 Music Download - RapidAPI (youtube-mp36)
**Gratis 500x/bulan tanpa kartu kredit**

1. Daftar di: https://rapidapi.com
2. Cari: "youtube-mp36"
3. Subscribe ke plan FREE
4. Copy API Key

```env
MUSIC_API_URL=https://youtube-mp36.p.rapidapi.com/dl
MUSIC_API_KEY=XXXXXXXXXXXXXXXXXXXXXXXXXXXXX
MUSIC_API_HOST=youtube-mp36.p.rapidapi.com
```

> 💡 **ALTERNATIF GRATIS (tanpa API key):** Bot sudah menyertakan fallback ke `api.fabdl.com` yang tidak perlu API key. Namun lebih lambat dan terbatas.

---

### 2. ✨ Image Enhance - Replicate.com
**$5 free credit saat daftar (~ribuan prediksi)**

1. Daftar di: https://replicate.com
2. Buka: Account Settings → API Tokens
3. Buat token baru
4. Copy token (format: `r8_xxxx...`)

```env
REPLICATE_API_KEY=r8_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

### 3. 📄 File Converter - CloudConvert
**25 konversi gratis per hari, tanpa kartu kredit**

1. Daftar di: https://cloudconvert.com/register
2. Buka: Dashboard → API Keys
3. Buat API key baru (pilih scope yang diperlukan)

```env
CLOUDCONVERT_API_KEY=eyJ0eXAiOiJKV1Qi...
```

---

### 4. 🖼️ Image Upload - ImgBB (untuk Enhance)
**Gratis unlimited, tanpa kartu kredit**

1. Daftar di: https://imgbb.com/login
2. Buka: https://api.imgbb.com/
3. Klik "Get API Key"

```env
IMGBB_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## 🌐 Deploy ke Render.com (Hosting Gratis)

### Langkah 1: Upload ke GitHub

```bash
# Di folder project
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/username/bot-wa.git
git push -u origin main
```

> ⚠️ Pastikan file `.env` ada di `.gitignore` agar tidak terupload ke GitHub!

### Langkah 2: Deploy ke Render

1. Buka: https://render.com dan login/daftar
2. Klik **New +** → **Web Service**
3. Pilih **Connect a repository**
4. Pilih repo GitHub `bot-wa` kamu
5. Isi konfigurasi:
   - **Name:** `bot-wa` (bebas)
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `node index.js`
   - **Plan:** `Free`

### Langkah 3: Set Environment Variables di Render

Di halaman service → **Environment** → tambahkan:

| Key | Value |
|-----|-------|
| `BOT_NUMBER` | `628xxxxxxxxxx` |
| `OWNER_NUMBER` | `628xxxxxxxxxx` |
| `PREFIX` | `!` |
| `MUSIC_API_KEY` | `(dari RapidAPI)` |
| `MUSIC_API_HOST` | `youtube-mp36.p.rapidapi.com` |
| `MUSIC_API_URL` | `https://youtube-mp36.p.rapidapi.com/dl` |
| `REPLICATE_API_KEY` | `r8_xxx...` |
| `CLOUDCONVERT_API_KEY` | `eyJ...` |
| `IMGBB_API_KEY` | `xxx` |
| `DAILY_LIMIT` | `3` |
| `GROUP_ONLY` | `true` |
| `TZ` | `Asia/Jakarta` |

### Langkah 4: Pairing Code dari Render Logs

1. Setelah deploy, buka tab **Logs** di Render
2. Tunggu sampai muncul pesan:
   ```
   🔑 PAIRING CODE: XXXX-XXXX
   ```
3. Masukkan kode ke WhatsApp (lihat cara di atas)

### Langkah 5: Jaga Bot Tetap Online (Anti-Sleep)

Render free tier akan sleep setelah 15 menit tidak ada request HTTP.

**Solusi: UptimeRobot (ping otomatis setiap 5 menit)**

1. Daftar gratis di: https://uptimerobot.com
2. Tambahkan monitor baru: **HTTP(s)**
3. URL: `https://your-bot-name.onrender.com`
4. Interval: **5 minutes**

> ⚠️ **Catatan:** Render free tier tidak mendukung persistent disk. Artinya session WhatsApp (folder `/auth`) akan **hilang setiap restart**. Kamu perlu pairing ulang setiap restart.
>
> **Solusi untuk ini:** Upgrade ke Render paid ($7/bulan), atau gunakan Railway/Fly.io yang punya persistent storage.

---

## 🧪 Testing di Grup WhatsApp

### Testing Lokal

1. Jalankan bot dengan `node index.js`
2. Pastikan bot sudah online (muncul ✅)
3. Buat grup WhatsApp (minimal 2 orang + bot)
4. Tambahkan nomor bot ke grup
5. Kirim `!ping` → harusnya bot membalas

### Urutan Testing

```
!ping          → Tes koneksi bot
!menu          → Lihat semua command
!limit         → Cek status limit
!help          → Panduan lengkap

# Test musik (butuh RapidAPI key):
!music https://youtu.be/dQw4w9WgXcQ

# Test sticker (kirim gambar dengan caption):
!sticker

# Test enhance (kirim gambar dengan caption):
!enhance

# Test convert (kirim file PDF dengan caption):
!topdf
!todocx
!toimg
```

---

## 🛠️ Troubleshoot Error Umum

### ❌ Error: `Cannot find module '@whiskeysockets/baileys'`
**Solusi:** Jalankan `npm install` terlebih dahulu.

### ❌ Bot tidak bisa pairing (kode tidak muncul)
**Solusi:**
- Pastikan `BOT_NUMBER` di `.env` sudah diisi dengan format `628xxx`
- Pastikan format nomor benar (tidak ada spasi atau karakter aneh)
- Hapus folder `/auth` dan restart bot

### ❌ Bot ter-logout / `loggedOut`
**Solusi:**
1. Hapus folder `/auth`: `rd /s /q auth` (Windows) atau `rm -rf auth` (Linux)
2. Restart bot dan pairing ulang

### ❌ Music download gagal
**Solusi:**
- Cek apakah API key RapidAPI sudah diisi di `.env`
- Cek quota API di dashboard RapidAPI
- Coba link YouTube lain
- Pastikan link valid dan video bisa diakses publik

### ❌ Enhance gambar gagal
**Solusi:**
- Cek Replicate API key
- Cek ImgBB API key (dibutuhkan untuk upload gambar)
- Coba gambar yang lebih kecil (< 5MB)
- Cek status Replicate di: https://status.replicate.com

### ❌ Convert file gagal
**Solusi:**
- Cek CloudConvert API key
- Cek sisa konversi gratis di dashboard CloudConvert
- Pastikan format file didukung
- Coba file yang lebih kecil

### ❌ Bot di Render langsung sleep
**Solusi:**
- Daftar UptimeRobot dan ping URL Render setiap 5 menit
- Atau upgrade ke Render paid plan

### ❌ Session hilang setiap restart (di Render)
**Penyebab:** Render free tier tidak ada persistent storage.
**Solusi:**
- Gunakan database eksternal untuk simpan session (seperti MongoDB Atlas)
- Atau upgrade ke Render paid tier

---

## 📝 Menambah Command Baru

1. Buat file baru di folder `/commands/kategori/namacommand.js`
2. Ikuti format berikut:

```javascript
module.exports = {
  name: 'namacommand',       // Nama command (tanpa prefix)
  description: 'Deskripsi',  // Keterangan singkat
  usage: '!namacommand',     // Cara pakai
  category: 'info',          // Kategori
  groupOnly: true,           // Hanya di grup?
  adminOnly: false,          // Hanya admin?
  limited: false,            // Terkena limit harian?

  async execute(sock, msg, { args, fullArgs, senderNumber, groupId, reply, react }) {
    await reply('Halo dari command baru! 👋');
  },
};
```

3. Command akan otomatis terdeteksi saat bot restart (tidak perlu register manual).

---

## 💡 Tips Pengembangan

- **Tambah fitur baru:** Cukup buat file baru di `/commands` — tidak perlu ubah file lain
- **Debug:** Jalankan `LOG_LEVEL=debug node index.js` untuk log lebih detail
- **Database:** File `bot.db` bisa dibuka dengan tool seperti [DB Browser for SQLite](https://sqlitebrowser.org/)
- **PM2:** Untuk running lokal 24 jam: `npm install -g pm2 && pm2 start index.js --name bot-wa`

---

## 📜 License

MIT License - Bebas digunakan dan dimodifikasi.
