import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/store/AuthContext';
import { ChatProvider } from './src/store/ChatContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AuthProvider>
      <ChatProvider>
        <StatusBar style="light" backgroundColor="#075E54" />
        <AppNavigator />
      </ChatProvider>
    </AuthProvider>
  );
}
