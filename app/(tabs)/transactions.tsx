import { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text, Searchbar, SegmentedButtons } from 'react-native-paper';
import { Transaction } from '../../types';
import { storage } from '../../services/storage';
import { events } from '../../services/events';
import { useThemeColors } from '../../context/ThemeContext';
import TransactionCard from '../../components/TransactionCard';
import EmptyState from '../../components/EmptyState';
import { Spacing, BorderRadius } from '../../constants/theme';

export default function TransactionsScreen() {
  const { colors } = useThemeColors();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all');

  const loadData = useCallback(async () => {
    const data = await storage.getAllTransactions();
    setTransactions(data);
  }, []);

  useEffect(() => {
    loadData();
    return events.subscribe(loadData);
  }, [loadData]);

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = searchQuery
      ? t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchQuery.toLowerCase())
      : true;
    const matchesFilter = filter === 'all' ? true : t.type === filter;
    return matchesSearch && matchesFilter;
  });

  const totalAmount = filteredTransactions.reduce((sum, t) => {
    return t.type === 'income' ? sum + t.amount : sum - t.amount;
  }, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.headerBg }]}>
        <Text style={[styles.title, { color: colors.text }]}>Transactions</Text>
        <View style={styles.totalRow}>
          <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Net </Text>
          <Text style={[styles.totalAmount, { color: totalAmount >= 0 ? colors.income : colors.expense }]}>
            {totalAmount >= 0 ? '+' : '-'}₹{Math.abs(totalAmount).toFixed(2)}
          </Text>
        </View>
      </View>

      <Searchbar
        placeholder="Search transactions..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={[styles.searchbar, { backgroundColor: colors.surface }]}
        inputStyle={[styles.searchInput, { color: colors.text }]}
        placeholderTextColor={colors.textLight}
        iconColor={colors.textSecondary}
      />

      <SegmentedButtons
        value={filter}
        onValueChange={val => setFilter(val as typeof filter)}
        buttons={[
          { value: 'all', label: 'All' },
          { value: 'expense', label: 'Expenses' },
          { value: 'income', label: 'Income' },
        ]}
        style={styles.segments}
        theme={{ colors: { secondaryContainer: colors.primary + '20', onSecondaryContainer: colors.primary } }}
      />

      <FlatList
        data={filteredTransactions}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <TransactionCard transaction={item} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={filteredTransactions.length === 0 ? { flex: 1 } : { paddingBottom: Spacing.xxl }}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title={searchQuery ? 'No matching transactions' : 'No transactions yet'}
            subtitle={searchQuery ? 'Try a different search term' : 'Add your first transaction from the dashboard'}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  totalLabel: {
    fontSize: 14,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '700',
  },
  searchbar: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    marginBottom: Spacing.sm,
    elevation: 1,
  },
  searchInput: {
    fontSize: 15,
  },
  segments: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
});
