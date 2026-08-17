import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '../context/ThemeContext';
import { Spacing } from '../constants/theme';

interface BalanceCardProps {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
}

export default function BalanceCard({ totalBalance, monthlyIncome, monthlyExpense }: BalanceCardProps) {
  const { colors, shadow } = useThemeColors();

  const formatCurrency = (amount: number) => {
    return `₹${Math.abs(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }, shadow.lg]}>
      <View style={styles.balanceRow}>
        <Text style={styles.label}>Total Balance</Text>
        <Ionicons name="wallet-outline" size={22} color={colors.white} />
      </View>
      <Text style={[styles.balance, { color: colors.white }]}>{formatCurrency(totalBalance)}</Text>

      <View style={[styles.divider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <Ionicons name="arrow-down" size={14} color={colors.income} />
            <Text style={[styles.statLabel, { color: colors.white }]}>Income</Text>
          </View>
          <Text style={[styles.statAmount, { color: colors.income }]}>
            {formatCurrency(monthlyIncome)}
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <Ionicons name="arrow-up" size={14} color={colors.expense} />
            <Text style={[styles.statLabel, { color: colors.white }]}>Expenses</Text>
          </View>
          <Text style={[styles.statAmount, { color: colors.expense }]}>
            {formatCurrency(monthlyExpense)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    padding: Spacing.lg,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  label: {
    fontSize: 14,
    opacity: 0.8,
  },
  balance: {
    fontSize: 36,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  divider: {
    height: 1,
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stat: {
    flex: 1,
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 13,
    opacity: 0.8,
  },
  statAmount: {
    fontSize: 18,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    marginHorizontal: Spacing.md,
  },
});
