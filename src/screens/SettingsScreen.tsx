import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Switch, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';
import { POLLING_INTERVALS, DEFAULT_POLLING_INTERVAL } from '../constants/thresholds';

interface SettingsScreenProps {
  ipAddress: string;
  setIpAddress: (ip: string) => void;
  pollingInterval: number;
  setPollingInterval: (interval: number) => void;
  isFirstLaunch: boolean;
}

export default function SettingsScreen({
  ipAddress,
  setIpAddress,
  pollingInterval,
  setPollingInterval,
  isFirstLaunch,
}: SettingsScreenProps) {
  const [inputIp, setInputIp] = useState(ipAddress);
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testError, setTestError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('soundAlerts').then(val => {
      if (val !== null) setSoundAlerts(val === 'true');
    });
  }, []);

  const saveIp = async () => {
    const trimmed = inputIp.trim();
    if (!trimmed) {
      Alert.alert('Error', 'Please enter a valid IP address');
      return;
    }
    await AsyncStorage.setItem('espIpAddress', trimmed);
    setIpAddress(trimmed);
    Alert.alert('Saved', `ESP32 IP set to ${trimmed}`);
  };

  const toggleSoundAlerts = async (value: boolean) => {
    setSoundAlerts(value);
    await AsyncStorage.setItem('soundAlerts', value.toString());
  };

  const testConnection = async () => {
    const ip = inputIp.trim();
    if (!ip) {
      Alert.alert('Error', 'Enter an IP address first');
      return;
    }
    setTestStatus('testing');
    setTestError('');
    try {
      const url = ip.startsWith('http') ? ip : `http://${ip}`;
      await axios.get(`${url}/data`, { timeout: 5000 });
      setTestStatus('success');
    } catch (err: any) {
      setTestStatus('error');
      setTestError(err?.message || 'Connection failed');
    }
  };

  const selectInterval = async (interval: number) => {
    setPollingInterval(interval);
    await AsyncStorage.setItem('pollingInterval', interval.toString());
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {isFirstLaunch && (
        <View style={styles.welcomeBanner}>
          <MaterialCommunityIcons name="access-point-network" size={40} color={COLORS.accent} />
          <Text style={styles.welcomeTitle}>Welcome!</Text>
          <Text style={styles.welcomeText}>
            Enter the IP address of your ESP32 Analytics Hub to get started.
          </Text>
        </View>
      )}

      {/* ESP32 IP Address */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>ESP32 Connection</Text>
        <Text style={styles.label}>Device IP Address</Text>
        <View style={styles.ipRow}>
          <TextInput
            style={styles.input}
            value={inputIp}
            onChangeText={setInputIp}
            placeholder="192.168.4.1"
            placeholderTextColor={COLORS.textSecondary}
            keyboardType="numeric"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity style={styles.saveButton} onPress={saveIp}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>

        {/* Test Connection */}
        <TouchableOpacity
          style={[styles.testButton, testStatus === 'testing' && styles.testButtonDisabled]}
          onPress={testConnection}
          disabled={testStatus === 'testing'}
        >
          <MaterialCommunityIcons
            name={testStatus === 'success' ? 'check-circle' : testStatus === 'error' ? 'alert-circle' : 'connection'}
            size={20}
            color={testStatus === 'success' ? COLORS.green : testStatus === 'error' ? COLORS.red : '#fff'}
          />
          <Text style={styles.testButtonText}>
            {testStatus === 'testing' ? 'Testing...' : testStatus === 'success' ? 'Connected!' : testStatus === 'error' ? 'Failed' : 'Test Connection'}
          </Text>
        </TouchableOpacity>
        {testStatus === 'error' && <Text style={styles.errorText}>{testError}</Text>}
      </View>

      {/* Polling Interval */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Polling Interval</Text>
        <Text style={styles.sectionSubtitle}>How often to fetch data from the ESP32</Text>
        <View style={styles.intervalRow}>
          {POLLING_INTERVALS.map(interval => (
            <TouchableOpacity
              key={interval}
              style={[styles.intervalButton, pollingInterval === interval && styles.intervalButtonActive]}
              onPress={() => selectInterval(interval)}
            >
              <Text style={[styles.intervalText, pollingInterval === interval && styles.intervalTextActive]}>
                {interval}s
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Sound Alerts */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Haptic Alerts</Text>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.toggleLabel}>Vibration on alert transitions</Text>
            <Text style={styles.toggleSubtext}>Vibrate when state changes to YELLOW or RED</Text>
          </View>
          <Switch
            value={soundAlerts}
            onValueChange={toggleSoundAlerts}
            trackColor={{ false: COLORS.border, true: `${COLORS.accent}60` }}
            thumbColor={soundAlerts ? COLORS.accent : COLORS.textSecondary}
          />
        </View>
      </View>

      {/* Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.infoText}>
          IoT Patient Monitor — Advanced Health Monitoring Delirium System
        </Text>
        <Text style={styles.infoSubtext}>
          Connects to ESP32 #2 (Analytics Hub) to display real-time patient vitals and delirium risk scores.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 40 },
  welcomeBanner: {
    backgroundColor: `${COLORS.accent}15`, borderBottomWidth: 1, borderBottomColor: COLORS.border,
    padding: 24, alignItems: 'center',
  },
  welcomeTitle: { color: COLORS.textPrimary, fontSize: 22, fontWeight: '800', marginTop: 12, marginBottom: 4 },
  welcomeText: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center' },
  section: {
    padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  sectionTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 4 },
  sectionSubtitle: { color: COLORS.textSecondary, fontSize: 12, marginBottom: 12 },
  label: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600', marginBottom: 8, marginTop: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  ipRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12, color: COLORS.textPrimary, fontSize: 16,
  },
  saveButton: {
    backgroundColor: COLORS.accent, borderRadius: 8, paddingHorizontal: 20, justifyContent: 'center',
  },
  saveButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  testButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 8, paddingVertical: 12, marginTop: 12,
  },
  testButtonDisabled: { opacity: 0.6 },
  testButtonText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  errorText: { color: COLORS.red, fontSize: 12, marginTop: 8 },
  intervalRow: { flexDirection: 'row', gap: 10 },
  intervalButton: {
    flex: 1, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 8, paddingVertical: 14, alignItems: 'center',
  },
  intervalButtonActive: { backgroundColor: `${COLORS.accent}20`, borderColor: COLORS.accent },
  intervalText: { color: COLORS.textSecondary, fontSize: 16, fontWeight: '600' },
  intervalTextActive: { color: COLORS.accent },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  toggleLabel: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '500' },
  toggleSubtext: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  infoText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '500', marginTop: 8 },
  infoSubtext: { color: COLORS.textSecondary, fontSize: 12, marginTop: 4 },
});
