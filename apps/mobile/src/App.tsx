import React, { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { AuthUser } from '@buktramco/types';
import { DriverHomeScreen } from './screens/DriverHomeScreen';
import { LoginScreen } from './screens/LoginScreen';
import { PassengerHomeScreen } from './screens/PassengerHomeScreen';
import { apiClient } from './services/api';
import { stopDriverBackgroundTracking } from './services/backgroundLocation';
import { registerForPushNotifications } from './services/pushNotifications';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [lastEventTick, setLastEventTick] = useState(0);

  // Restore session on app launch (with automatic refresh rotation if access token expired)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiClient.me();
        if (active) setUser(res.user);
      } catch {
        // Not signed in
      } finally {
        if (active) setBootstrapping(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Connect authenticated WebSocket using single-use WS ticket + register push notifications
  useEffect(() => {
    if (!user) return undefined;
    let closed = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    registerForPushNotifications().catch(() => {});

    async function connect() {
      if (closed) return;
      try {
        const wsUrl = await apiClient.buildAuthenticatedWsUrl();
        if (closed) return;
        socket = new WebSocket(wsUrl);
        socket.onopen = () => setWsConnected(true);
        socket.onclose = () => {
          setWsConnected(false);
          if (!closed) {
            reconnectTimer = setTimeout(connect, 3000);
          }
        };
        socket.onerror = () => setWsConnected(false);
        socket.onmessage = () => setLastEventTick(t => t + 1);
      } catch {
        setWsConnected(false);
        if (!closed) {
          reconnectTimer = setTimeout(connect, 5000);
        }
      }
    }

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (socket) socket.close();
    };
  }, [user]);

  async function handleLogout() {
    await stopDriverBackgroundTracking().catch(() => {});
    await apiClient.logout().catch(() => {});
    setUser(null);
    setWsConnected(false);
  }

  if (bootstrapping) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0F766E" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      {!user ? (
        <LoginScreen onSignedIn={setUser} />
      ) : user.role === 'driver' ? (
        <DriverHomeScreen user={user} wsConnected={wsConnected} onLogout={handleLogout} />
      ) : (
        <PassengerHomeScreen
          user={user}
          wsConnected={wsConnected}
          lastEventTick={lastEventTick}
          onLogout={handleLogout}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F1F5F9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F1F5F9' },
});
