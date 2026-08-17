import { Category } from '../types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'Salary', icon: 'cash', color: '#6C63FF', type: 'income' },
  { id: 'cat-2', name: 'Freelance', icon: 'laptop', color: '#00D2FF', type: 'income' },
  { id: 'cat-3', name: 'Investment', icon: 'trending-up', color: '#00E676', type: 'income' },
  { id: 'cat-4', name: 'Gifts', icon: 'gift', color: '#FFD740', type: 'income' },
  { id: 'cat-5', name: 'Other Income', icon: 'add-circle', color: '#A29BFE', type: 'income' },
  { id: 'cat-6', name: 'Food & Dining', icon: 'restaurant', color: '#FF6B6B', type: 'expense' },
  { id: 'cat-7', name: 'Transportation', icon: 'car', color: '#FF9F43', type: 'expense' },
  { id: 'cat-8', name: 'Shopping', icon: 'cart', color: '#F368E0', type: 'expense' },
  { id: 'cat-9', name: 'Bills & Utilities', icon: 'flash', color: '#54A0FF', type: 'expense' },
  { id: 'cat-10', name: 'Entertainment', icon: 'film', color: '#5F27CD', type: 'expense' },
  { id: 'cat-11', name: 'Health', icon: 'medkit', color: '#2ED573', type: 'expense' },
  { id: 'cat-12', name: 'Education', icon: 'book', color: '#1B9CFC', type: 'expense' },
  { id: 'cat-13', name: 'Rent', icon: 'home', color: '#E67E22', type: 'expense' },
  { id: 'cat-14', name: 'Other Expense', icon: 'ellipsis-horizontal', color: '#95A5A6', type: 'expense' },
];

export const getCategoriesByType = (type: 'income' | 'expense'): Category[] => {
  return DEFAULT_CATEGORIES.filter(c => c.type === type);
};

export const getCategoryById = (id: string): Category | undefined => {
  return DEFAULT_CATEGORIES.find(c => c.id === id);
};

export const getCategoryByName = (name: string): Category | undefined => {
  return DEFAULT_CATEGORIES.find(c => c.name === name);
};
