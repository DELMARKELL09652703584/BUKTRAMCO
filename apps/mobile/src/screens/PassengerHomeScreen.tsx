import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { estimateFarePhp } from '@buktramco/domain';
import type { AuthUser } from '@buktramco/types';
import { apiClient } from '../services/api';

interface PassengerHomeScreenProps {
  user: AuthUser;
  wsConnected: boolean;
  lastEventTick: number;
  onLogout: () => void;
}

const PAYMENT_METHODS = ['Cash', 'QR Ph', 'PayMongo', 'Maya'] as const;

export function PassengerHomeScreen({
  user,
  wsConnected,
  lastEventTick,
  onLogout,
}: PassengerHomeScreenProps) {
  const [pickup, setPickup] = useState('Valencia City Plaza');
  const [dropoff, setDropoff] = useState('Malaybalay Public Market');
  const [distanceKm, setDistanceKm] = useState('12');
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]>('QR Ph');
  const [bookings, setBookings] = useState<Array<Record<string, any>>>([]);
  const [submitting, setSubmitting] = useState(false);

  const estimatedFare = estimateFarePhp(Number(distanceKm) || 1);

  const refreshBookings = useCallback(async () => {
    try {
      const res = await apiClient.listBookings();
      setBookings(res.bookings || []);
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    refreshBookings();
  }, [refreshBookings, lastEventTick]);

  async function handleBookRide() {
    setSubmitting(true);
    try {
      const res = await apiClient.createBooking({
        pickup: pickup.trim(),
        dropoff: dropoff.trim(),
        distanceKm: Math.max(1, Number(distanceKm) || 8),
        paymentMethod,
      });
      Alert.alert('Booking Requested', `Trip ${res.booking.id} created (Est. ₱${res.booking.estimatedFarePhp}).`);
      await refreshBookings();
    } catch (err) {
      Alert.alert('Booking Error', err instanceof Error ? err.message : 'Unable to create booking.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSos() {
    try {
      const res = await apiClient.triggerSos({
        location: pickup,
        notes: 'Passenger pressed Emergency SOS in BUKTRAMCO Mobile App',
      });
      Alert.alert('SOS Escalated', `Dispatch alerted immediately (Ticket ${res.ticket.id}).`);
    } catch (err) {
      Alert.alert('SOS Failed', err instanceof Error ? err.message : 'Could not send SOS alert.');
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Hi, {user.fullName}</Text>
          <Text style={styles.meta}>
            Passenger · {wsConnected ? 'Live Connected' : 'Reconnecting...'}
          </Text>
        </View>
        <Pressable style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Book an EV Taxi</Text>

        <Text style={styles.label}>Pickup</Text>
        <TextInput style={styles.input} value={pickup} onChangeText={setPickup} />

        <Text style={styles.label}>Dropoff</Text>
        <TextInput style={styles.input} value={dropoff} onChangeText={setDropoff} />

        <Text style={styles.label}>Estimated Distance (km)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={distanceKm}
          onChangeText={setDistanceKm}
        />

        <Text style={styles.label}>Payment Method</Text>
        <View style={styles.pillRow}>
          {PAYMENT_METHODS.map(method => (
            <Pressable
              key={method}
              style={[styles.pill, paymentMethod === method && styles.pillActive]}
              onPress={() => setPaymentMethod(method)}
            >
              <Text style={[styles.pillText, paymentMethod === method && styles.pillTextActive]}>
                {method}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.fareBanner}>
          <Text style={styles.fareLabel}>Estimated EV Fare</Text>
          <Text style={styles.fareValue}>₱{estimatedFare}</Text>
        </View>

        <Pressable style={styles.primaryBtn} onPress={handleBookRide} disabled={submitting}>
          <Text style={styles.primaryBtnText}>
            {submitting ? 'Requesting EV...' : 'Request BUKTRAMCO EV'}
          </Text>
        </Pressable>
      </View>

      <Pressable style={styles.sosBtn} onPress={handleSos}>
        <Text style={styles.sosText}>EMERGENCY SOS — ALERT DISPATCH</Text>
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>My Trips ({bookings.length})</Text>
        {bookings.length === 0 ? (
          <Text style={styles.emptyText}>No trips yet. Book your first EV ride above.</Text>
        ) : (
          bookings.slice(0, 6).map(b => (
            <View key={b.id} style={styles.tripRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.tripId}>{b.id}</Text>
                <Text style={styles.tripRoute}>
                  {b.pickup} → {b.dropoff}
                </Text>
              </View>
              <Text style={styles.tripStatus}>{String(b.status || 'pending').toUpperCase()}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F1F5F9' },
  content: { padding: 18, paddingTop: 54, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  meta: { fontSize: 13, color: '#0F766E', marginTop: 2 },
  logoutBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: '#E2E8F0' },
  logoutText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '600', color: '#475569' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 4 },
  pill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: '#F1F5F9' },
  pillActive: { backgroundColor: '#0F766E' },
  pillText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  pillTextActive: { color: '#FFFFFF' },
  fareBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    padding: 12,
    borderRadius: 10,
    marginVertical: 6,
  },
  fareLabel: { fontSize: 13, fontWeight: '600', color: '#115E59' },
  fareValue: { fontSize: 20, fontWeight: '800', color: '#0F766E' },
  primaryBtn: { backgroundColor: '#0F766E', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  sosBtn: { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  sosText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', letterSpacing: 0.4 },
  emptyText: { fontSize: 13, color: '#64748B' },
  tripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  tripId: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  tripRoute: { fontSize: 12, color: '#475569', marginTop: 2 },
  tripStatus: { fontSize: 11, fontWeight: '700', color: '#0F766E' },
});
