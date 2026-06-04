import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, TextInput, ScrollView,
} from 'react-native';
import { useAuth } from '../store/AuthContext';
import api from '../services/api';

export default function SettingsScreen() {
  const { user, signOut, updateUser } = useAuth();
  const [editingName, setEditingName] = useState(false);
  const [editingAbout, setEditingAbout] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [about, setAbout] = useState(user?.about || '');
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const handleUpdateName = async () => {
    if (!name.trim()) return;
    try {
      const { user: updated } = await api.updateProfile({ name: name.trim() });
      updateUser(updated);
      setEditingName(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to update name');
    }
  };

  const handleUpdateAbout = async () => {
    try {
      const { user: updated } = await api.updateProfile({ about: about.trim() });
      updateUser(updated);
      setEditingAbout(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to update status');
    }
  };

  const handleSetPin = async () => {
    if (pin.length !== 4) {
      Alert.alert('Error', 'PIN must be 4 digits');
      return;
    }
    if (pin !== confirmPin) {
      Alert.alert('Error', 'PINs do not match');
      return;
    }
    try {
      await api.setPaymentPin(pin);
      Alert.alert('Success', 'Payment PIN set successfully');
      setShowPinSetup(false);
      setPin('');
      setConfirmPin('');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to set PIN');
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container}>
      {/* Profile Section */}
      <View style={styles.profileSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.name ? user.name[0].toUpperCase() : '?'}
          </Text>
        </View>

        {editingName ? (
          <View style={styles.editRow}>
            <TextInput
              style={styles.editInput}
              value={name}
              onChangeText={setName}
              autoFocus
              maxLength={25}
            />
            <TouchableOpacity onPress={handleUpdateName}>
              <Text style={styles.saveBtn}>Save</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setEditingName(true)}>
            <Text style={styles.userName}>{user?.name || 'Set your name'}</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.userPhone}>{user?.phone}</Text>
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        {editingAbout ? (
          <View style={styles.editRow}>
            <TextInput
              style={styles.editInput}
              value={about}
              onChangeText={setAbout}
              autoFocus
              maxLength={139}
            />
            <TouchableOpacity onPress={handleUpdateAbout}>
              <Text style={styles.saveBtn}>Save</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setEditingAbout(true)}>
            <Text style={styles.aboutText}>{user?.about || 'Hey there! I\'m using PesaChat'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Payment PIN Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Payment PIN</Text>
        {showPinSetup ? (
          <View>
            <TextInput
              style={styles.pinInput}
              placeholder="Enter 4-digit PIN"
              placeholderTextColor="#999"
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              value={pin}
              onChangeText={setPin}
            />
            <TextInput
              style={styles.pinInput}
              placeholder="Confirm PIN"
              placeholderTextColor="#999"
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              value={confirmPin}
              onChangeText={setConfirmPin}
            />
            <View style={styles.pinActions}>
              <TouchableOpacity onPress={() => setShowPinSetup(false)}>
                <Text style={styles.cancelBtn}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.setPinBtn} onPress={handleSetPin}>
                <Text style={styles.setPinBtnText}>Set PIN</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setShowPinSetup(true)}>
            <Text style={styles.menuItem}>Set/Change Payment PIN</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Settings Menu */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Settings</Text>
        <TouchableOpacity style={styles.menuRow}>
          <Text style={styles.menuItem}>Notifications</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuRow}>
          <Text style={styles.menuItem}>Privacy</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuRow}>
          <Text style={styles.menuItem}>Chat Backup</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuRow}>
          <Text style={styles.menuItem}>Help</Text>
        </TouchableOpacity>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <Text style={styles.version}>PesaChat v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  profileSection: {
    backgroundColor: '#fff', alignItems: 'center', paddingVertical: 30, marginBottom: 8,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: '#075E54',
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  avatarText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  userName: { fontSize: 20, fontWeight: '600', color: '#333', marginBottom: 4 },
  userPhone: { fontSize: 14, color: '#666' },
  section: { backgroundColor: '#fff', padding: 16, marginBottom: 8 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#075E54', marginBottom: 12 },
  aboutText: { fontSize: 15, color: '#333' },
  editRow: { flexDirection: 'row', alignItems: 'center' },
  editInput: {
    flex: 1, backgroundColor: '#f5f5f5', paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 8, fontSize: 15, marginRight: 10,
  },
  saveBtn: { color: '#075E54', fontWeight: '600', fontSize: 15 },
  pinInput: {
    backgroundColor: '#f5f5f5', paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 8, fontSize: 16, marginBottom: 10, textAlign: 'center',
    letterSpacing: 4,
  },
  pinActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  cancelBtn: { color: '#E53935', fontWeight: '500', fontSize: 14 },
  setPinBtn: {
    backgroundColor: '#075E54', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8,
  },
  setPinBtnText: { color: '#fff', fontWeight: '600' },
  menuRow: { paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  menuItem: { fontSize: 15, color: '#333' },
  logoutBtn: {
    backgroundColor: '#fff', padding: 16, marginBottom: 8, alignItems: 'center',
  },
  logoutText: { color: '#E53935', fontSize: 16, fontWeight: '500' },
  version: { textAlign: 'center', color: '#999', fontSize: 12, paddingVertical: 20 },
});
