import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import api from '../services/api';

export default function SendMoneyScreen({ route, navigation }) {
  const isRequest = route.params?.mode === 'request';
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: details, 2: confirm

  const handleContinue = () => {
    if (!phone || phone.length < 9) {
      Alert.alert('Error', 'Enter a valid phone number');
      return;
    }
    if (!amount || parseInt(amount) < 100) {
      Alert.alert('Error', 'Minimum amount is TZS 100');
      return;
    }
    if (parseInt(amount) > 5000000) {
      Alert.alert('Error', 'Maximum amount is TZS 5,000,000');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!isRequest && (!pin || pin.length !== 4)) {
      Alert.alert('Error', 'Enter your 4-digit PIN');
      return;
    }

    setLoading(true);
    try {
      if (isRequest) {
        await api.requestPayment(phone, parseInt(amount), description);
        Alert.alert('Success', 'Payment request sent!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        const result = await api.sendMoney(phone, parseInt(amount), pin, description);
        Alert.alert(
          'Payment Sent!',
          `TZS ${parseInt(amount).toLocaleString()} sent successfully.\nRef: ${result.transaction?.reference || result.transaction?.id}`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  if (step === 2) {
    return (
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Confirm {isRequest ? 'Request' : 'Payment'}</Text>

            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>To</Text>
              <Text style={styles.confirmValue}>+255 {phone}</Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Amount</Text>
              <Text style={styles.confirmAmount}>TZS {parseInt(amount).toLocaleString()}</Text>
            </View>
            {description ? (
              <View style={styles.confirmRow}>
                <Text style={styles.confirmLabel}>Note</Text>
                <Text style={styles.confirmValue}>{description}</Text>
              </View>
            ) : null}

            {!isRequest && (
              <View style={styles.pinSection}>
                <Text style={styles.pinLabel}>Enter your PIN</Text>
                <TextInput
                  style={styles.pinInput}
                  placeholder="****"
                  placeholderTextColor="#ccc"
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={4}
                  value={pin}
                  onChangeText={setPin}
                  textAlign="center"
                />
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? 'Processing...' : isRequest ? 'Send Request' : 'Send Money'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>
          {isRequest ? 'Request Payment' : 'Send Money'}
        </Text>
        <Text style={styles.subtitle}>
          {isRequest ? 'Request money from a PesaChat user' : 'Send money via mobile money'}
        </Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone Number</Text>
          <View style={styles.phoneRow}>
            <View style={styles.countryCode}>
              <Text style={styles.countryCodeText}>+255</Text>
            </View>
            <TextInput
              style={styles.phoneInput}
              placeholder="712 345 678"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={10}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Amount (TZS)</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0"
            placeholderTextColor="#ccc"
            keyboardType="number-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <View style={styles.quickAmounts}>
            {[1000, 5000, 10000, 50000].map(amt => (
              <TouchableOpacity
                key={amt}
                style={styles.quickAmountBtn}
                onPress={() => setAmount(String(amt))}
              >
                <Text style={styles.quickAmountText}>{(amt / 1000)}K</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Note (optional)</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="What's this for?"
            placeholderTextColor="#999"
            value={description}
            onChangeText={setDescription}
            maxLength={100}
          />
        </View>

        <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
          <Text style={styles.continueButtonText}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 30 },
  inputGroup: { marginBottom: 24 },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  phoneRow: { flexDirection: 'row' },
  countryCode: {
    backgroundColor: '#f5f5f5', paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: 8, marginRight: 8, justifyContent: 'center',
    borderWidth: 1, borderColor: '#ddd',
  },
  countryCodeText: { fontSize: 16, fontWeight: '600', color: '#333' },
  phoneInput: {
    flex: 1, backgroundColor: '#f5f5f5', paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: 8, fontSize: 16, borderWidth: 1, borderColor: '#ddd',
  },
  amountInput: {
    backgroundColor: '#f5f5f5', paddingHorizontal: 16, paddingVertical: 16,
    borderRadius: 8, fontSize: 28, fontWeight: 'bold', textAlign: 'center',
    borderWidth: 1, borderColor: '#ddd',
  },
  quickAmounts: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 },
  quickAmountBtn: {
    backgroundColor: '#f0f8f0', paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 16,
  },
  quickAmountText: { color: '#075E54', fontWeight: '600', fontSize: 14 },
  noteInput: {
    backgroundColor: '#f5f5f5', paddingHorizontal: 14, paddingVertical: 14,
    borderRadius: 8, fontSize: 15, borderWidth: 1, borderColor: '#ddd',
  },
  continueButton: {
    backgroundColor: '#075E54', paddingVertical: 16, borderRadius: 8,
    alignItems: 'center', marginTop: 10,
  },
  continueButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  // Confirm screen styles
  confirmCard: {
    backgroundColor: '#f9f9f9', borderRadius: 12, padding: 20, marginBottom: 20,
  },
  confirmTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 20, textAlign: 'center' },
  confirmRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12,
    borderBottomWidth: 0.5, borderBottomColor: '#eee',
  },
  confirmLabel: { fontSize: 14, color: '#666' },
  confirmValue: { fontSize: 14, color: '#333', fontWeight: '500' },
  confirmAmount: { fontSize: 20, color: '#075E54', fontWeight: 'bold' },
  pinSection: { marginTop: 20, alignItems: 'center' },
  pinLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 10 },
  pinInput: {
    width: 120, backgroundColor: '#fff', paddingVertical: 14, borderRadius: 8,
    fontSize: 24, fontWeight: 'bold', letterSpacing: 8,
    borderWidth: 1, borderColor: '#ddd',
  },
  submitButton: {
    backgroundColor: '#075E54', paddingVertical: 16, borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.6 },
  submitButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  backButton: { alignItems: 'center', marginTop: 16 },
  backButtonText: { color: '#075E54', fontSize: 14, fontWeight: '500' },
});
