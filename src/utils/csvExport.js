import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { getTransactionsByDateRange } from '../database/db';

export async function exportMonthlyCSV(year, month) {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

  const transactions = await getTransactionsByDateRange(startDate, endDate);
  if (transactions.length === 0) throw new Error('No transactions found for this period');

  const header = 'Date,Vendor,Category,Amount,Notes\n';
  const rows = transactions.map(t =>
    `${t.date},"${t.vendor.replace(/"/g, '""')}",${t.category},${t.amount.toFixed(2)},"${(t.notes || '').replace(/"/g, '""')}"`
  ).join('\n');

  const monthName = new Date(year, month - 1).toLocaleString('default', { month: 'long' });
  const filename = `spending_${monthName}_${year}.csv`;
  const path = FileSystem.documentDirectory + filename;

  await FileSystem.writeAsStringAsync(path, header + rows, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(path, {
      mimeType: 'text/csv',
      dialogTitle: `Share ${monthName} ${year} Spending Report`,
    });
  } else {
    throw new Error('Sharing not available on this device');
  }

  return { count: transactions.length, filename };
}
