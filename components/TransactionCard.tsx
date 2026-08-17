import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { Transaction } from '../types';
import { getCategoryByName } from '../constants/categories';
import { useThemeColors } from '../context/ThemeContext';
import { Spacing, BorderRadius } from '../constants/theme';

interface TransactionCardProps {
  transaction: Transaction;
  onPress?: (transaction: Transaction) => void;
}

export default function TransactionCard({ transaction, onPress }: TransactionCardProps) {
  const { colors, shadow } = useThemeColors();
  const category = getCategoryByName(transaction.category);
  const isExpense = transaction.type === 'expense';
  const date = new Date(transaction.date);
  const formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.surface }, shadow.sm]}
      onPress={() => onPress?.(transaction)}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: (category?.color || colors.primary) + '20' }]}>
        <Ionicons
          name={(category?.icon || 'ellipsis-horizontal') as any}
          size={20}
          color={category?.color || colors.primary}
        />
      </View>

      <View style={styles.details}>
        <Text style={[styles.category, { color: colors.text }]} numberOfLines={1}>
          {transaction.category}
        </Text>
        {transaction.description ? (
          <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={1}>
            {transaction.description}
          </Text>
        ) : null}
      </View>

      <View style={styles.rightSection}>
        <Text style={[styles.amount, { color: isExpense ? colors.expense : colors.income }]}>
          {isExpense ? '-' : '+'}₹{Math.abs(transaction.amount).toFixed(2)}
        </Text>
        <Text style={[styles.date, { color: colors.textLight }]}>{formattedDate}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginVertical: 4,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  details: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  category: {
    fontSize: 15,
    fontWeight: '600',
  },
  description: {
    fontSize: 13,
    marginTop: 2,
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
  },
  date: {
    fontSize: 11,
    marginTop: 2,
  },
});
