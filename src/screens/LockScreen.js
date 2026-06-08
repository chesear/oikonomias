import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { checkBiometricAuth } from '../utils/auth';

export default function LockScreen({ onUnlock }) {
  const [error, setError] = useState('');

  useEffect(() => { attemptAuth(); }, []);

  async function attemptAuth() {
    setError('');
    const result = await checkBiometricAuth();
    if (result.success) { onUnlock(); }
    else { setError('Authentication failed. Tap to try again.'); }
  }

  return (
    <View style={s.container}>
      <Ionicons name="lock-closed" size={64} color="#4F46E5" />
      <Text style={s.title}>oikonomias</Text>
      <Text style={s.subtitle}>Authentication required</Text>
      {error ? <Text style={s.error}>{error}</Text> : null}
      <TouchableOpacity style={s.btn} onPress={attemptAuth}>
        <Ionicons name="finger-print" size={24} color="#fff" style={{ marginRight: 8 }} />
        <Text style={s.btnText}>Unlock</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa', padding: 24 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1a1a2e', marginTop: 16 },
  subtitle: { fontSize: 16, color: '#666', marginTop: 8, marginBottom: 32 },
  error: { color: '#dc2626', marginBottom: 16, textAlign: 'center' },
  btn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#4F46E5', padding: 16, paddingHorizontal: 32, borderRadius: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
