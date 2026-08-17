import { Transaction } from '../types';
import { apiConfig } from './apiConfig';

async function getBaseUrl(): Promise<string> {
  return apiConfig.getUrl();
}

export const api = {
  async fetchTransactions(): Promise<Transaction[]> {
    const baseUrl = await getBaseUrl();
    if (!baseUrl) throw new Error('API URL not configured');

    const response = await fetch(`${baseUrl}?action=get`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    return data as Transaction[];
  },

  async createTransaction(transaction: Transaction): Promise<boolean> {
    const baseUrl = await getBaseUrl();
    if (!baseUrl) return false;

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', transaction }),
    });
    return response.ok;
  },

  async updateTransaction(transaction: Transaction): Promise<boolean> {
    const baseUrl = await getBaseUrl();
    if (!baseUrl) return false;

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', transaction }),
    });
    return response.ok;
  },

  async deleteTransaction(id: string): Promise<boolean> {
    const baseUrl = await getBaseUrl();
    if (!baseUrl) return false;

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id }),
    });
    return response.ok;
  },

  async ping(): Promise<boolean> {
    const baseUrl = await getBaseUrl();
    if (!baseUrl) return false;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(`${baseUrl}?action=ping`, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      return response.ok;
    } catch {
      return false;
    }
  },

  async preview(): Promise<{ totalRows: number; sheetName: string; sample: any[] }> {
    const baseUrl = await getBaseUrl();
    if (!baseUrl) throw new Error('API URL not configured');

    const response = await fetch(`${baseUrl}?action=preview`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  },

  async importAllFromSheet(): Promise<{ success: boolean; count: number }> {
    const baseUrl = await getBaseUrl();
    if (!baseUrl) throw new Error('API URL not configured');

    const response = await fetch(`${baseUrl}?action=get`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const transactions: Transaction[] = await response.json();
    return { success: true, count: transactions.length };
  },
};
