import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, Image, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { addTransaction } from '../database/db';
import { parseReceiptImage, CATEGORIES } from '../utils/receiptParser';
import { saveReceiptPhoto } from '../utils/photoManager';

export default function AddEntryScreen({ navigation }) {
  const [vendor, setVendor] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('Other');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Camera permission is required.'); return; }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7, base64: false });
    if (!result.canceled) processPhoto(result.assets[0].uri);
  }

  async function handleGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) processPhoto(result.assets[0].uri);
  }

  async function processPhoto(uri) {
    setPhotoUri(uri);
    setParsing(true);
    try {
      const parsed = await parseReceiptImage(uri);
      if (parsed.vendor) setVendor(parsed.vendor);
      if (parsed.amount) setAmount(String(parsed.amount));
      if (parsed.date) setDate(parsed.date);
      if (parsed.category) setCategory(parsed.category);
    } catch (e) {
      Alert.alert('Parse Error', e.message + '\nYou can fill in the details manually.');
    } finally { setParsing(false); }
  }

  async function handleSave() {
    if (!vendor.trim()) { Alert.alert('Required', 'Please enter a vendor name.'); return; }
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) { Alert.alert('Required', 'Please enter a valid amount.'); return; }
    if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) { Alert.alert('Required', 'Date must be YYYY-MM-DD format.'); return; }

    setSaving(true);
    try {
      let photo_path = null;
      let photo_delete_after = null;
      if (photoUri) {
        const saved = await saveReceiptPhoto(photoUri);
        photo_path = saved.path;
        photo_delete_after = saved.deleteAfter;
      }
      await addTransaction({ vendor: vendor.trim(), amount: amt, date, category, notes, photo_path, photo_delete_after });
      Alert.alert('Saved!', 'Transaction added successfully.', [{ text: 'OK', onPress: resetForm }]);
    } catch (e) {
      Alert.alert('Save Error', e.message);
    } finally { setSaving(false); }
  }

  function resetForm() {
    setVendor(''); setAmount(''); setDate(new Date().toISOString().split('T')[0]);
    setCategory('Other'); setNotes(''); setPhotoUri(null);
  }

  return (
    <ScrollView style={s.container} keyboardShouldPersistTaps="handled">
      <View style={s.photoSection}>
        {photoUri ? (
          <View>
            <Image source={{ uri: photoUri }} style={s.photoPreview} />
            {parsing && <View style={s.parseOverlay}><ActivityIndicator color="#fff" /><Text style={s.parseText}>Reading receipt...</Text></View>}
            <TouchableOpacity style={s.clearPhoto} onPress={() => setPhotoUri(null)}>
              <Ionicons name="close-circle" size={28} color="#ef4444" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.photoButtons}>
            <TouchableOpacity style={s.photoBtn} onPress={handleCamera}>
              <Ionicons name="camera-outline" size={28} color="#4F46E5" />
              <Text style={s.photoBtnText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.photoBtn} onPress={handleGallery}>
              <Ionicons name="image-outline" size={28} color="#4F46E5" />
              <Text style={s.photoBtnText}>Choose Photo</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={s.form}>
        <Text style={s.label}>Vendor / Store *</Text>
        <TextInput style={s.input} value={vendor} onChangeText={setVendor} placeholder="e.g. Whole Foods" />

        <Text style={s.label}>Amount ($) *</Text>
        <TextInput style={s.input} value={amount} onChangeText={setAmount} placeholder="0.00" keyboardType="decimal-pad" />

        <Text style={s.label}>Date *</Text>
        <TextInput style={s.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" />

        <Text style={s.label}>Category</Text>
        <View style={s.catGrid}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity key={cat} style={[s.catBtn, category === cat && s.catBtnActive]} onPress={() => setCategory(cat)}>
              <Text style={[s.catBtnText, category === cat && s.catBtnTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.label}>Notes (optional)</Text>
        <TextInput style={[s.input, s.textArea]} value={notes} onChangeText={setNotes} placeholder="Any additional notes..." multiline numberOfLines={3} />

        <TouchableOpacity style={[s.saveBtn, saving && s.btnDisabled]} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnText}>Save Transaction</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  photoSection: { backgroundColor: '#fff', margin: 16, borderRadius: 12, overflow: 'hidden', minHeight: 120 },
  photoButtons: { flexDirection: 'row', padding: 16 },
  photoBtn: { flex: 1, alignItems: 'center', padding: 20 },
  photoBtnText: { marginTop: 6, color: '#4F46E5', fontSize: 13, fontWeight: '500' },
  photoPreview: { width: '100%', height: 200 },
  parseOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  parseText: { color: '#fff', marginTop: 8 },
  clearPhoto: { position: 'absolute', top: 8, right: 8 },
  form: { backgroundColor: '#fff', margin: 16, marginTop: 0, borderRadius: 12, padding: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginTop: 12, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 10, fontSize: 15, color: '#1a1a2e' },
  textArea: { height: 80, textAlignVertical: 'top' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  catBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb' },
  catBtnActive: { backgroundColor: '#4F46E5', borderColor: '#4F46E5' },
  catBtnText: { fontSize: 13, color: '#555' },
  catBtnTextActive: { color: '#fff', fontWeight: '600' },
  saveBtn: { backgroundColor: '#4F46E5', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  btnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
