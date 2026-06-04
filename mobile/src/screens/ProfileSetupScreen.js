import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import api from '../services/api';
import { useAuth } from '../store/AuthContext';

export default function ProfileSetupScreen({ route }) {
  const { token, user } = route.params;
  const { signIn } = useAuth();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setLoading(true);
    try {
      api.setToken(token);
      const { user: updatedUser } = await api.updateProfile({ name: name.trim() });
      await signIn(token, updatedUser);
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to set up profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Set up your profile</Text>
        <Text style={styles.subtitle}>Enter your name so friends can find you</Text>

        <View style={styles.avatarContainer}>
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>{name ? name[0].toUpperCase() : '?'}</Text>
          </View>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Your name"
          placeholderTextColor="#999"
          value={name}
          onChangeText={setName}
          maxLength={25}
          autoFocus
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleComplete}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Setting up...' : 'Get Started'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1, paddingHorizontal: 30, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 30 },
  avatarContainer: { alignItems: 'center', marginBottom: 30 },
  avatarPlaceholder: {
    width: 100, height: 100, borderRadius: 50, backgroundColor: '#075E54',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: 40, color: '#fff', fontWeight: 'bold' },
  input: {
    backgroundColor: '#f5f5f5', paddingHorizontal: 16, paddingVertical: 14,
    borderRadius: 8, fontSize: 16, marginBottom: 24, borderWidth: 1, borderColor: '#ddd',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#075E54', paddingVertical: 16, borderRadius: 8, alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
