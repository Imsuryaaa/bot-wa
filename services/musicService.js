/**
 * =============================================
 *   SERVICE: Music Downloader
 * =============================================
 * Download musik dari YouTube menggunakan API eksternal.
 *
 * API yang digunakan: RapidAPI - youtube-mp36
 * Daftar gratis di: https://rapidapi.com/ytjar/api/youtube-mp36
 * Free tier: 500 request/bulan
 *
 * ALTERNATIF GRATIS:
 * - https://api.fabdl.com/ (tanpa API key)
 * - https://loader.to/ (tanpa API key, rate limited)
 */

const axios = require('axios');
const config = require('../config');

/**
 * Download audio dari link YouTube
 * @param {string} youtubeUrl - URL YouTube (youtube.com atau youtu.be)
 * @returns {Promise<{ title, duration, fileUrl, fileSize }>}
 */
async function downloadYouTubeAudio(youtubeUrl) {
  // Validasi URL YouTube
  const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]+/;
  if (!youtubeRegex.test(youtubeUrl)) {
    throw new Error('URL YouTube tidak valid. Contoh: https://youtu.be/xxxxx');
  }

  // Coba beberapa API sebagai fallback
  // API 1: RapidAPI youtube-mp36 (perlu API key)
  if (config.api.music.key && config.api.music.key !== 'your_rapidapi_key_here') {
    return await downloadViaRapidAPI(youtubeUrl);
  }

  // API 2: Alternatif gratis tanpa API key
  return await downloadViaFreeAPI(youtubeUrl);
}

/**
 * Download via RapidAPI (youtube-mp36)
 */
async function downloadViaRapidAPI(youtubeUrl) {
  const videoId = extractVideoId(youtubeUrl);
  if (!videoId) throw new Error('Tidak dapat mengekstrak video ID dari URL.');

  const response = await axios.get(config.api.music.url, {
    params: { id: videoId },
    headers: {
      'X-RapidAPI-Key': config.api.music.key,
      'X-RapidAPI-Host': config.api.music.host,
    },
    timeout: 30000,
  });

  const data = response.data;

  if (data.status === 'fail') {
    throw new Error(data.msg || 'Gagal memproses video.');
  }

  // Tunggu proses konversi selesai
  if (data.status === 'processing' || !data.link) {
    // Coba polling sampai selesai
    return await pollUntilReady(videoId);
  }

  return {
    title: data.title || 'Unknown Title',
    duration: data.duration || 0,
    fileUrl: data.link,
    fileSize: null,
  };
}

/**
 * Polling API sampai konversi selesai
 */
async function pollUntilReady(videoId, maxRetries = 10) {
  for (let i = 0; i < maxRetries; i++) {
    await new Promise(r => setTimeout(r, 3000)); // tunggu 3 detik

    const response = await axios.get(config.api.music.url, {
      params: { id: videoId },
      headers: {
        'X-RapidAPI-Key': config.api.music.key,
        'X-RapidAPI-Host': config.api.music.host,
      },
      timeout: 15000,
    });

    const data = response.data;
    if (data.link) {
      return {
        title: data.title || 'Unknown Title',
        duration: data.duration || 0,
        fileUrl: data.link,
        fileSize: null,
      };
    }
  }
  throw new Error('Timeout: Konversi terlalu lama. Coba link lain.');
}

/**
 * Download via API gratis (fallback)
 * API: https://api.fabdl.com/
 * Tanpa API key, free, tapi mungkin lambat
 */
async function downloadViaFreeAPI(youtubeUrl) {
  try {
    // Step 1: Dapatkan info video
    const infoRes = await axios.get('https://api.fabdl.com/youtube/get', {
      params: { url: youtubeUrl },
      timeout: 20000,
    });

    const info = infoRes.data;
    if (!info.id) throw new Error('Video tidak ditemukan.');

    // Step 2: Request konversi MP3
    const convertRes = await axios.get('https://api.fabdl.com/youtube/mp3', {
      params: {
        id: info.id,
        gid: info.gid || '',
      },
      timeout: 30000,
    });

    const convert = convertRes.data;

    if (!convert.download_url) {
      throw new Error('Gagal mendapatkan link download. Coba lagi atau gunakan API Key.');
    }

    return {
      title: info.title || 'Unknown Title',
      duration: parseInt(info.duration) || 0,
      fileUrl: 'https://api.fabdl.com' + convert.download_url,
      fileSize: null,
    };
  } catch (err) {
    if (err.message.includes('fabdl')) {
      throw new Error('API gratis tidak tersedia. Daftarkan RapidAPI key di .env untuk akses stabil.');
    }
    throw err;
  }
}

/**
 * Ekstrak video ID dari URL YouTube
 * @param {string} url
 * @returns {string|null}
 */
function extractVideoId(url) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/**
 * Download file dari URL dan kembalikan sebagai Buffer
 * @param {string} url - URL file yang akan didownload
 * @returns {Promise<Buffer>}
 */
async function downloadBuffer(url) {
  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 30 * 1024 * 1024, // max 30MB
  });
  return Buffer.from(response.data);
}

module.exports = { downloadYouTubeAudio, downloadBuffer };
