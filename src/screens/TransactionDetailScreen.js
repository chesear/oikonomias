import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getAllTransactions, updateTransaction, deleteTransaction } from '../database/db';
import { protectPhoto, unprotectPhoto, deletePhotoFile } from '../utils/photoManager';
import { CATEGORIES } from '../utils/receiptParser';

export default function TransactionDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const [tx, setTx] = useState(null);
  const [editing, setEditing] = useState(false);
  const [vendor, setVendor] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('Other');
  const [notes, setNotes] = useState('');

  useEffect(() => { loadTx(); }, []);

  async function loadTx() {
    const all = await getAllTransactions();
    const found = all.find(t => t.id === id);
    if (found) {
      setTx(found);
      setVendor(found.vendor); setAmount(String(found.amount));
      setDate(found.date); setCategory(found.category); setNotes(found.notes || '');
    }
  }

  async function handleSave() {
    const amt = parseFloat(amount);
    if (!vendor.trim() || isNaN(amt)) { Alert.alert('Invalid', 'Check vendor and amount.'); return; }
    await updateTransaction(id, { vendor: vendor.trim(), amount: amt, date, category, notes });
    setEditing(false);
    loadTx();
  }

  async function handleDeleteTx() {
    Alert.alert('Delete', 'Delete this transaction permanently?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          if (tx.photo_path) await deletePhotoFile(tx.photo_path);
          await deleteTransaction(id);
          navigation.goBack();
        }
      },
    ]);
  }

  async function handleProtectPhoto() {
    await protectPhoto(id);
    loadTx();
    Alert.alert('Photo Protected', 'This receipt photo will not be auto-deleted.');
  }

  async function handleUnprotectPhoto() {
    await unprotectPhoto(id, tx.created_at);
    loadTx();
    Alert.alert('Protection Removed', 'This photo will be auto-deleted 5 weeks after capture.');
  }

  async function handleDeletePhoto() {
    Alert.alert('Delete Photo', 'Delete this receipt photo now?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          await deletePhotoFile(tx.photo_path);
          await updateTransaction(id, { vendor: tx.vendor, amount: tx.amount, date: tx.date, category: tx.category, notes: tx.notes });
          loadTx();
        }
      },
    ]);
  }

  if (!tx) return <View style={s.center}><Text>Loading...</Text></View>;

  return (
    <ScrollView style={s.container}>
      {tx.photo_path && (
        <View style={s.photoSection}>
          <Image source={{ uri: tx.photo_path }} style={s.photo} resizeMode="contain" />
          {tx.photo_scheduled_delete === 1 && !tx.photo_protected &&
            <View style={s.deleteBanner}>
              <Ionicons name="warning-outline" size={16} color="#92400E" />
              <Text style={s.deleteBannerText}>Scheduled for deletion after {tx.photo_delete_after?.split('T')[0]}</Text>
            </View>
          }
          <View style={s.photoActions}>
            {tx.photo_protected ? (
              <TouchableOpacity style={s.photoBtn} onPress={handleUnprotectPhoto}>
                <Ionicons name="lock-open-outline" size={16} color="#4F46E5" />
                <Text style={s.photoBtnText}>Unprotect</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={s.photoBtn} onPress={handleProtectPhoto}>
                <Ionicons name="lock-closed-outline" size={16} color="#4F46E5" />
                <Text style={s.photoBtnText}>Keep Forever</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[s.photoBtn, s.photoBtnDanger]} onPress={handleDeletePhoto}>
              <Ionicons name="trash-outline" size={16} color="#ef4444" />
              <Text style={[s.photoBtnText, { color: '#ef4444' }]}>Delete Photo</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={s.card}>
        {editing ? (
          <>
            <Text style={s.label}>Vendor</Text>
            <TextInput style={s.input} value={vendor} onChangeText={setVendor} />
            <Text style={s.label}>Amount</Text>
            <TextInput style={s.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
            <Text style={s.label}>Date</Text>
            <TextInput style={s.input} value={date} onChangeText={setDate} />
            <Text style={s.label}>Category</Text>
            <View style={s.catGrid}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity key={cat} style={[s.catBtn, category === cat && s.catBtnActive]} onPress={() => setCategory(cat)}>
                  <Text style={[s.catBtnText, category === cat && s.catBtnTextActive]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={s.label}>Notes</Text>
            <TextInput style={[s.input, s.textArea]} value={notes} onChangeText={setNotes} multiline />
            <View style={s.editBtns}>
              <TouchableOpacity style={s.cancelBtn} onPress={() => setEditing(false)}>
                <Text style={s.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.saveBtn} onPress={handleSave}>
                <Text style={s.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <View style={s.row}><Text style={s.fieldLabel}>Vendor</Text><Text style={s.fieldValue}>{tx.vendor}</Text></View>
            <View style={s.row}><Text style={s.fieldLabel}>Amount</Text><Text style={s.fieldValue}>${tx.amount.toFixed(2)}</Text></View>
            <View style={s.row}><Text style={s.fieldLabel}>Date</Text><Text style={s.fieldValue}>{tx.date}</Text></View>
            <View style={s.row}><Text style={s.fieldLabel}>Category</Text><Text style={s.fieldValue}>{tx.category}</Text></View>
            {tx.notes ? <View style={s.row}><Text style={s.fieldLabel}>Notes</Text><Text style={s.fieldValue}>{tx.notes}</Text></View> : null}
            <View style={s.editBtns}>
              <TouchableOpacity style={s.editBtn} onPress={() => setEditing(true)}>
                <Ionicons name="pencil-outline" size={16} color="#4F46E5" />
                <Text style={s.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.deleteBtn} onPress={handleDeleteTx}>
                <Ionicons name="trash-outline" size={16} color="#ef4444" />
                <Text style={s.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  photoSection: { backgroundColor: '#000', marginBottom: 0 },
  photo: { width: '100%', height: 220 },
  deleteBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7', padding: 8, paddingHorizontal: 12 },
  deleteBannerText: { marginLeft: 6, fontSize: 12, color: '#92400E', flex: 1 },
  photoActions: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  photoBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, gap: 4 },
  photoBtnDanger: { borderLeftWidth: 0.5, borderLeftColor: '#eee' },
  photoBtnText: { fontSize: 13, color: '#4F46E5', fontWeight: '500' },
  card: { backgroundColor: '#fff', margin: 16, borderRadius: 12, padding: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  fieldLabel: { fontSize: 14, color: '#999' },
  fieldValue: { fontSize: 14, fontWeight: '500', color: '#1a1a2e', maxWidth: '60%', textAlign: 'right' },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginTop: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 10, fontSize: 15 },
  textArea: { height: 70, textAlignVertical: 'top' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#e5e7eb' },
  catBtnActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  catBtnText: { fontSize: 12, color: '#555' },
  catBtnTextActive: { color: '#fff' },
  editBtns: { flexDirection: 'row', gap: 10, marginTop: 16 },
  editBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#4F46E5', gap: 4 },
  editBtnText: { color: '#4F46E5', fontWeight: '500' },
  deleteBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#ef4444', gap: 4 },
  deleteBtnText: { color: '#ef4444', fontWeight: '500' },
  cancelBtn: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', alignItems: 'center' },
  cancelBtnText: { color: '#555' },
  saveBtn: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#4F46E5', alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '600' },
});
