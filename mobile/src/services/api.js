import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = __DEV__ ? 'http://10.0.2.2:3000/api' : 'https://api.pesachat.co.tz/api';

class ApiService {
  constructor() {
    this.token = null;
  }

  async getToken() {
    if (!this.token) {
      this.token = await AsyncStorage.getItem('authToken');
    }
    return this.token;
  }

  setToken(token) {
    this.token = token;
    AsyncStorage.setItem('authToken', token);
  }

  clearToken() {
    this.token = null;
    AsyncStorage.removeItem('authToken');
  }

  async request(endpoint, options = {}) {
    const token = await this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  }

  // Auth
  async requestOTP(phone) {
    return this.request('/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  }

  async verifyOTP(phone, otp) {
    const data = await this.request('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  }

  async updateProfile(profileData) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  async getProfile() {
    return this.request('/auth/me');
  }

  // Messages
  async getConversations() {
    return this.request('/messages/conversations');
  }

  async createConversation(participantId) {
    return this.request('/messages/conversations', {
      method: 'POST',
      body: JSON.stringify({ participantId }),
    });
  }

  async getMessages(conversationId, cursor) {
    const params = cursor ? `?cursor=${cursor}` : '';
    return this.request(`/messages/${conversationId}${params}`);
  }

  async sendMessage(conversationId, content, mediaUrl, mediaType) {
    return this.request(`/messages/${conversationId}`, {
      method: 'POST',
      body: JSON.stringify({ content, mediaUrl, mediaType }),
    });
  }

  // Users & Contacts
  async searchUser(phone) {
    return this.request(`/users/search?phone=${encodeURIComponent(phone)}`);
  }

  async getContacts() {
    return this.request('/users/contacts');
  }

  async addContact(phone, nickname) {
    return this.request('/users/contacts', {
      method: 'POST',
      body: JSON.stringify({ phone, nickname }),
    });
  }

  async syncContacts(phones) {
    return this.request('/users/contacts/sync', {
      method: 'POST',
      body: JSON.stringify({ phones }),
    });
  }

  // Groups
  async createGroup(name, description, memberIds) {
    return this.request('/groups', {
      method: 'POST',
      body: JSON.stringify({ name, description, memberIds }),
    });
  }

  async getGroups() {
    return this.request('/groups');
  }

  // Payments
  async setPaymentPin(pin) {
    return this.request('/payments/set-pin', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
  }

  async sendMoney(receiverPhone, amount, pin, description) {
    return this.request('/payments/send', {
      method: 'POST',
      body: JSON.stringify({ receiverPhone, amount, pin, description }),
    });
  }

  async requestPayment(fromPhone, amount, description) {
    return this.request('/payments/request', {
      method: 'POST',
      body: JSON.stringify({ fromPhone, amount, description }),
    });
  }

  async getTransactionHistory(page = 1) {
    return this.request(`/payments/history?page=${page}`);
  }

  async getTransaction(id) {
    return this.request(`/payments/${id}`);
  }
}

export default new ApiService();
