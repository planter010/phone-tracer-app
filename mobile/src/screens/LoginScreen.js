import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, Image,
} from 'react-native';
import api from '../services/api';

export default function LoginScreen({ navigation }) {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOTP = async () => {
    if (!phone || phone.length < 9) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }

    setLoading(true);
    try {
      await api.requestOTP(phone);
      navigation.navigate('OTP', { phone });
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.logo}>PesaChat</Text>
          <Text style={styles.subtitle}>Messaging & Payments for Tanzania</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Enter your phone number</Text>
          <Text style={styles.description}>
            We will send you a verification code via SMS
          </Text>

          <View style={styles.phoneInput}>
            <View style={styles.countryCode}>
              <Text style={styles.countryCodeText}>+255</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="712 345 678"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={10}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRequestOTP}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Sending...' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.terms}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1, paddingHorizontal: 30, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 50 },
  logo: { fontSize: 36, fontWeight: 'bold', color: '#075E54' },
  subtitle: { fontSize: 16, color: '#666', marginTop: 8 },
  form: { marginBottom: 30 },
  label: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
  description: { fontSize: 14, color: '#666', marginBottom: 20 },
  phoneInput: { flexDirection: 'row', marginBottom: 24 },
  countryCode: {
    backgroundColor: '#f5f5f5', paddingHorizontal: 16, paddingVertical: 14,
    borderRadius: 8, marginRight: 10, justifyContent: 'center',
    borderWidth: 1, borderColor: '#ddd',
  },
  countryCodeText: { fontSize: 16, fontWeight: '600', color: '#333' },
  input: {
    flex: 1, backgroundColor: '#f5f5f5', paddingHorizontal: 16, paddingVertical: 14,
    borderRadius: 8, fontSize: 16, borderWidth: 1, borderColor: '#ddd',
  },
  button: {
    backgroundColor: '#075E54', paddingVertical: 16, borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  terms: { textAlign: 'center', fontSize: 12, color: '#999', lineHeight: 18 },
});
