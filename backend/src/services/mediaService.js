const fs = require('fs');
const path = require('path');
const { DATA_DIR, newId } = require('../store');

const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic']);

function safeExtension(originalName) {
  const ext = path.extname(originalName || '').toLowerCase();
  return ALLOWED_EXT.has(ext) ? ext : '';
}

function resolveUploadPath(fileId) {
  const base = path.basename(fileId);
  if (!base || base !== fileId || base.includes('..')) {
    return null;
  }
  const full = path.join(UPLOADS_DIR, base);
  if (!full.startsWith(UPLOADS_DIR)) {
    return null;
  }
  return full;
}

function saveUpload(file) {
  if (!file?.buffer?.length) {
    throw new Error('Dosya gerekli');
  }
  const ext = safeExtension(file.originalname);
  const id = newId('med') + ext;
  const dest = path.join(UPLOADS_DIR, id);
  fs.writeFileSync(dest, file.buffer);
  return { id, url: `/media/${id}` };
}

module.exports = {
  UPLOADS_DIR,
  saveUpload,
  resolveUploadPath,
};