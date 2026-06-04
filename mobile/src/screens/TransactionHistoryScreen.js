import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, RefreshControl, TouchableOpacity,
} from 'react-native';
import api from '../services/api';

export default function TransactionHistoryScreen() {
  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(null);

  useEffect(() => {
    loadTransactions(1);
  }, [filter]);

  const loadTransactions = async (p) => {
    try {
      const { transactions: data, pagination } = await api.getTransactionHistory(p);
      if (p === 1) {
        setTransactions(data);
      } else {
        setTransactions(prev => [...prev, ...data]);
      }
      setHasMore(pagination.page < pagination.pages);
      setPage(p);
    } catch (error) {
      console.error('Load transactions error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadTransactions(1);
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      loadTransactions(page + 1);
    }
  };

  const formatAmount = (amount) => `TZS ${Number(amount).toLocaleString()}`;

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString([], {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'COMPLETED': return '#43A047';
      case 'FAILED': return '#E53935';
      case 'PENDING': return '#FB8C00';
      case 'PROCESSING': return '#1E88E5';
      default: return '#999';
    }
  };

  const renderTransaction = ({ item }) => (
    <View style={styles.txItem}>
      <View style={[
        styles.txIcon,
        { backgroundColor: item.direction === 'outgoing' ? '#FFE0E0' : '#E0FFE0' }
      ]}>
        <Text style={styles.txIconText}>
          {item.direction === 'outgoing' ? '↑' : '↓'}
        </Text>
      </View>

      <View style={styles.txDetails}>
        <Text style={styles.txName}>
          {item.counterpart?.name || item.counterpart?.phone || 'Unknown'}
        </Text>
        {item.description && (
          <Text style={styles.txDescription} numberOfLines={1}>{item.description}</Text>
        )}
        <Text style={styles.txDate}>{formatDate(item.createdAt)}</Text>
      </View>

      <View style={styles.txRight}>
        <Text style={[
          styles.txAmount,
          { color: item.direction === 'outgoing' ? '#E53935' : '#43A047' }
        ]}>
          {item.direction === 'outgoing' ? '-' : '+'}{formatAmount(item.amount)}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status}
          </Text>
        </View>
      </View>
    </View>
  );

  const filters = [
    { label: 'All', value: null },
    { label: 'Sent', value: 'SEND' },
    { label: 'Received', value: 'RECEIVE' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {filters.map(f => (
          <TouchableOpacity
            key={f.label}
            style={[styles.filterBtn, filter === f.value && styles.filterBtnActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.filterText, filter === f.value && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#075E54']} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No transactions found</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  filterRow: {
    flexDirection: 'row', padding: 10, gap: 8, borderBottomWidth: 0.5, borderBottomColor: '#eee',
  },
  filterBtn: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#f5f5f5',
  },
  filterBtnActive: { backgroundColor: '#075E54' },
  filterText: { fontSize: 13, color: '#666', fontWeight: '500' },
  filterTextActive: { color: '#fff' },
  txItem: {
    flexDirection: 'row', alignItems: 'center', padding: 14,
    borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0',
  },
  txIcon: {
    width: 42, height: 42, borderRadius: 21, justifyContent: 'center',
    alignItems: 'center', marginRight: 12,
  },
  txIconText: { fontSize: 18, fontWeight: '600' },
  txDetails: { flex: 1 },
  txName: { fontSize: 15, fontWeight: '500', color: '#333' },
  txDescription: { fontSize: 12, color: '#666', marginTop: 2 },
  txDate: { fontSize: 11, color: '#999', marginTop: 2 },
  txRight: { alignItems: 'flex-end' },
  txAmount: { fontSize: 15, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, marginTop: 4 },
  statusText: { fontSize: 10, fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 15, color: '#666' },
});
