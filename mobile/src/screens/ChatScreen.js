import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useChat } from '../store/ChatContext';
import { useAuth } from '../store/AuthContext';
import socketService from '../services/socket';

export default function ChatScreen({ route, navigation }) {
  const { conversationId, title } = route.params;
  const { currentMessages, loadMessages, sendMessage } = useChat();
  const { user } = useAuth();
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const flatListRef = useRef();

  useEffect(() => {
    navigation.setOptions({ headerTitle: title });
    loadMessages(conversationId);

    socketService.onTypingStart(({ userId, conversationId: convId }) => {
      if (convId === conversationId && userId !== user.id) {
        setTypingUsers(prev => [...new Set([...prev, userId])]);
      }
    });

    socketService.onTypingStop(({ userId, conversationId: convId }) => {
      if (convId === conversationId) {
        setTypingUsers(prev => prev.filter(id => id !== userId));
      }
    });

    // Mark messages as read
    socketService.markRead(conversationId);

    return () => {
      socketService.stopTyping(conversationId);
    };
  }, [conversationId]);

  const handleSend = useCallback(async () => {
    if (!inputText.trim() || sending) return;

    const text = inputText.trim();
    setInputText('');
    setSending(true);
    socketService.stopTyping(conversationId);

    try {
      await sendMessage(conversationId, text);
    } catch (error) {
      setInputText(text);
    } finally {
      setSending(false);
    }
  }, [inputText, sending, conversationId]);

  const handleTextChange = (text) => {
    setInputText(text);
    if (text) {
      socketService.startTyping(conversationId);
    } else {
      socketService.stopTyping(conversationId);
    }
  };

  const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderMessage = ({ item }) => {
    const isMe = item.senderId === user.id || item.sender?.id === user.id;

    return (
      <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.theirMessage]}>
        {!isMe && item.sender && (
          <Text style={styles.senderName}>{item.sender.name || 'Unknown'}</Text>
        )}
        {item.replyTo && (
          <View style={styles.replyContainer}>
            <Text style={styles.replyName}>{item.replyTo.sender?.name}</Text>
            <Text style={styles.replyText} numberOfLines={1}>{item.replyTo.content}</Text>
          </View>
        )}
        <Text style={[styles.messageText, isMe && styles.myMessageText]}>
          {item.content}
        </Text>
        <View style={styles.messageFooter}>
          <Text style={[styles.messageTime, isMe && styles.myMessageTime]}>
            {formatTime(item.createdAt)}
          </Text>
          {isMe && (
            <Text style={styles.messageStatus}>
              {item.status === 'READ' ? '✓✓' : item.status === 'DELIVERED' ? '✓✓' : '✓'}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={flatListRef}
        data={currentMessages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Start the conversation!</Text>
          </View>
        }
      />

      {typingUsers.length > 0 && (
        <View style={styles.typingIndicator}>
          <Text style={styles.typingText}>typing...</Text>
        </View>
      )}

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          placeholder="Type a message..."
          placeholderTextColor="#999"
          value={inputText}
          onChangeText={handleTextChange}
          multiline
          maxLength={4096}
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim() || sending}
        >
          <Text style={styles.sendButtonText}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ECE5DD' },
  messageList: { padding: 10, paddingBottom: 5 },
  messageBubble: {
    maxWidth: '80%', padding: 10, borderRadius: 8, marginVertical: 2,
  },
  myMessage: {
    alignSelf: 'flex-end', backgroundColor: '#DCF8C6', borderTopRightRadius: 0,
  },
  theirMessage: {
    alignSelf: 'flex-start', backgroundColor: '#fff', borderTopLeftRadius: 0,
  },
  senderName: { fontSize: 12, fontWeight: '600', color: '#075E54', marginBottom: 2 },
  replyContainer: {
    backgroundColor: 'rgba(0,0,0,0.05)', padding: 6, borderRadius: 4,
    borderLeftWidth: 3, borderLeftColor: '#075E54', marginBottom: 4,
  },
  replyName: { fontSize: 11, fontWeight: '600', color: '#075E54' },
  replyText: { fontSize: 12, color: '#666' },
  messageText: { fontSize: 15, color: '#333', lineHeight: 20 },
  myMessageText: { color: '#333' },
  messageFooter: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 3 },
  messageTime: { fontSize: 11, color: '#999' },
  myMessageTime: { color: '#7a9e7a' },
  messageStatus: { fontSize: 11, color: '#4FC3F7', marginLeft: 4 },
  typingIndicator: { paddingHorizontal: 16, paddingVertical: 4 },
  typingText: { fontSize: 12, color: '#075E54', fontStyle: 'italic' },
  inputContainer: {
    flexDirection: 'row', padding: 8, backgroundColor: '#fff',
    alignItems: 'flex-end', borderTopWidth: 0.5, borderTopColor: '#ddd',
  },
  textInput: {
    flex: 1, backgroundColor: '#f5f5f5', borderRadius: 20, paddingHorizontal: 16,
    paddingVertical: 10, fontSize: 15, maxHeight: 100, marginRight: 8,
  },
  sendButton: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: '#075E54',
    justifyContent: 'center', alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#ccc' },
  sendButtonText: { color: '#fff', fontSize: 20 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100 },
  emptyText: { fontSize: 14, color: '#666' },
});
