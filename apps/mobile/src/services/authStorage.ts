import * as SecureStore from 'expo-secure-store';
import type { TokenStorage } from '@buktramco/api-client';

const ACCESS_KEY = 'buktramco_access_token';
const REFRESH_KEY = 'buktramco_refresh_token';

/**
 * Hardware-backed OS Keychain (iOS) / Keystore (Android) token storage.
 */
export class SecureStoreTokenStorage implements TokenStorage {
  async getAccessToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(ACCESS_KEY);
    } catch {
      return null;
    }
  }

  async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(REFRESH_KEY);
    } catch {
      return null;
    }
  }

  async setTokens(accessToken: string, refreshToken?: string | null): Promise<void> {
    await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
    if (refreshToken) {
      await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
    }
  }

  async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_KEY).catch(() => {}),
      SecureStore.deleteItemAsync(REFRESH_KEY).catch(() => {}),
    ]);
  }
}
