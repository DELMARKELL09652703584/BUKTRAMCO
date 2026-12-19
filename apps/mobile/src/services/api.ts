import { BuktramcoApiClient } from '@buktramco/api-client';
import { SecureStoreTokenStorage } from './authStorage';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export const apiClient = new BuktramcoApiClient({
  baseUrl: apiBaseUrl,
  storage: new SecureStoreTokenStorage(),
});
