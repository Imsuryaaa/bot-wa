/**
 * =============================================
 *   UTILS - FILE HELPER
 * =============================================
 * Fungsi pembantu untuk manajemen file sementara.
 */

const fs = require('fs');
const path = require('path');
const config = require('../config');

// Pastikan folder temp ada
const tempDir = path.resolve(config.paths.temp);
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

/**
 * Generate nama file unik di folder temp
 * @param {string} extension - Ekstensi file (tanpa titik), misal: "mp3"
 * @returns {string} - Path lengkap file temp
 */
function getTempFilePath(extension) {
  const filename = `${Date.now()}_${Math.random().toString(36).slice(2)}.${extension}`;
  return path.join(tempDir, filename);
}

/**
 * Hapus file jika ada
 * @param {string} filePath - Path file yang akan dihapus
 */
function deleteFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Abaikan error saat hapus file
  }
}

/**
 * Hapus semua file di folder temp yang lebih tua dari X menit
 * @param {number} maxAgeMinutes - Umur maksimum file dalam menit (default: 30)
 */
function cleanTempFolder(maxAgeMinutes = 30) {
  try {
    const files = fs.readdirSync(tempDir);
    const now = Date.now();
    const maxAge = maxAgeMinutes * 60 * 1000;

    let deleted = 0;
    for (const file of files) {
      const filePath = path.join(tempDir, file);
      const stat = fs.statSync(filePath);
      if (now - stat.mtimeMs > maxAge) {
        fs.unlinkSync(filePath);
        deleted++;
      }
    }

    if (deleted > 0) {
      console.log(`🗑️ Cleaned ${deleted} temp files`);
    }
  } catch {
    // Abaikan error
  }
}

/**
 * Cek ukuran file
 * @param {string} filePath - Path file
 * @returns {number} - Ukuran dalam bytes, atau -1 jika tidak ada
 */
function getFileSize(filePath) {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return -1;
  }
}

/**
 * Cek apakah ukuran file melebihi batas
 * @param {Buffer|string} fileOrPath - Buffer atau path file
 * @param {number} maxBytes - Batas ukuran
 * @returns {boolean}
 */
function isFileTooLarge(fileOrPath, maxBytes = config.maxFileSize) {
  if (Buffer.isBuffer(fileOrPath)) {
    return fileOrPath.length > maxBytes;
  }
  return getFileSize(fileOrPath) > maxBytes;
}

module.exports = {
  getTempFilePath,
  deleteFile,
  cleanTempFolder,
  getFileSize,
  isFileTooLarge,
};
