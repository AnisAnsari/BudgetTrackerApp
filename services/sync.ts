import { Transaction } from '../types';
import { storage } from './storage';
import { api } from './api';

export const syncService = {
  async syncAll(): Promise<{ synced: number; failed: number }> {
    const queue = await storage.getSyncQueue();
    let synced = 0;
    let failed = 0;

    for (const item of queue) {
      try {
        let success = false;

        switch (item.action) {
          case 'create':
            success = await api.createTransaction(item.transaction);
            break;
          case 'update':
            success = await api.updateTransaction(item.transaction);
            break;
          case 'delete':
            success = await api.deleteTransaction(item.transaction.id);
            break;
        }

        if (success) {
          await storage.removeFromSyncQueue(item.id);
          if (item.action !== 'delete') {
            await storage.updateTransaction(item.transaction.id, { synced: true });
          }
          synced++;
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
    }

    return { synced, failed };
  },

  async markPendingSync(transaction: Transaction): Promise<void> {
    await storage.updateTransaction(transaction.id, { synced: false });
    await storage.addToSyncQueue({
      id: `sync-${transaction.id}-${Date.now()}`,
      action: 'create',
      transaction,
      timestamp: Date.now(),
    });
  },

  async isOnline(): Promise<boolean> {
    return api.ping();
  },
};
