import { useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Text, FAB } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Transaction } from '../../types';
import { storage } from '../../services/storage';
import { syncService } from '../../services/sync';
import { events } from '../../services/events';
import { useThemeColors } from '../../context/ThemeContext';
import BalanceCard from '../../components/BalanceCard';
import TransactionCard from '../../components/TransactionCard';
import EmptyState from '../../components/EmptyState';
import SyncIndicator from '../../components/SyncIndicator';
import { Spacing } from '../../constants/theme';

function getMonthlyAmounts(transactions: Transaction[]) {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const monthly = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === month && d.getFullYear() === year;
  });
  const income = monthly.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = monthly.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense };
}

function getTotalBalance(transactions: Transaction[]) {
  return transactions.reduce((sum, t) => {
    return t.type === 'income' ? sum + t.amount : sum - t.amount;
  }, 0);
}

export default function DashboardScreen() {
  const { colors } = useThemeColors();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const loadData = useCallback(async () => {
    const data = await storage.getAllTransactions();
    setTransactions(data);
    const queue = await storage.getSyncQueue();
    setPendingCount(queue.length);
    const online = await syncService.isOnline();
    setIsOnline(online);
  }, []);

  useEffect(() => {
    loadData();
    return events.subscribe(loadData);
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    if (isOnline && pendingCount > 0) {
      await syncService.syncAll();
    }
    await loadData();
    setRefreshing(false);
  };

  const monthly = getMonthlyAmounts(transactions);
  const totalBalance = getTotalBalance(transactions);
  const recentTransactions = transactions.slice(0, 5);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.headerBg }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.text }]}>Budget Tracker</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Keep track of your finances</Text>
        </View>
        <Ionicons name="notifications-outline" size={24} color={colors.text} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.scrollContent}
      >
        <SyncIndicator isOnline={isOnline} pendingCount={pendingCount} />

        <BalanceCard
          totalBalance={totalBalance}
          monthlyIncome={monthly.income}
          monthlyExpense={monthly.expense}
        />

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Transactions</Text>
          <Text style={[styles.viewAll, { color: colors.primary }]} onPress={() => router.push('/(tabs)/transactions')}>
            View All
          </Text>
        </View>

        {recentTransactions.length === 0 ? (
          <View style={{ height: 200 }}>
            <EmptyState
              icon="receipt-outline"
              title="No transactions yet"
              subtitle="Tap the + button to add your first transaction"
            />
          </View>
        ) : (
          recentTransactions.map(t => (
            <TransactionCard key={t.id} transaction={t} />
          ))
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <FAB
        icon="plus"
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => router.push('/add-transaction')}
        color={colors.white}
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
  greeting: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  scrollContent: {
    paddingBottom: Spacing.xxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  viewAll: {
    fontSize: 14,
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    right: Spacing.lg,
    bottom: Spacing.lg,
    borderRadius: 28,
  },
});
