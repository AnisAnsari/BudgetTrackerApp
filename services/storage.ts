import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction, SyncQueueItem } from '../types';

const TRANSACTIONS_KEY = '@budget_transactions';
const SYNC_QUEUE_KEY = '@budget_sync_queue';

export const storage = {
  async getAllTransactions(): Promise<Transaction[]> {
    const data = await AsyncStorage.getItem(TRANSACTIONS_KEY);
    return data ? JSON.parse(data) : [];
  },

  async saveTransactions(transactions: Transaction[]): Promise<void> {
    await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  },

  async getTransaction(id: string): Promise<Transaction | null> {
    const transactions = await this.getAllTransactions();
    return transactions.find(t => t.id === id) || null;
  },

  async addTransaction(transaction: Transaction): Promise<void> {
    const transactions = await this.getAllTransactions();
    transactions.unshift(transaction);
    await this.saveTransactions(transactions);
  },

  async importTransactions(newTransactions: Transaction[]): Promise<number> {
    const existing = await this.getAllTransactions();
    const existingIds = new Set(existing.map(t => t.id));
    const imported = newTransactions.filter(t => !existingIds.has(t.id));
    if (imported.length === 0) return 0;
    const merged = [...imported, ...existing];
    await this.saveTransactions(merged);
    return imported.length;
  },

  async updateTransaction(id: string, updates: Partial<Transaction>): Promise<void> {
    const transactions = await this.getAllTransactions();
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
      transactions[index] = { ...transactions[index], ...updates };
      await this.saveTransactions(transactions);
    }
  },

  async deleteTransaction(id: string): Promise<void> {
    const transactions = await this.getAllTransactions();
    const filtered = transactions.filter(t => t.id !== id);
    await this.saveTransactions(filtered);
  },

  async getSyncQueue(): Promise<SyncQueueItem[]> {
    const data = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
    return data ? JSON.parse(data) : [];
  },

  async addToSyncQueue(item: SyncQueueItem): Promise<void> {
    const queue = await this.getSyncQueue();
    queue.push(item);
    await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  },

  async clearSyncQueue(): Promise<void> {
    await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify([]));
  },

  async removeFromSyncQueue(id: string): Promise<void> {
    const queue = await this.getSyncQueue();
    const filtered = queue.filter(item => item.id !== id);
    await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(filtered));
  },
};
