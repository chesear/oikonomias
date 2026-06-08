import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { saveApiKey } from '../utils/auth';

export default function ApiKeySetup({ onComplete }) {
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSave() {
    const trimmed = key.trim();
    if (!trimmed.startsWith('sk-ant-')) {
      Alert.alert('Invalid Key', 'Anthropic API keys start with "sk-ant-". Please check your key.');
      return;
    }
    setLoading(true);
    try {
      await saveApiKey(trimmed);
      onComplete();
    } catch (e) {
      Alert.alert('Error', 'Could not save API key. Please try again.');
    } finally { setLoading(false); }
  }

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.inner}>
        <Text style={s.title}>Welcome to oikonomias</Text>
        <Text style={s.subtitle}>Enter your Anthropic API key to enable receipt scanning. Your key is stored securely on this device and never transmitted anywhere except Anthropic's servers.</Text>
        <Text style={s.label}>API Key</Text>
        <TextInput
          style={s.input}
          value={key}
          onChangeText={setKey}
          placeholder="sk-ant-..."
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Text style={s.hint}>Get your API key at console.anthropic.com</Text>
        <TouchableOpacity style={[s.btn, (!key || loading) && s.btnDisabled]} onPress={handleSave} disabled={!key || loading}>
          <Text style={s.btnText}>{loading ? 'Saving...' : 'Save & Continue'}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  inner: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1a1a2e', marginBottom: 12 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 32, lineHeight: 21 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#fff', marginBottom: 8 },
  hint: { fontSize: 12, color: '#999', marginBottom: 32 },
  btn: { backgroundColor: '#4F46E5', padding: 16, borderRadius: 8, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
