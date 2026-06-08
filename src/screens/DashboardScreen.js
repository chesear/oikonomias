import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getTransactionsByDateRange, getAllTransactions } from '../database/db';
import { checkAndDeleteExpiredPhotos } from '../utils/photoManager';
import { exportMonthlyCSV } from '../utils/csvExport';
import { CATEGORIES } from '../utils/receiptParser';

const CATEGORY_COLORS = {
  Gas: '#F59E0B', Groceries: '#10B981', 'Eating Out': '#F97316',
  Household: '#6366F1', Other: '#8B5CF6',
};

export default function DashboardScreen({ navigation }) {
  const [thisMonth, setThisMonth] = useState([]);
  const [pendingPhotos, setPendingPhotos] = useState(0);
  const [recentTx, setRecentTx] = useState([]);
  const now = new Date();

  useFocusEffect(useCallback(() => {
    loadData();
  }, []));

  async function loadData() {
    const start = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const end = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-31`;
    const txs = await getTransactionsByDateRange(start, end);
    setThisMonth(txs);
    const { pendingDeletion } = await checkAndDeleteExpiredPhotos();
    setPendingPhotos(pendingDeletion?.length || 0);
    const all = await getAllTransactions();
    setRecentTx(all.slice(0, 5));
  }

  const totalThisMonth = thisMonth.reduce((sum, t) => sum + t.amount, 0);
  const byCategory = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = thisMonth.filter(t => t.category === cat).reduce((s, t) => s + t.amount, 0);
    return acc;
  }, {});

  async function handleExport() {
    const months = [];
    for (let i = 0; i < 3; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ label: d.toLocaleString('default', { month: 'long', year: 'numeric' }), year: d.getFullYear(), month: d.getMonth() + 1 });
    }
    Alert.alert('Export CSV', 'Choose month to export:', [
      ...months.map(m => ({ text: m.label, onPress: () => doExport(m.year, m.month) })),
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function doExport(year, month) {
    try {
      const { count, filename } = await exportMonthlyCSV(year, month);
      Alert.alert('Export Ready', `${count} transactions exported as ${filename}`);
    } catch (e) {
      Alert.alert('Export Failed', e.message);
    }
  }

  return (
    <ScrollView style={s.container}>
      {pendingPhotos > 0 && (
        <TouchableOpacity style={s.banner} onPress={() => navigation.navigate('History', { filter: 'pending' })}>
          <Ionicons name="warning-outline" size={18} color="#92400E" />
          <Text style={s.bannerText}>{pendingPhotos} receipt photo{pendingPhotos > 1 ? 's' : ''} pending deletion. Tap to review.</Text>
        </TouchableOpacity>
      )}

      <View style={s.card}>
        <Text style={s.cardLabel}>This Month</Text>
        <Text style={s.totalAmount}>${totalThisMonth.toFixed(2)}</Text>
        <Text style={s.cardSub}>{thisMonth.length} transactions</Text>
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>By Category</Text>
        {CATEGORIES.map(cat => (
          byCategory[cat] > 0 ? (
            <View key={cat} style={s.catRow}>
              <View style={[s.catDot, { backgroundColor: CATEGORY_COLORS[cat] }]} />
              <Text style={s.catName}>{cat}</Text>
              <Text style={s.catAmount}>${byCategory[cat].toFixed(2)}</Text>
            </View>
          ) : null
        ))}
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>Recent Transactions</Text>
        {recentTx.map(tx => (
          <TouchableOpacity key={tx.id} style={s.txRow}
            onPress={() => navigation.navigate('TransactionDetail', { id: tx.id })}>
            <View style={[s.catDot, { backgroundColor: CATEGORY_COLORS[tx.category] || '#999' }]} />
            <View style={{ flex: 1 }}>
              <Text style={s.txVendor}>{tx.vendor}</Text>
              <Text style={s.txDate}>{tx.date} · {tx.category}</Text>
            </View>
            <Text style={s.txAmount}>${tx.amount.toFixed(2)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={s.exportBtn} onPress={handleExport}>
        <Ionicons name="mail-outline" size={20} color="#4F46E5" style={{ marginRight: 8 }} />
        <Text style={s.exportBtnText}>Export Monthly CSV</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7', padding: 12, margin: 16, borderRadius: 8, borderWidth: 1, borderColor: '#F59E0B' },
  bannerText: { flex: 1, marginLeft: 8, color: '#92400E', fontSize: 13 },
  card: { backgroundColor: '#4F46E5', margin: 16, borderRadius: 12, padding: 20, alignItems: 'center' },
  cardLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  totalAmount: { color: '#fff', fontSize: 40, fontWeight: 'bold', marginVertical: 4 },
  cardSub: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  section: { backgroundColor: '#fff', margin: 16, marginTop: 0, borderRadius: 12, padding: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1a1a2e', marginBottom: 12 },
  catRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  catDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  catName: { flex: 1, fontSize: 14, color: '#333' },
  catAmount: { fontSize: 14, fontWeight: '600', color: '#1a1a2e' },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 0.5, borderTopColor: '#eee' },
  txVendor: { fontSize: 14, fontWeight: '500', color: '#1a1a2e' },
  txDate: { fontSize: 12, color: '#999', marginTop: 1 },
  txAmount: { fontSize: 14, fontWeight: '600', color: '#1a1a2e' },
  exportBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', margin: 16, padding: 14, borderRadius: 8, borderWidth: 1.5, borderColor: '#4F46E5' },
  exportBtnText: { color: '#4F46E5', fontSize: 15, fontWeight: '600' },
});
