import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL_KEY = '@budget_api_url';

export const apiConfig = {
  async getUrl(): Promise<string> {
    const url = await AsyncStorage.getItem(API_URL_KEY);
    return url || '';
  },

  async setUrl(url: string): Promise<void> {
    await AsyncStorage.setItem(API_URL_KEY, url);
  },

  async clearUrl(): Promise<void> {
    await AsyncStorage.removeItem(API_URL_KEY);
  },

  async hasUrl(): Promise<boolean> {
    const url = await this.getUrl();
    return url.length > 0 && url.startsWith('https://');
  },
};
