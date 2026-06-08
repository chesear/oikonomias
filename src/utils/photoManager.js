import * as FileSystem from 'expo-file-system';
import { getExpiredPhotos, getPendingDeletionPhotos, updatePhotoStatus } from '../database/db';

const PHOTO_DIR = FileSystem.documentDirectory + 'receipts/';
const WEEKS_5 = 35 * 24 * 60 * 60 * 1000;
const GRACE_HOURS = 48 * 60 * 60 * 1000;

export async function ensurePhotoDir() {
  const info = await FileSystem.getInfoAsync(PHOTO_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(PHOTO_DIR, { intermediates: true });
}

export async function saveReceiptPhoto(uri) {
  await ensurePhotoDir();
  const filename = `receipt_${Date.now()}.jpg`;
  const dest = PHOTO_DIR + filename;
  await FileSystem.copyAsync({ from: uri, to: dest });
  const deleteAfter = new Date(Date.now() + WEEKS_5).toISOString();
  return { path: dest, deleteAfter };
}

export async function deletePhotoFile(path) {
  if (!path) return;
  try {
    const info = await FileSystem.getInfoAsync(path);
    if (info.exists) await FileSystem.deleteAsync(path, { idempotent: true });
  } catch (e) { console.log('Photo delete error:', e); }
}

export async function checkAndDeleteExpiredPhotos() {
  try {
    const expired = await getExpiredPhotos();
    for (const row of expired) {
      const deleteAfter = new Date(Date.now() + GRACE_HOURS).toISOString();
      await updatePhotoStatus(row.id, { scheduled: true, protected: false, deleteAfter });
    }

    const pending = await getPendingDeletionPhotos();
    let deleted = 0;
    for (const row of pending) {
      await deletePhotoFile(row.photo_path);
      await updatePhotoStatus(row.id, { scheduled: false, protected: false, deleteAfter: null });
      deleted++;
    }

    return { staged: expired.length, deleted, pendingDeletion: pending };
  } catch (e) {
    console.log('Photo cleanup error:', e);
    return { staged: 0, deleted: 0, pendingDeletion: [] };
  }
}

export async function protectPhoto(id) {
  await updatePhotoStatus(id, { scheduled: false, protected: true, deleteAfter: null });
}

export async function unprotectPhoto(id, originalCaptureDate) {
  const deleteAfter = new Date(new Date(originalCaptureDate).getTime() + WEEKS_5).toISOString();
  await updatePhotoStatus(id, { scheduled: false, protected: false, deleteAfter });
}
