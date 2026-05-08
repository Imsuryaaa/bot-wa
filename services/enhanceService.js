/**
 * =============================================
 *   SERVICE: Image Enhance
 * =============================================
 * Enhance/upscale gambar menggunakan Replicate.com API.
 *
 * Model yang digunakan: nightmareai/real-esrgan (free!)
 * Daftar di: https://replicate.com
 * Setiap akun baru dapat $5 free credit (~ribuan gambar)
 *
 * ALTERNATIF:
 * - https://www.iloveimg.com/api (free 25 operasi/bulan)
 * - https://deepai.org/api (free tier tersedia)
 */

const axios = require('axios');
const config = require('../config');

/**
 * Upload gambar ke ImgBB untuk mendapat URL publik
 * (Diperlukan karena Replicate butuh URL, bukan Buffer)
 * @param {Buffer} imageBuffer - Buffer gambar
 * @returns {Promise<string>} - URL publik gambar
 */
async function uploadToImgBB(imageBuffer) {
  if (!config.api.imgbb.key || config.api.imgbb.key === 'your_imgbb_key_here') {
    throw new Error(
      'ImgBB API key belum dikonfigurasi. Daftar gratis di https://imgbb.com/login'
    );
  }

  const base64 = imageBuffer.toString('base64');
  const FormData = require('form-data');
  const form = new FormData();
  form.append('image', base64);
  form.append('expiration', '300'); // hapus otomatis dalam 5 menit

  const response = await axios.post(config.api.imgbb.url, form, {
    params: { key: config.api.imgbb.key },
    headers: form.getHeaders(),
    timeout: 30000,
  });

  if (!response.data?.data?.url) {
    throw new Error('Gagal upload gambar ke ImgBB.');
  }

  return response.data.data.url;
}

/**
 * Enhance gambar menggunakan Replicate Real-ESRGAN
 * @param {Buffer} imageBuffer - Buffer gambar original
 * @param {number} scale - Skala upscale (2 atau 4)
 * @returns {Promise<Buffer>} - Buffer gambar yang sudah di-enhance
 */
async function enhanceImage(imageBuffer, scale = 4) {
  if (!config.api.replicate.key || config.api.replicate.key === 'r8_your_replicate_key_here') {
    throw new Error(
      'Replicate API key belum dikonfigurasi.\n\n' +
      'Cara mendapatkan:\n' +
      '1. Daftar di https://replicate.com\n' +
      '2. Buka Settings → API tokens\n' +
      '3. Copy token ke file .env'
    );
  }

  // Upload gambar ke ImgBB untuk mendapat URL publik
  const imageUrl = await uploadToImgBB(imageBuffer);

  // Jalankan prediksi di Replicate
  const prediction = await axios.post(
    `${config.api.replicate.baseUrl}/predictions`,
    {
      version: 'f121d640bd286e1fdc67f9799164c1d5be36ff74576ee11c803ae5b665dd46aa',
      input: {
        image: imageUrl,
        scale: scale,
        face_enhance: false,
      },
    },
    {
      headers: {
        Authorization: `Token ${config.api.replicate.key}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    }
  );

  const predictionId = prediction.data.id;
  if (!predictionId) throw new Error('Gagal memulai proses enhance.');

  // Polling sampai selesai
  const outputUrl = await pollPrediction(predictionId);

  // Download hasil
  const resultResponse = await axios.get(outputUrl, {
    responseType: 'arraybuffer',
    timeout: 60000,
  });

  return Buffer.from(resultResponse.data);
}

/**
 * Polling status prediksi Replicate sampai selesai
 * @param {string} predictionId
 * @returns {Promise<string>} - URL output
 */
async function pollPrediction(predictionId, maxWait = 120000) {
  const startTime = Date.now();

  while (Date.now() - startTime < maxWait) {
    await new Promise(r => setTimeout(r, 3000));

    const response = await axios.get(
      `${config.api.replicate.baseUrl}/predictions/${predictionId}`,
      {
        headers: { Authorization: `Token ${config.api.replicate.key}` },
        timeout: 10000,
      }
    );

    const { status, output, error } = response.data;

    if (status === 'succeeded' && output) {
      // Output bisa array atau string
      const url = Array.isArray(output) ? output[0] : output;
      return url;
    }

    if (status === 'failed') {
      throw new Error(error || 'Proses enhance gagal di server.');
    }

    // Status: starting | processing → terus polling
  }

  throw new Error('Timeout: Enhance terlalu lama. Coba gambar yang lebih kecil.');
}

module.exports = { enhanceImage, uploadToImgBB };
