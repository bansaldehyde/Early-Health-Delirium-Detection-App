import React from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { COLORS, ALERT_COLORS } from '../constants/colors';
import { formatTimeShort, safeValue } from '../utils/formatters';
import { DataPoint } from '../services/api';
import MiniChart from '../components/MiniChart';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_WIDTH = SCREEN_WIDTH - 64;

interface TrendsScreenProps {
  data: DataPoint[];
}

function sampleData(arr: DataPoint[], max: number = 60): DataPoint[] {
  if (arr.length <= max) return arr;
  const step = Math.ceil(arr.length / max);
  return arr.filter((_, i) => i % step === 0);
}

export default function TrendsScreen({ data }: TrendsScreenProps) {
  if (data.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No data available for charts</Text>
      </View>
    );
  }

  const sampled = sampleData(data);
  const labelInt = Math.max(1, Math.floor(sampled.length / 6));
  const latest = data[data.length - 1];

  // 1. Stability Score data
  const stabilityData = sampled.map((d, i) => ({
    value: d.stability_score ?? 0,
    label: i % labelInt === 0 ? formatTimeShort(d.ts) : undefined,
    dotColor: (d.stability_score ?? 0) >= 70 ? COLORS.green : (d.stability_score ?? 0) >= 50 ? COLORS.yellow : COLORS.red,
  }));

  // 2. HR & HRV
  const hrData = sampled.map((d, i) => ({
    value: d.hr ?? 0,
    label: i % labelInt === 0 ? formatTimeShort(d.ts) : undefined,
    dotColor: d.lead_off ? COLORS.red : undefined,
  }));
  const rmssdData = sampled.map(d => ({ value: d.rmssd ?? 0 }));

  // 3. SpO2 Variance
  const spo2Data = sampled.map((d, i) => ({
    value: d.spo2_mean ?? 0,
    label: i % labelInt === 0 ? formatTimeShort(d.ts) : undefined,
    dotColor: (d.spo2_var ?? 0) > 1.5 ? COLORS.red : undefined,
  }));
  const spo2Upper = sampled.map(d => ({ value: (d.spo2_mean ?? 0) + (d.spo2_var ?? 0) }));

  // 4. Temperature
  const tempData = sampled.map((d, i) => ({
    value: d.temp ?? 0,
    label: i % labelInt === 0 ? formatTimeShort(d.ts) : undefined,
    dotColor: Math.abs(d.temp_delta ?? 0) > 0.3 ? COLORS.red : undefined,
  }));
  const tempDeltaData = sampled.map(d => ({ value: (d.temp ?? 37) + (d.temp_delta ?? 0) }));

  const stabilityZones = [
    { min: 70, max: 100, color: COLORS.green },
    { min: 50, max: 70, color: COLORS.yellow },
    { min: 0, max: 50, color: COLORS.red },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

      {/* Chart 1: Stability Score */}
      <View style={styles.chartCard}>
        <MiniChart
          data={stabilityData}
          color={ALERT_COLORS[latest?.alert_state] || COLORS.accent}
          width={CHART_WIDTH}
          height={200}
          minY={0}
          maxY={100}
          showArea={true}
          areaColor={ALERT_COLORS[latest?.alert_state] || COLORS.accent}
          zones={stabilityZones}
          title="Stability Score"
          currentValue={safeValue(latest?.stability_score, 0)}
          currentValueColor={ALERT_COLORS[latest?.alert_state] || COLORS.accent}
        />
        <View style={styles.legend}>
          <LegendDot color={COLORS.green} label="Stable (70-100)" />
          <LegendDot color={COLORS.yellow} label="Warning (50-69)" />
          <LegendDot color={COLORS.red} label="Critical (0-49)" />
        </View>
      </View>

      {/* Chart 2: HR & HRV */}
      <View style={styles.chartCard}>
        <MiniChart
          data={hrData}
          data2={rmssdData}
          color={COLORS.accent}
          color2={COLORS.green}
          width={CHART_WIDTH}
          height={200}
          title="HR & HRV (RMSSD)"
        />
        <View style={styles.legend}>
          <LegendLine color={COLORS.accent} label="HR (bpm)" />
          <LegendLine color={COLORS.green} label="RMSSD (ms) — dashed" />
          <LegendDot color={COLORS.red} label="Lead-off artifact" />
        </View>
      </View>

      {/* Chart 3: SpO2 Variance */}
      <View style={styles.chartCard}>
        <MiniChart
          data={spo2Data}
          data2={spo2Upper}
          color={COLORS.accent}
          color2={`${COLORS.accent}80`}
          width={CHART_WIDTH}
          height={200}
          showArea={true}
          areaColor={COLORS.accent}
          title="SpO2 Variance"
        />
        <View style={styles.legend}>
          <LegendLine color={COLORS.accent} label="SpO2 Mean (%)" />
          <LegendLine color={`${COLORS.accent}80`} label="Upper band (+var)" />
          <LegendDot color={COLORS.red} label="Variance > 1.5" />
        </View>
      </View>

      {/* Chart 4: Temperature */}
      <View style={styles.chartCard}>
        <MiniChart
          data={tempData}
          data2={tempDeltaData}
          color={COLORS.accent}
          color2={COLORS.yellow}
          width={CHART_WIDTH}
          height={200}
          title="Temperature"
        />
        <View style={styles.legend}>
          <LegendLine color={COLORS.accent} label="Temp (°C)" />
          <LegendLine color={COLORS.yellow} label="Temp + Delta — dashed" />
          <LegendDot color={COLORS.red} label="|Δ| > 0.3 (circadian)" />
        </View>
      </View>

    </ScrollView>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function LegendLine({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.line, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingVertical: 12, paddingBottom: 32 },
  emptyContainer: { flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: COLORS.textSecondary, fontSize: 16 },
  chartCard: {
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 16,
    marginHorizontal: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border,
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  line: { width: 16, height: 3, borderRadius: 1.5 },
  legendText: { color: COLORS.textSecondary, fontSize: 10 },
});
