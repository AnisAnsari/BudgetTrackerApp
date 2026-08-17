import { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text } from 'react-native-paper';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { Transaction, CategorySummary } from '../../types';
import { storage } from '../../services/storage';
import { events } from '../../services/events';
import { useThemeColors } from '../../context/ThemeContext';
import { DEFAULT_CATEGORIES } from '../../constants/categories';
import { Spacing, BorderRadius } from '../../constants/theme';

const screenWidth = Dimensions.get('window').width;

function getCategorySummaries(transactions: Transaction[], type: 'income' | 'expense'): CategorySummary[] {
  const filtered = transactions.filter(t => t.type === type);
  const total = filtered.reduce((s, t) => s + t.amount, 0);
  if (total === 0) return [];

  const grouped: Record<string, { amount: number }> = {};
  filtered.forEach(t => {
    if (!grouped[t.category]) grouped[t.category] = { amount: 0 };
    grouped[t.category].amount += t.amount;
  });

  const catMap = new Map(DEFAULT_CATEGORIES.map(c => [c.name, c]));

  return Object.entries(grouped)
    .map(([name, { amount }]) => {
      const cat = catMap.get(name);
      return {
        category: name,
        amount,
        color: cat?.color || '#6C63FF',
        icon: cat?.icon || 'ellipsis-horizontal',
        percentage: Math.round((amount / total) * 100),
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

function getMonthlyTrend(transactions: Transaction[]) {
  const monthly: Record<string, { income: number; expense: number }> = {};
  const now = new Date();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    monthly[key] = { income: 0, expense: 0 };
  }

  transactions.forEach(t => {
    const d = new Date(t.date);
    const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    if (monthly[key]) {
      if (t.type === 'income') monthly[key].income += t.amount;
      else monthly[key].expense += t.amount;
    }
  });

  return monthly;
}

export default function AnalyticsScreen() {
  const { colors } = useThemeColors();
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    storage.getAllTransactions().then(setTransactions);
    return events.subscribe(() => storage.getAllTransactions().then(setTransactions));
  }, []);

  const expenseCategories = getCategorySummaries(transactions, 'expense');
  const incomeCategories = getCategorySummaries(transactions, 'income');
  const monthlyTrend = getMonthlyTrend(transactions);

  const pieData = expenseCategories.map(c => ({
    name: c.category,
    amount: c.amount,
    color: c.color,
    legendFontColor: colors.textSecondary,
    legendFontSize: 12,
  }));

  const barLabels = Object.keys(monthlyTrend);
  const barIncome = Object.values(monthlyTrend).map(m => m.income);
  const barExpense = Object.values(monthlyTrend).map(m => m.expense);

  const barData = {
    labels: barLabels,
    datasets: [
      { data: barIncome.map(v => Math.max(v, 1)), color: (opacity = 1) => `rgba(0, 230, 118, ${opacity})` },
      { data: barExpense.map(v => Math.max(v, 1)), color: (opacity = 1) => `rgba(255, 107, 107, ${opacity})` },
    ],
  };

  const chartConfig = {
    backgroundColor: colors.surface,
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(108, 99, 255, ${opacity})`,
    labelColor: () => colors.textSecondary,
    style: { borderRadius: BorderRadius.lg },
    propsForBackgroundLines: { strokeDasharray: '', stroke: colors.border, strokeWidth: 1 },
    propsForLabels: { fontSize: 11 },
  };

  const totalExpense = expenseCategories.reduce((s, c) => s + c.amount, 0);
  const totalIncome = incomeCategories.reduce((s, c) => s + c.amount, 0);
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      <View style={[styles.header, { backgroundColor: colors.headerBg }]}>
        <Text style={[styles.title, { color: colors.text }]}>Analytics</Text>
      </View>

      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Income</Text>
          <Text style={[styles.summaryValue, { color: colors.income }]}>
            ₹{totalIncome.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Expenses</Text>
          <Text style={[styles.summaryValue, { color: colors.expense }]}>
            ₹{totalExpense.toFixed(2)}
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Savings Rate</Text>
          <Text style={[styles.summaryValue, { color: savingsRate >= 0 ? colors.income : colors.expense }]}>
            {savingsRate.toFixed(1)}%
          </Text>
        </View>
      </View>

      {expenseCategories.length > 0 && (
        <View style={[styles.chartCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>Expense Breakdown</Text>
          <PieChart
            data={pieData}
            width={screenWidth - 48}
            height={200}
            chartConfig={chartConfig}
            accessor="amount"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
          />
        </View>
      )}

      <View style={[styles.chartCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.chartTitle, { color: colors.text }]}>6-Month Trend</Text>
        <BarChart
          data={barData}
          width={screenWidth - 48}
          height={220}
          chartConfig={chartConfig}
          fromZero
          showValuesOnTopOfBars
          yAxisLabel="₹"
          yAxisSuffix=""
        />
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
            <Text style={[styles.legendText, { color: colors.textSecondary }]}>Income</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
            <Text style={[styles.legendText, { color: colors.textSecondary }]}>Expenses</Text>
          </View>
        </View>
      </View>

      {expenseCategories.length > 0 && (
        <View style={[styles.categoryList, { backgroundColor: colors.surface }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>Expense by Category</Text>
          {expenseCategories.map(cat => (
            <View key={cat.category} style={styles.categoryRow}>
              <View style={[styles.categoryDot, { backgroundColor: cat.color }]} />
              <Text style={[styles.categoryName, { color: colors.text }]}>{cat.category}</Text>
              <View style={[styles.categoryBar, { backgroundColor: colors.border }]}>
                <View style={[styles.categoryFill, { width: `${cat.percentage}%`, backgroundColor: cat.color }]} />
              </View>
              <Text style={[styles.categoryPercent, { color: colors.textSecondary }]}>{cat.percentage}%</Text>
              <Text style={[styles.categoryAmount, { color: colors.text }]}>₹{cat.amount.toFixed(0)}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: Spacing.xxl,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.sm,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  summaryCard: {
    flex: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    alignItems: 'center',
    elevation: 1,
  },
  summaryLabel: {
    fontSize: 11,
    marginBottom: 4,
    textAlign: 'center',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  chartCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    elevation: 1,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.lg,
    marginTop: Spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
  },
  categoryList: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    elevation: 1,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: Spacing.sm,
  },
  categoryName: {
    fontSize: 13,
    width: 80,
  },
  categoryBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    marginHorizontal: Spacing.sm,
    overflow: 'hidden',
  },
  categoryFill: {
    height: '100%',
    borderRadius: 3,
  },
  categoryPercent: {
    fontSize: 12,
    width: 36,
    textAlign: 'right',
  },
  categoryAmount: {
    fontSize: 12,
    fontWeight: '600',
    width: 56,
    textAlign: 'right',
  },
});
