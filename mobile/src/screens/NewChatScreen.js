import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Alert,
} from 'react-native';
import api from '../services/api';

export default function NewChatScreen({ navigation }) {
  const [contacts, setContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState(null);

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

  const handleSearch = async () => {
    if (!searchQuery || searchQuery.length < 9) return;
    try {
      const { user } = await api.searchUser(searchQuery);
      setSearchResult(user);
    } catch (error) {
      setSearchResult(null);
      Alert.alert('Not Found', 'User not registered on PesaChat');
    }
  };

  const startChat = async (contact) => {
    try {
      const { conversation } = await api.createConversation(contact.id);
      navigation.replace('Chat', {
        conversationId: conversation.id,
        title: contact.name || contact.phone,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to start chat');
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const filteredContacts = contacts.filter(c =>
    (c.name || c.phone).toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or phone number..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
      </View>

      {/* New Group Button */}
      <TouchableOpacity
        style={styles.newGroupBtn}
        onPress={() => navigation.navigate('GroupCreate')}
      >
        <View style={[styles.avatar, { backgroundColor: '#25D366' }]}>
          <Text style={styles.avatarText}>G</Text>
        </View>
        <Text style={styles.newGroupText}>New Group</Text>
      </TouchableOpacity>

      {/* Search Result */}
      {searchResult && (
        <View style={styles.searchResultSection}>
          <Text style={styles.sectionTitle}>Search Result</Text>
          <TouchableOpacity style={styles.contactItem} onPress={() => startChat(searchResult)}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(searchResult.name)}</Text>
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactName}>{searchResult.name || searchResult.phone}</Text>
              <Text style={styles.contactPhone}>{searchResult.phone}</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Contacts */}
      <Text style={styles.sectionTitle}>Contacts on PesaChat</Text>
      <FlatList
        data={filteredContacts}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.contactItem} onPress={() => startChat(item)}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(item.name)}</Text>
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactName}>{item.name || item.phone}</Text>
              <Text style={styles.contactPhone}>{item.about || item.phone}</Text>
            </View>
          </TouchableOpacity>
        )}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No contacts found</Text>
        }
      />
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
  newGroupBtn: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  newGroupText: { fontSize: 16, fontWeight: '500', color: '#333', marginLeft: 14 },
  searchResultSection: { borderBottomWidth: 4, borderBottomColor: '#f0f0f0' },
  sectionTitle: {
    fontSize: 13, fontWeight: '600', color: '#075E54', paddingHorizontal: 14,
    paddingTop: 14, paddingBottom: 6,
  },
  contactItem: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#075E54',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  contactInfo: { flex: 1, marginLeft: 14 },
  contactName: { fontSize: 16, fontWeight: '500', color: '#333' },
  contactPhone: { fontSize: 13, color: '#666', marginTop: 2 },
  emptyText: { textAlign: 'center', paddingVertical: 30, color: '#666', fontSize: 14 },
});
