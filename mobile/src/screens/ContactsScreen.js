import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, RefreshControl, Alert,
} from 'react-native';
import api from '../services/api';

export default function ContactsScreen({ navigation }) {
  const [contacts, setContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      const { contacts: data } = await api.getContacts();
      setContacts(data);
    } catch (error) {
      console.error('Load contacts error:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadContacts();
    setRefreshing(false);
  }, []);

  const handleAddContact = async () => {
    Alert.prompt(
      'Add Contact',
      'Enter phone number (e.g., 0712345678)',
      async (phone) => {
        if (!phone) return;
        try {
          await api.addContact(phone);
          await loadContacts();
          Alert.alert('Success', 'Contact added');
        } catch (error) {
          Alert.alert('Error', error.message || 'Failed to add contact');
        }
      },
      'plain-text',
      '',
      'phone-pad'
    );
  };

  const startChat = async (contact) => {
    try {
      const { conversation } = await api.createConversation(contact.id);
      navigation.navigate('Chat', {
        conversationId: conversation.id,
        title: contact.name || contact.phone,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to start chat');
    }
  };

  const filteredContacts = contacts.filter(c =>
    (c.name || c.phone).toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const renderContact = ({ item }) => (
    <TouchableOpacity style={styles.contactItem} onPress={() => startChat(item)}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.name || item.phone}</Text>
        <Text style={styles.contactAbout}>{item.about || item.phone}</Text>
      </View>
      <View style={[styles.statusDot, item.isOnline && styles.online]} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={filteredContacts}
        renderItem={renderContact}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#075E54']} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No contacts yet</Text>
            <Text style={styles.emptyText}>Add contacts to start chatting</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={handleAddContact}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  searchContainer: { padding: 10, borderBottomWidth: 0.5, borderBottomColor: '#eee' },
  searchInput: {
    backgroundColor: '#f5f5f5', borderRadius: 8, paddingHorizontal: 14,
    paddingVertical: 10, fontSize: 15,
  },
  contactItem: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: '#128C7E',
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 16, fontWeight: '500', color: '#333' },
  contactAbout: { fontSize: 13, color: '#666', marginTop: 2 },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#ccc' },
  online: { backgroundColor: '#25D366' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#666' },
  fab: {
    position: 'absolute', bottom: 20, right: 20, width: 56, height: 56,
    borderRadius: 28, backgroundColor: '#075E54', justifyContent: 'center',
    alignItems: 'center', elevation: 5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4,
  },
  fabText: { color: '#fff', fontSize: 28, fontWeight: '300', marginTop: -2 },
});
