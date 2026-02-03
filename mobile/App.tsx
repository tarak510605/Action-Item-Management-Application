import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActionItemsProvider } from './src/context/ActionItemsContext';
import { HomeScreen } from './src/screens/HomeScreen';

/**
 * Main App Component
 * 
 * Sets up providers and navigation
 */

export default function App() {
  return (
    <SafeAreaProvider>
      <ActionItemsProvider>
        <HomeScreen />
        <StatusBar style="auto" />
      </ActionItemsProvider>
    </SafeAreaProvider>
  );
}
