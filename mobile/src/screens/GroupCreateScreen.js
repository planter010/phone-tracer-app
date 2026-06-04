import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, Alert,
} from 'react-native';
import api from '../services/api';

export default function GroupCreateScreen({ navigation }) {
  const [contacts, setContacts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [step, setStep] = useState(1); // 1: select members, 2: name group
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      const { contacts: data } = await api.getContacts();
      setContacts(data);
    } catch (error) {
      console.error('Load contacts error:', error);
    }
  };

  const toggleSelection = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleNext = () => {
    if (selectedIds.length === 0) {
      Alert.alert('Error', 'Select at least one member');
      return;
    }
    setStep(2);
  };

  const handleCreate = async () => {
    if (!groupName.trim()) {
      Alert.alert('Error', 'Enter a group name');
      return;
    }

    setLoading(true);
    try {
      const { group } = await api.createGroup(groupName.trim(), '', selectedIds);
      navigation.replace('Chat', {
        conversationId: group.conversation?.id,
        title: group.name,
        isGroup: true,
      });
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  if (step === 2) {
    return (
      <View style={styles.container}>
        <View style={styles.nameSection}>
          <View style={styles.groupAvatar}>
            <Text style={styles.groupAvatarText}>
              {groupName ? groupName[0].toUpperCase() : 'G'}
            </Text>
          </View>

          <TextInput
            style={styles.nameInput}
            placeholder="Group name"
            placeholderTextColor="#999"
            value={groupName}
            onChangeText={setGroupName}
            autoFocus
            maxLength={25}
          />

          <Text style={styles.memberCount}>
            {selectedIds.length} member{selectedIds.length !== 1 ? 's' : ''} selected
          </Text>

          <TouchableOpacity
            style={[styles.createBtn, loading && styles.createBtnDisabled]}
            onPress={handleCreate}
            disabled={loading}
          >
            <Text style={styles.createBtnText}>
              {loading ? 'Creating...' : 'Create Group'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {selectedIds.length > 0 && (
        <View style={styles.selectedBar}>
          <Text style={styles.selectedText}>
            {selectedIds.length} selected
          </Text>
          <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
            <Text style={styles.nextBtnText}>Next</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={contacts}
        renderItem={({ item }) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <TouchableOpacity
              style={[styles.contactItem, isSelected && styles.contactSelected]}
              onPress={() => toggleSelection(item.id)}
            >
              <View style={[styles.avatar, isSelected && styles.avatarSelected]}>
                {isSelected ? (
                  <Text style={styles.avatarText}>✓</Text>
                ) : (
                  <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
                )}
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{item.name || item.phone}</Text>
                <Text style={styles.contactPhone}>{item.phone}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Add contacts first to create a group</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  selectedBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 12, backgroundColor: '#f0f8f0', borderBottomWidth: 0.5, borderBottomColor: '#ddd',
  },
  selectedText: { fontSize: 14, color: '#075E54', fontWeight: '500' },
  nextBtn: {
    backgroundColor: '#075E54', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20,
  },
  nextBtnText: { color: '#fff', fontWeight: '600' },
  contactItem: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  contactSelected: { backgroundColor: '#f0faf9' },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#075E54',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarSelected: { backgroundColor: '#25D366' },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  contactInfo: { flex: 1, marginLeft: 14 },
  contactName: { fontSize: 16, fontWeight: '500', color: '#333' },
  contactPhone: { fontSize: 13, color: '#666', marginTop: 2 },
  emptyText: { textAlign: 'center', paddingVertical: 40, color: '#666', fontSize: 14 },
  nameSection: { flex: 1, alignItems: 'center', paddingTop: 50, paddingHorizontal: 30 },
  groupAvatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: '#075E54',
    justifyContent: 'center', alignItems: 'center', marginBottom: 20,
  },
  groupAvatarText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  nameInput: {
    width: '100%', backgroundColor: '#f5f5f5', paddingHorizontal: 16, paddingVertical: 14,
    borderRadius: 8, fontSize: 18, textAlign: 'center', marginBottom: 12,
    borderWidth: 1, borderColor: '#ddd',
  },
  memberCount: { fontSize: 14, color: '#666', marginBottom: 30 },
  createBtn: {
    width: '100%', backgroundColor: '#075E54', paddingVertical: 16, borderRadius: 8,
    alignItems: 'center',
  },
  createBtnDisabled: { opacity: 0.6 },
  createBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
