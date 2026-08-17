import { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, SegmentedButtons, Button } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { v4 as uuidv4 } from 'uuid';
import { Transaction, Category } from '../types';
import { storage } from '../services/storage';
import { syncService } from '../services/sync';
import { events } from '../services/events';
import { useThemeColors } from '../context/ThemeContext';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import CategoryPicker from '../components/CategoryPicker';
import { Spacing, BorderRadius } from '../constants/theme';

export default function AddTransactionScreen() {
  const { colors } = useThemeColors();
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const categoriesByType = DEFAULT_CATEGORIES.filter(c => c.type === type);

  const handleSave = async () => {
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) return;
    if (!selectedCategory && categoriesByType.length > 0) return;

    const transaction: Transaction = {
      id: uuidv4(),
      date,
      category: selectedCategory?.name || categoriesByType[0]?.name || 'Other',
      description: description.trim(),
      amount: parseFloat(amount),
      type,
      synced: false,
    };

    await storage.addTransaction(transaction);
    await syncService.markPendingSync(transaction);
    events.emit();
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { backgroundColor: colors.headerBg }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Add Transaction</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        <SegmentedButtons
          value={type}
          onValueChange={val => {
            setType(val as typeof type);
            setSelectedCategory(null);
          }}
          buttons={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
          style={styles.segments}
          theme={{ colors: { secondaryContainer: colors.primary + '20', onSecondaryContainer: colors.primary } }}
        />

        <View style={styles.amountContainer}>
          <Text style={[styles.currencySign, { color: colors.text }]}>$</Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            style={[styles.amountInput, { backgroundColor: 'transparent' }]}
            contentStyle={[styles.amountText, { color: colors.text }]}
            underlineColor="transparent"
            activeUnderlineColor="transparent"
            placeholderTextColor={colors.textLight}
          />
        </View>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
        <TouchableOpacity
          style={[styles.categorySelector, { backgroundColor: colors.surface }]}
          onPress={() => setShowCategoryPicker(true)}
        >
          {selectedCategory ? (
            <View style={styles.selectedCategory}>
              <View style={[styles.catIcon, { backgroundColor: selectedCategory.color + '20' }]}>
                <Ionicons name={selectedCategory.icon as any} size={22} color={selectedCategory.color} />
              </View>
              <Text style={[styles.categoryText, { color: colors.text }]}>{selectedCategory.name}</Text>
            </View>
          ) : (
            <View style={styles.selectedCategory}>
              <View style={[styles.catIcon, { backgroundColor: colors.border }]}>
                <Ionicons name="apps-outline" size={22} color={colors.textSecondary} />
              </View>
              <Text style={[styles.categoryText, { color: colors.textLight }]}>Select a category</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={20} color={colors.textLight} />
        </TouchableOpacity>

        <Text style={[styles.label, { color: colors.textSecondary }]}>Description (optional)</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Add a note..."
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text }]}
          underlineColor="transparent"
          activeUnderlineColor="transparent"
          placeholderTextColor={colors.textLight}
          multiline
        />

        <Text style={[styles.label, { color: colors.textSecondary }]}>Date</Text>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          style={[styles.input, { backgroundColor: colors.surface, color: colors.text }]}
          underlineColor="transparent"
          activeUnderlineColor="transparent"
          placeholderTextColor={colors.textLight}
        />

        <Button
          mode="contained"
          onPress={handleSave}
          style={[styles.saveButton, { borderRadius: BorderRadius.md }]}
          buttonColor={colors.primary}
          labelStyle={styles.saveLabel}
          disabled={!amount || parseFloat(amount) <= 0 || !selectedCategory}
        >
          Save Transaction
        </Button>
      </ScrollView>

      <CategoryPicker
        visible={showCategoryPicker}
        onClose={() => setShowCategoryPicker(false)}
        onSelect={cat => {
          setSelectedCategory(cat);
          setShowCategoryPicker(false);
        }}
        categories={DEFAULT_CATEGORIES}
        selectedCategoryId={selectedCategory?.id}
      />
    </KeyboardAvoidingView>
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
    paddingBottom: Spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  form: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  segments: {
    marginBottom: Spacing.xl,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  currencySign: {
    fontSize: 36,
    fontWeight: '700',
    marginRight: Spacing.xs,
  },
  amountInput: {
    fontSize: 36,
    fontWeight: '700',
    minWidth: 200,
    textAlign: 'center',
  },
  amountText: {
    fontSize: 36,
    fontWeight: '700',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  categorySelector: {
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
    elevation: 1,
  },
  selectedCategory: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  catIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryText: {
    fontSize: 16,
    fontWeight: '500',
  },
  input: {
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  saveButton: {
    paddingVertical: 4,
    marginTop: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  saveLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
