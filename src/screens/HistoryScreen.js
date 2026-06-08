import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getAllTransactions, deleteTransaction } from '../database/db';
import { deletePhotoFile } from '../utils/photoManager';
import { CATEGORIES } from '../utils/receiptParser';

const CATEGORY_COLORS = {
  Gas: '#F59E0B', Groceries: '#10B981', 'Eating Out': '#F97316',
  Household: '#6366F1', Other: '#8B5CF6',
};

export default function HistoryScreen({ navigation, route }) {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('All');

  useFocusEffect(useCallback(() => { loadTx(); }, []));

  async function loadTx() {
    const all = await getAllTransactions();
    setTransactions(all);
  }

  const filtered = transactions.filter(tx => {
    const matchSearch = !search || tx.vendor.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === 'All' || tx.category === filterCat;
    const matchPending = route.params?.filter === 'pending' ? tx.photo_scheduled_delete === 1 : true;
    return matchSearch && matchCat && matchPending;
  });

  async function handleDelete(tx) {
    Alert.alert('Delete Transaction', `Delete ${tx.vendor} ($${tx.amount.toFixed(2)})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          if (tx.photo_path) await deletePhotoFile(tx.photo_path);
          await deleteTransaction(tx.id);
          loadTx();
        }
      },
    ]);
  }

  function renderItem({ item }) {
    return (
      <TouchableOpacity style={s.row} onPress={() => navigation.navigate('TransactionDetail', { id: item.id })}>
        <View style={[s.catDot, { backgroundColor: CATEGORY_COLORS[item.category] || '#999' }]} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={s.vendor}>{item.vendor}</Text>
            {item.photo_path && !item.photo_protected && item.photo_scheduled_delete === 1 &&
              <View style={s.badge}><Text style={s.badgeText}>Photo expiring</Text></View>}
            {item.photo_path && item.photo_protected === 1 &&
              <Ionicons name="lock-closed" size={12} color="#4F46E5" style={{ marginLeft: 4 }} />}
          </View>
          <Text style={s.meta}>{item.date} · {item.category}</Text>
        </View>
        <Text style={s.amount}>${item.amount.toFixed(2)}</Text>
        <TouchableOpacity onPress={() => handleDelete(item)} style={{ paddingLeft: 8 }}>
          <Ionicons name="trash-outline" size={18} color="#ef4444" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.searchBar}>
        <Ionicons name="search-outline" size={18} color="#999" />
        <TextInput style={s.searchInput} value={search} onChangeText={setSearch} placeholder="Search vendors..." />
      </View>
      <View style={s.filters}>
        {['All', ...CATEGORIES].map(cat => (
          <TouchableOpacity key={cat} style={[s.filterBtn, filterCat === cat && s.filterBtnActive]} onPress={() => setFilterCat(cat)}>
            <Text style={[s.filterText, filterCat === cat && s.filterTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList data={filtered} keyExtractor={item => String(item.id)} renderItem={renderItem}
        ListEmptyComponent={<Text style={s.empty}>No transactions found</Text>} />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 12, borderRadius: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  searchInput: { flex: 1, paddingVertical: 10, paddingLeft: 8, fontSize: 15 },
  filters: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 8, gap: 6, flexWrap: 'wrap' },
  filterBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  filterBtnActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  filterText: { fontSize: 12, color: '#555' },
  filterTextActive: { color: '#fff', fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  catDot: { width: 10, height: 10, borderRadius: 5, marginRight: 12 },
  vendor: { fontSize: 14, fontWeight: '500', color: '#1a1a2e' },
  meta: { fontSize: 12, color: '#999', marginTop: 1 },
  amount: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', marginRight: 8 },
  badge: { backgroundColor: '#FEF3C7', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, marginLeft: 6 },
  badgeText: { fontSize: 10, color: '#92400E' },
  empty: { textAlign: 'center', color: '#999', marginTop: 40, fontSize: 15 },
});
