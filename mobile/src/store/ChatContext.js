import React, { createContext, useContext, useReducer, useCallback } from 'react';
import api from '../services/api';
import socketService from '../services/socket';

const ChatContext = createContext();

const initialState = {
  conversations: [],
  currentMessages: [],
  typingUsers: {},
  isLoading: false,
};

function chatReducer(state, action) {
  switch (action.type) {
    case 'SET_CONVERSATIONS':
      return { ...state, conversations: action.conversations };
    case 'SET_MESSAGES':
      return { ...state, currentMessages: action.messages };
    case 'ADD_MESSAGE':
      return {
        ...state,
        currentMessages: [...state.currentMessages, action.message],
        conversations: state.conversations.map(c =>
          c.id === action.message.conversationId
            ? { ...c, lastMessage: action.message, updatedAt: new Date().toISOString() }
            : c
        ),
      };
    case 'PREPEND_MESSAGES':
      return { ...state, currentMessages: [...action.messages, ...state.currentMessages] };
    case 'SET_TYPING':
      return {
        ...state,
        typingUsers: {
          ...state.typingUsers,
          [action.conversationId]: action.isTyping
            ? [...(state.typingUsers[action.conversationId] || []), action.userId]
            : (state.typingUsers[action.conversationId] || []).filter(id => id !== action.userId),
        },
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.isLoading };
    default:
      return state;
  }
}

export function ChatProvider({ children }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  const loadConversations = useCallback(async () => {
    try {
      dispatch({ type: 'SET_LOADING', isLoading: true });
      const { conversations } = await api.getConversations();
      dispatch({ type: 'SET_CONVERSATIONS', conversations });
    } catch (error) {
      console.error('Load conversations error:', error);
    } finally {
      dispatch({ type: 'SET_LOADING', isLoading: false });
    }
  }, []);

  const loadMessages = useCallback(async (conversationId, cursor) => {
    try {
      const { messages, hasMore } = await api.getMessages(conversationId, cursor);
      if (cursor) {
        dispatch({ type: 'PREPEND_MESSAGES', messages });
      } else {
        dispatch({ type: 'SET_MESSAGES', messages });
      }
      return { hasMore };
    } catch (error) {
      console.error('Load messages error:', error);
      return { hasMore: false };
    }
  }, []);

  const sendMessage = useCallback(async (conversationId, content, mediaUrl, mediaType) => {
    return new Promise((resolve, reject) => {
      socketService.sendMessage(
        { conversationId, content, mediaUrl, mediaType },
        (response) => {
          if (response.error) {
            reject(new Error(response.error));
          } else {
            resolve(response.message);
          }
        }
      );
    });
  }, []);

  const addIncomingMessage = useCallback((message) => {
    dispatch({ type: 'ADD_MESSAGE', message });
  }, []);

  return (
    <ChatContext.Provider value={{
      ...state,
      loadConversations,
      loadMessages,
      sendMessage,
      addIncomingMessage,
      dispatch,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
}
