import * as SQLite from 'expo-sqlite';

let db;

export async function initDatabase() {
  db = await SQLite.openDatabaseAsync('spending_tracker.db');
  await db.execAsync(`CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor TEXT NOT NULL,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    category TEXT NOT NULL,
    notes TEXT,
    photo_path TEXT,
    photo_scheduled_delete INTEGER DEFAULT 0,
    photo_protected INTEGER DEFAULT 0,
    photo_delete_after TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );`);
}

export function getDb() { return db; }

export async function addTransaction(data) {
  const result = await db.runAsync(
    `INSERT INTO transactions (vendor, amount, date, category, notes, photo_path, photo_delete_after)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.vendor, data.amount, data.date, data.category,
     data.notes || '', data.photo_path || null, data.photo_delete_after || null]
  );
  return result.lastInsertRowId;
}

export async function getAllTransactions() {
  return await db.getAllAsync('SELECT * FROM transactions ORDER BY date DESC, created_at DESC');
}

export async function getTransactionsByDateRange(startDate, endDate) {
  return await db.getAllAsync(
    'SELECT * FROM transactions WHERE date >= ? AND date <= ? ORDER BY date DESC',
    [startDate, endDate]
  );
}

export async function updateTransaction(id, data) {
  return await db.runAsync(
    `UPDATE transactions SET vendor=?, amount=?, date=?, category=?, notes=? WHERE id=?`,
    [data.vendor, data.amount, data.date, data.category, data.notes || '', id]
  );
}

export async function deleteTransaction(id) {
  return await db.runAsync('DELETE FROM transactions WHERE id=?', [id]);
}

export async function updatePhotoStatus(id, { scheduled, protected: prot, deleteAfter }) {
  return await db.runAsync(
    `UPDATE transactions SET photo_scheduled_delete=?, photo_protected=?, photo_delete_after=? WHERE id=?`,
    [scheduled ? 1 : 0, prot ? 1 : 0, deleteAfter || null, id]
  );
}

export async function getExpiredPhotos() {
  const now = new Date().toISOString();
  return await db.getAllAsync(
    `SELECT id, photo_path FROM transactions
     WHERE photo_path IS NOT NULL
     AND photo_protected = 0
     AND photo_scheduled_delete = 0
     AND photo_delete_after IS NOT NULL
     AND photo_delete_after <= ?`,
    [now]
  );
}

export async function getPendingDeletionPhotos() {
  const now = new Date().toISOString();
  return await db.getAllAsync(
    `SELECT id, vendor, date, photo_path, photo_delete_after FROM transactions
     WHERE photo_path IS NOT NULL
     AND photo_scheduled_delete = 1
     AND photo_protected = 0
     AND photo_delete_after <= ?`,
    [now]
  );
}
