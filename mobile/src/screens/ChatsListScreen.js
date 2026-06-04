import React, { useEffect, useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl,
} from 'react-native';
import { useChat } from '../store/ChatContext';
import { useAuth } from '../store/AuthContext';
import socketService from '../services/socket';

export default function ChatsListScreen({ navigation }) {
  const { conversations, loadConversations, addIncomingMessage } = useChat();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadConversations();

    socketService.onNewMessage((message) => {
      addIncomingMessage(message);
    });

    return () => {
      socketService.removeAllListeners();
    };
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  }, []);

  const getConversationTitle = (conversation) => {
    if (conversation.isGroup && conversation.group) {
      return conversation.group.name;
    }
    const participant = conversation.participants?.[0];
    return participant?.name || participant?.phone || 'Unknown';
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const renderConversation = ({ item }) => {
    const title = getConversationTitle(item);
    const lastMsg = item.lastMessage;
    const isUnread = lastMsg && item.lastReadAt && new Date(lastMsg.createdAt) > new Date(item.lastReadAt);

    return (
      <TouchableOpacity
        style={styles.chatItem}
        onPress={() => navigation.navigate('Chat', {
          conversationId: item.id,
          title,
          isGroup: item.isGroup,
        })}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(title)}</Text>
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.chatHeader}>
            <Text style={[styles.chatName, isUnread && styles.unread]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.chatTime, isUnread && styles.unreadTime]}>
              {formatTime(lastMsg?.createdAt)}
            </Text>
          </View>
          <Text style={[styles.lastMessage, isUnread && styles.unread]} numberOfLines={1}>
            {lastMsg?.content || (lastMsg?.mediaType ? `[${lastMsg.mediaType}]` : 'No messages yet')}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={conversations}
        renderItem={renderConversation}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#075E54']} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptyText}>Start a new chat to begin messaging</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('NewChat')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  chatItem: { flexDirection: 'row', padding: 14, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  avatar: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: '#075E54',
    justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  chatInfo: { flex: 1, justifyContent: 'center' },
  chatHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  chatName: { fontSize: 16, fontWeight: '500', color: '#333', flex: 1, marginRight: 8 },
  chatTime: { fontSize: 12, color: '#999' },
  lastMessage: { fontSize: 14, color: '#666' },
  unread: { fontWeight: '700', color: '#333' },
  unreadTime: { color: '#075E54' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100 },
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
