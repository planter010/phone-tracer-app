import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';
import socketService from '../services/socket';

const AuthContext = createContext();

const initialState = {
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
};

function authReducer(state, action) {
  switch (action.type) {
    case 'RESTORE_TOKEN':
      return { ...state, token: action.token, user: action.user, isLoading: false, isAuthenticated: !!action.token };
    case 'SIGN_IN':
      return { ...state, token: action.token, user: action.user, isAuthenticated: true, isLoading: false };
    case 'SIGN_OUT':
      return { ...state, token: null, user: null, isAuthenticated: false };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.user } };
    case 'SET_LOADING':
      return { ...state, isLoading: action.isLoading };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    restoreToken();
  }, []);

  useEffect(() => {
    if (state.isAuthenticated) {
      socketService.connect();
    } else {
      socketService.disconnect();
    }
  }, [state.isAuthenticated]);

  async function restoreToken() {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        api.setToken(token);
        const { user } = await api.getProfile();
        dispatch({ type: 'RESTORE_TOKEN', token, user });
      } else {
        dispatch({ type: 'RESTORE_TOKEN', token: null, user: null });
      }
    } catch (error) {
      dispatch({ type: 'RESTORE_TOKEN', token: null, user: null });
    }
  }

  async function signIn(token, user) {
    await AsyncStorage.setItem('authToken', token);
    api.setToken(token);
    dispatch({ type: 'SIGN_IN', token, user });
  }

  async function signOut() {
    await AsyncStorage.removeItem('authToken');
    api.clearToken();
    socketService.disconnect();
    dispatch({ type: 'SIGN_OUT' });
  }

  function updateUser(user) {
    dispatch({ type: 'UPDATE_USER', user });
  }

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
