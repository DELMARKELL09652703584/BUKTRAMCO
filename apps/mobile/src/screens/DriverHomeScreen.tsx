import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { evaluateRangeGuard } from '@buktramco/domain';
import type { AuthUser } from '@buktramco/types';
import { apiClient } from '../services/api';
import {
  startDriverBackgroundTracking,
  stopDriverBackgroundTracking,
} from '../services/backgroundLocation';

interface DriverHomeScreenProps {
  user: AuthUser;
  wsConnected: boolean;
  onLogout: () => void;
}

export function DriverHomeScreen({ user, wsConnected, onLogout }: DriverHomeScreenProps) {
  const [online, setOnline] = useState(false);
  const [vehicleId, setVehicleId] = useState('EV-01');
  const [batteryPct, setBatteryPct] = useState('84');
  const [rangeKm, setRangeKm] = useState('255');
  const [submittedCash, setSubmittedCash] = useState('1500');
  const [statusMessage, setStatusMessage] = useState('Offline — toggle shift to start background GPS');

  const guard = evaluateRangeGuard({
    batteryPct: Number(batteryPct) || 0,
    availableRangeKm: Number(rangeKm) || 0,
    tripDistanceKm: 15,
  });

  async function handleToggleShift(nextValue: boolean) {
    if (nextValue) {
      const res = await startDriverBackgroundTracking(vehicleId, Number(batteryPct) || 80);
      if (!res.started) {
        Alert.alert('Location Permission Required', res.reason || 'Enable Always Allow GPS.');
        return;
      }
      setOnline(true);
      setStatusMessage(`Online — streaming background GPS for ${vehicleId}`);
    } else {
      await stopDriverBackgroundTracking();
      setOnline(false);
      setStatusMessage('Offline — background GPS stopped');
    }
  }

  async function handleManualPing() {
    try {
      const res = await apiClient.sendTelemetryPing({
        vehicleId,
        lat: 7.9064,
        lng: 125.0942,
        speedKph: 28,
        batteryPct: Number(batteryPct) || 84,
        rangeKm: Number(rangeKm) || 255,
      });
      setStatusMessage(`GPS ping sent for ${res.vehicleId} at ${new Date(res.recordedAt).toLocaleTimeString()}`);
    } catch (err) {
      Alert.alert('Telemetry Error', err instanceof Error ? err.message : 'Ping failed.');
    }
  }

  async function handleSubmitRemittance() {
    try {
      const amount = Math.max(0, Math.round(Number(submittedCash) || 0));
      const res = await apiClient.submitRemittance({
        driverId: user.driverId || 'DRV-01',
        driverName: user.fullName,
        expectedCashPhp: amount,
        submittedCashPhp: amount,
        notes: 'Submitted from BUKTRAMCO Driver Mobile App',
      });
      Alert.alert('Remittance Logged', `Reference ${res.remittance.id} sent to Finance.`);
    } catch (err) {
      Alert.alert('Remittance Error', err instanceof Error ? err.message : 'Unable to submit remittance.');
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{user.fullName}</Text>
          <Text style={styles.meta}>
            Driver ({user.driverId || 'DRV-01'}) · {wsConnected ? 'Live WS' : 'Reconnecting...'}
          </Text>
        </View>
        <Pressable style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.shiftRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Driver Shift & Background GPS</Text>
            <Text style={styles.helper}>{statusMessage}</Text>
          </View>
          <Switch value={online} onValueChange={handleToggleShift} trackColor={{ true: '#0F766E' }} />
        </View>

        <Text style={styles.label}>Assigned EV Unit</Text>
        <TextInput style={styles.input} value={vehicleId} onChangeText={setVehicleId} />

        <View style={styles.row2}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Battery (%)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={batteryPct} onChangeText={setBatteryPct} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Range (km)</Text>
            <TextInput style={styles.input} keyboardType="numeric" value={rangeKm} onChangeText={setRangeKm} />
          </View>
        </View>

        <View style={[styles.guardBox, guard.allowed ? styles.guardOk : styles.guardWarn]}>
          <Text style={styles.guardTitle}>
            EV Range Guard: {guard.allowed ? 'DISPATCH READY' : 'CHARGING REQUIRED'}
          </Text>
          <Text style={styles.guardReason}>{guard.reason}</Text>
        </View>

        <Pressable style={styles.secondaryBtn} onPress={handleManualPing}>
          <Text style={styles.secondaryBtnText}>Send Telemetry Ping Now</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>End-of-Shift Cash Remittance</Text>
        <Text style={styles.label}>Cash Collected (PHP)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={submittedCash}
          onChangeText={setSubmittedCash}
        />
        <Pressable style={styles.primaryBtn} onPress={handleSubmitRemittance}>
          <Text style={styles.primaryBtnText}>Submit Daily Remittance</Text>
        </Pressable>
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
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, gap: 10 },
  shiftRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  helper: { fontSize: 12, color: '#475569', marginTop: 2 },
  label: { fontSize: 12, fontWeight: '600', color: '#475569' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  row2: { flexDirection: 'row', gap: 10 },
  guardBox: { padding: 12, borderRadius: 10 },
  guardOk: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0' },
  guardWarn: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  guardTitle: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  guardReason: { fontSize: 12, color: '#334155', marginTop: 2 },
  primaryBtn: { backgroundColor: '#0F766E', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryBtn: { backgroundColor: '#0F172A', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  secondaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
