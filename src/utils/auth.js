import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const API_KEY_STORE = 'anthropic_api_key';

export async function needsApiKey() {
  const key = await SecureStore.getItemAsync(API_KEY_STORE);
  return !key;
}

export async function saveApiKey(key) {
  await SecureStore.setItemAsync(API_KEY_STORE, key);
}

export async function getApiKey() {
  return await SecureStore.getItemAsync(API_KEY_STORE);
}

export async function deleteApiKey() {
  await SecureStore.deleteItemAsync(API_KEY_STORE);
}

export async function checkBiometricAuth() {
  const compatible = await LocalAuthentication.hasHardwareAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  if (!compatible || !enrolled) return { success: true, fallback: true };
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Unlock oikonomias',
    fallbackLabel: 'Use PIN',
    disableDeviceFallback: false,
  });
  return result;
}
