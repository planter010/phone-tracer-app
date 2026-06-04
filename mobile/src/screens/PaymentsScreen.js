import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl,
} from 'react-native';
import api from '../services/api';

export default function PaymentsScreen({ navigation }) {
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadRecentTransactions();
  }, []);

  const loadRecentTransactions = async () => {
    try {
      const { transactions } = await api.getTransactionHistory(1);
      setRecentTransactions(transactions.slice(0, 5));
    } catch (error) {
      console.error('Load transactions error:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecentTransactions();
    setRefreshing(false);
  };

  const formatAmount = (amount) => {
    return `TZS ${Number(amount).toLocaleString()}`;
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#075E54']} />}
    >
      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('SendMoney')}
        >
          <View style={[styles.actionIcon, { backgroundColor: '#075E54' }]}>
            <Text style={styles.actionIconText}>↑</Text>
          </View>
          <Text style={styles.actionLabel}>Send</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('SendMoney', { mode: 'request' })}
        >
          <View style={[styles.actionIcon, { backgroundColor: '#128C7E' }]}>
            <Text style={styles.actionIconText}>↓</Text>
          </View>
          <Text style={styles.actionLabel}>Request</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('TransactionHistory')}
        >
          <View style={[styles.actionIcon, { backgroundColor: '#25D366' }]}>
            <Text style={styles.actionIconText}>☰</Text>
          </View>
          <Text style={styles.actionLabel}>History</Text>
        </TouchableOpacity>
      </View>

      {/* Mobile Money Info */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Mobile Money</Text>
        <Text style={styles.infoText}>
          Send and receive money instantly via M-Pesa, Tigo Pesa, and Airtel Money
        </Text>
        <View style={styles.providerRow}>
          <View style={styles.providerBadge}><Text style={styles.providerText}>M-Pesa</Text></View>
          <View style={styles.providerBadge}><Text style={styles.providerText}>Tigo Pesa</Text></View>
          <View style={styles.providerBadge}><Text style={styles.providerText}>Airtel Money</Text></View>
        </View>
      </View>

      {/* Recent Transactions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => navigation.navigate('TransactionHistory')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {recentTransactions.length === 0 ? (
          <View style={styles.emptyTransactions}>
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubtext}>Send your first payment to get started</Text>
          </View>
        ) : (
          recentTransactions.map((tx) => (
            <View key={tx.id} style={styles.transactionItem}>
              <View style={[
                styles.txIcon,
                { backgroundColor: tx.direction === 'outgoing' ? '#FFE0E0' : '#E0FFE0' }
              ]}>
                <Text style={styles.txIconText}>
                  {tx.direction === 'outgoing' ? '↑' : '↓'}
                </Text>
              </View>
              <View style={styles.txInfo}>
                <Text style={styles.txName}>
                  {tx.counterpart?.name || tx.counterpart?.phone || 'Unknown'}
                </Text>
                <Text style={styles.txDate}>{formatDate(tx.createdAt)}</Text>
              </View>
              <View style={styles.txAmountContainer}>
                <Text style={[
                  styles.txAmount,
                  { color: tx.direction === 'outgoing' ? '#E53935' : '#43A047' }
                ]}>
                  {tx.direction === 'outgoing' ? '-' : '+'}{formatAmount(tx.amount)}
                </Text>
                <Text style={[
                  styles.txStatus,
                  tx.status === 'COMPLETED' && styles.txStatusCompleted,
                  tx.status === 'FAILED' && styles.txStatusFailed,
                ]}>
                  {tx.status}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  quickActions: {
    flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 24,
    backgroundColor: '#fff', marginBottom: 8,
  },
  actionButton: { alignItems: 'center' },
  actionIcon: {
    width: 56, height: 56, borderRadius: 28, justifyContent: 'center',
    alignItems: 'center', marginBottom: 8,
  },
  actionIconText: { color: '#fff', fontSize: 24, fontWeight: '600' },
  actionLabel: { fontSize: 13, color: '#333', fontWeight: '500' },
  infoCard: {
    backgroundColor: '#fff', padding: 16, marginBottom: 8,
  },
  infoTitle: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 4 },
  infoText: { fontSize: 13, color: '#666', marginBottom: 12 },
  providerRow: { flexDirection: 'row', gap: 8 },
  providerBadge: {
    backgroundColor: '#f0f8f0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
  },
  providerText: { fontSize: 12, color: '#075E54', fontWeight: '500' },
  section: { backgroundColor: '#fff', padding: 16 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#333' },
  seeAll: { fontSize: 14, color: '#075E54', fontWeight: '500' },
  emptyTransactions: { alignItems: 'center', paddingVertical: 30 },
  emptyText: { fontSize: 15, color: '#333', fontWeight: '500' },
  emptySubtext: { fontSize: 13, color: '#666', marginTop: 4 },
  transactionItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  txIcon: {
    width: 40, height: 40, borderRadius: 20, justifyContent: 'center',
    alignItems: 'center', marginRight: 12,
  },
  txIconText: { fontSize: 18, fontWeight: '600' },
  txInfo: { flex: 1 },
  txName: { fontSize: 15, fontWeight: '500', color: '#333' },
  txDate: { fontSize: 12, color: '#999', marginTop: 2 },
  txAmountContainer: { alignItems: 'flex-end' },
  txAmount: { fontSize: 15, fontWeight: '600' },
  txStatus: { fontSize: 11, color: '#999', marginTop: 2 },
  txStatusCompleted: { color: '#43A047' },
  txStatusFailed: { color: '#E53935' },
});
