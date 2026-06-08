import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';

import { initDatabase } from './src/database/db';
import { checkBiometricAuth } from './src/utils/auth';
import { checkAndDeleteExpiredPhotos } from './src/utils/photoManager';

import LockScreen from './src/screens/LockScreen';
import ApiKeySetup from './src/screens/ApiKeySetup';
import DashboardScreen from './src/screens/DashboardScreen';
import AddEntryScreen from './src/screens/AddEntryScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import TransactionDetailScreen from './src/screens/TransactionDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Dashboard: focused ? 'home' : 'home-outline',
            'Add Entry': focused ? 'add-circle' : 'add-circle-outline',
            History: focused ? 'list' : 'list-outline',
            Reports: focused ? 'bar-chart' : 'bar-chart-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#4F46E5',
        tabBarInactiveTintColor: 'gray',
        headerStyle: { backgroundColor: '#4F46E5' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Add Entry" component={AddEntryScreen} />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [appState, setAppState] = useState('loading'); // loading | setup | locked | ready

  useEffect(() => {
    async function initialize() {
      await initDatabase();
      await checkAndDeleteExpiredPhotos();
      const { needsApiKey } = await import('./src/utils/auth');
      const apiKeyMissing = await needsApiKey();
      if (apiKeyMissing) { setAppState('setup'); return; }
      setAppState('locked');
    }
    initialize();
  }, []);

  if (appState === 'loading') {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (appState === 'setup') {
    return <ApiKeySetup onComplete={() => setAppState('locked')} />;
  }

  if (appState === 'locked') {
    return <LockScreen onUnlock={() => setAppState('ready')} />;
  }

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen
          name="TransactionDetail"
          component={TransactionDetailScreen}
          options={{ headerShown: true, title: 'Transaction Detail',
            headerStyle: { backgroundColor: '#4F46E5' }, headerTintColor: '#fff' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
