/**
 * =============================================
 *   SERVICE: File Converter
 * =============================================
 * Konversi file menggunakan CloudConvert API.
 *
 * API yang digunakan: CloudConvert.com
 * Daftar gratis di: https://cloudconvert.com/register
 * Free tier: 25 konversi gratis per hari (tanpa kartu kredit)
 *
 * ALTERNATIF GRATIS:
 * - https://www.iloveimg.com/api (25 op/bulan gratis)
 * - https://www.ilovepdf.com/api (pdf operations)
 * - https://convertio.co/api/ (ada free tier)
 */

const axios = require('axios');
const FormData = require('form-data');
const config = require('../config');

/**
 * Konversi file menggunakan CloudConvert
 * @param {Buffer} fileBuffer - Buffer file sumber
 * @param {string} fromFormat - Format sumber ('jpg', 'png', 'pdf', 'docx', dll)
 * @param {string} toFormat - Format tujuan ('pdf', 'docx', 'jpg', dll)
 * @param {string} filename - Nama file (opsional)
 * @returns {Promise<Buffer>} - Buffer file hasil konversi
 */
async function convertFile(fileBuffer, fromFormat, toFormat, filename = 'file') {
  if (!config.api.cloudConvert.key || config.api.cloudConvert.key === 'your_cloudconvert_key_here') {
    throw new Error(
      'CloudConvert API key belum dikonfigurasi.\n\n' +
      'Cara mendapatkan (gratis 25x/hari):\n' +
      '1. Daftar di https://cloudconvert.com/register\n' +
      '2. Buka Dashboard → API Keys\n' +
      '3. Buat API key baru dan copy ke file .env'
    );
  }

  const baseUrl = config.api.cloudConvert.baseUrl;
  const headers = {
    Authorization: `Bearer ${config.api.cloudConvert.key}`,
    'Content-Type': 'application/json',
  };

  // Step 1: Buat job konversi
  const jobResponse = await axios.post(
    `${baseUrl}/jobs`,
    {
      tasks: {
        'upload-file': {
          operation: 'import/upload',
        },
        'convert-file': {
          operation: 'convert',
          input: 'upload-file',
          input_format: fromFormat,
          output_format: toFormat,
          ...(toFormat === 'jpg' && { quality: 90 }),
          ...(toFormat === 'png' && { quality: 95 }),
        },
        'export-file': {
          operation: 'export/url',
          input: 'convert-file',
        },
      },
    },
    { headers, timeout: 30000 }
  );

  const job = jobResponse.data.data;
  const uploadTask = job.tasks.find(t => t.name === 'upload-file');

  if (!uploadTask) throw new Error('Gagal membuat job konversi.');

  // Step 2: Upload file
  const uploadForm = new FormData();
  Object.entries(uploadTask.result?.form?.parameters || {}).forEach(([key, val]) => {
    uploadForm.append(key, val);
  });
  uploadForm.append('file', fileBuffer, { filename: `${filename}.${fromFormat}` });

  await axios.post(uploadTask.result?.form?.url, uploadForm, {
    headers: uploadForm.getHeaders(),
    timeout: 60000,
    maxContentLength: 50 * 1024 * 1024,
  });

  // Step 3: Tunggu job selesai
  const jobId = job.id;
  const exportTask = await waitForJobCompletion(jobId, headers, baseUrl);

  // Step 4: Download hasil
  const downloadUrl = exportTask.result?.files?.[0]?.url;
  if (!downloadUrl) throw new Error('File hasil konversi tidak ditemukan.');

  const downloadResponse = await axios.get(downloadUrl, {
    responseType: 'arraybuffer',
    timeout: 60000,
  });

  return Buffer.from(downloadResponse.data);
}

/**
 * Tunggu sampai job CloudConvert selesai
 */
async function waitForJobCompletion(jobId, headers, baseUrl, maxWait = 120000) {
  const startTime = Date.now();

  while (Date.now() - startTime < maxWait) {
    await new Promise(r => setTimeout(r, 3000));

    const response = await axios.get(`${baseUrl}/jobs/${jobId}`, {
      headers,
      timeout: 10000,
    });

    const job = response.data.data;

    if (job.status === 'finished') {
      const exportTask = job.tasks.find(t => t.name === 'export-file');
      if (!exportTask) throw new Error('Export task tidak ditemukan.');
      return exportTask;
    }

    if (job.status === 'error') {
      const errorTask = job.tasks.find(t => t.status === 'error');
      throw new Error(errorTask?.message || 'Konversi gagal di server.');
    }
  }

  throw new Error('Timeout: Konversi terlalu lama. Coba file yang lebih kecil.');
}

module.exports = { convertFile };
