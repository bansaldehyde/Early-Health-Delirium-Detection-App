import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';

const SPARKLINE_WIDTH = Dimensions.get('window').width - 80;
import { COLORS, ALERT_COLORS } from '../constants/colors';
import { SENSOR_TIMEOUT_SECONDS } from '../constants/thresholds';
import { formatTime, safeValue } from '../utils/formatters';
import { DataPoint } from '../services/api';
import AlertBadge from '../components/AlertBadge';
import VitalCard from '../components/VitalCard';
import StabilityBar from '../components/StabilityBar';
import MiniChart from '../components/MiniChart';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface DashboardScreenProps {
  data: DataPoint[];
  connectionStatus: string;
  lastUpdated: Date | null;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
  prevAlertStateRef: React.MutableRefObject<string | null>;
}

export default function DashboardScreen({
  data,
  connectionStatus,
  lastUpdated,
  isLoading,
  error,
  retry,
  prevAlertStateRef,
}: DashboardScreenProps) {
  const latest = data.length > 0 ? data[data.length - 1] : null;

  // Check sensor timeout
  const now = Math.floor(Date.now() / 1000);
  const sensorTimedOut = latest ? now - latest.ts > SENSOR_TIMEOUT_SECONDS : false;

  // Alert haptics on state transitions
  useEffect(() => {
    if (!latest) return;

    const currentState = latest.alert_state;
    const prevState = prevAlertStateRef.current;

    if (prevState !== null && prevState !== currentState) {
      // Check if haptic alerts are enabled
      AsyncStorage.getItem('soundAlerts').then(val => {
        const enabled = val !== 'false'; // default true
        if (enabled) {
          if (currentState === 'YELLOW') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          } else if (currentState === 'RED') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          }
        }
      });
    }

    prevAlertStateRef.current = currentState;
  }, [latest?.alert_state]);

  // Build sparkline data (last 30 minutes = last 60 data points at 30s intervals)
  const sparklineData = data.slice(-60).map((d, i) => ({
    value: d.stability_score ?? 0,
    label: i % 15 === 0 ? formatTime(d.ts).slice(0, 5) : '',
  }));

  if (connectionStatus === 'TIMEOUT') {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>📡</Text>
        <Text style={styles.errorTitle}>Cannot Reach Device</Text>
        <Text style={styles.errorText}>
          Failed to connect after 3 attempts
        </Text>
        <Text
          style={styles.retryButton}
          onPress={retry}
        >
          ↻ Retry Connection
        </Text>
      </View>
    );
  }

  if (isLoading && data.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.loadingText}>Connecting to ESP32...</Text>
      </View>
    );
  }

  if (!latest) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorIcon}>⏳</Text>
        <Text style={styles.loadingText}>Waiting for sensor data...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Alert Badge */}
      <AlertBadge alertState={latest.alert_state} />

      {/* Lead-off warning */}
      {latest.lead_off && (
        <View style={styles.leadOffBanner}>
          <Text style={styles.leadOffText}>⚠ ECG Leads Disconnected</Text>
        </View>
      )}

      {/* Patient Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          {latest.battery_pct !== undefined && (
            <Text style={styles.batteryText}>🔋 {latest.battery_pct}%</Text>
          )}
          <View
            style={[
              styles.statusDot,
              { backgroundColor: sensorTimedOut ? COLORS.yellow : COLORS.green },
            ]}
          />
          <Text
            style={[
              styles.statusText,
              { color: sensorTimedOut ? COLORS.yellow : COLORS.green },
            ]}
          >
            {sensorTimedOut ? 'SENSOR TIMEOUT' : 'Sensor OK'}
          </Text>
        </View>
        <Text style={styles.lastUpdated}>
          Last updated: {lastUpdated ? formatTime(Math.floor(lastUpdated.getTime() / 1000)) : '--'}
        </Text>
      </View>

      {/* Vital Cards Grid */}
      <View style={styles.cardGrid}>
        <View style={styles.cardRow}>
          <VitalCard
            title="Heart Rate"
            value={safeValue(latest.hr, 0, ' bpm')}
            icon="heart-pulse"
            iconColor={COLORS.red}
          />
          <VitalCard
            title="SpO2"
            value={safeValue(latest.spo2_mean, 1, '%')}
            icon="water-percent"
            iconColor={COLORS.accent}
          />
        </View>
        <View style={styles.cardRow}>
          <VitalCard
            title="Temperature"
            value={safeValue(latest.temp, 2, '°C')}
            icon="thermometer"
            iconColor={COLORS.yellow}
          />
          <VitalCard
            title="HRV (RMSSD)"
            value={safeValue(latest.rmssd, 1, ' ms')}
            icon="chart-timeline-variant"
            iconColor={COLORS.green}
          />
        </View>
        <View style={styles.cardRow}>
          <VitalCard
            title="QTc"
            value={safeValue(latest.qtc, 0, ' ms')}
            icon="pulse"
            iconColor="#c084fc"
          />
          <VitalCard
            title="Movement"
            value={safeValue(latest.movement_rms, 2, ' g')}
            icon="run"
            iconColor="#fb923c"
          />
        </View>
      </View>

      {/* Stability Score Panel */}
      <View style={styles.stabilityPanel}>
        <Text style={styles.stabilityLabel}>STABILITY SCORE</Text>
        <Text
          style={[
            styles.stabilityScore,
            { color: ALERT_COLORS[latest.alert_state] || COLORS.accent },
          ]}
        >
          {safeValue(latest.stability_score, 0)}
          <Text style={styles.stabilityMax}>/100</Text>
        </Text>
        <StabilityBar
          score={latest.stability_score ?? 0}
          alertState={latest.alert_state}
        />

        {/* Sparkline */}
        {sparklineData.length > 1 && (
          <View style={styles.sparklineContainer}>
            <Text style={styles.sparklineLabel}>Last 30 minutes</Text>
            <MiniChart
            data={sparklineData}
            minY={0}
            maxY={100}
            color={ALERT_COLORS[latest.alert_state] || COLORS.accent}
            showArea={true}
            areaColor={ALERT_COLORS[latest.alert_state] || COLORS.accent}
            height={80}
            width={SPARKLINE_WIDTH}
          />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentContainer: {
    paddingBottom: 24,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    color: COLORS.accent,
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 8,
    overflow: 'hidden',
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 16,
  },
  leadOffBanner: {
    backgroundColor: `${COLORS.yellow}25`,
    borderWidth: 1,
    borderColor: COLORS.yellow,
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  leadOffText: {
    color: COLORS.yellow,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  batteryText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginRight: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  lastUpdated: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  cardGrid: {
    marginHorizontal: 12,
    marginTop: 8,
  },
  cardRow: {
    flexDirection: 'row',
  },
  stabilityPanel: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stabilityLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  stabilityScore: {
    fontSize: 48,
    fontWeight: '800',
  },
  stabilityMax: {
    fontSize: 20,
    color: COLORS.textSecondary,
    fontWeight: '400',
  },
  sparklineContainer: {
    marginTop: 16,
  },
  sparklineLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginBottom: 4,
  },
});
