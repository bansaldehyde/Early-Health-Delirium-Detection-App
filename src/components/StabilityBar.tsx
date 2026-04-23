import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

interface StabilityBarProps {
  score: number;
  alertState: 'GREEN' | 'YELLOW' | 'RED';
}

export default function StabilityBar({ score, alertState }: StabilityBarProps) {
  const clampedScore = Math.max(0, Math.min(100, score));

  const fillColor =
    alertState === 'RED'
      ? COLORS.red
      : alertState === 'YELLOW'
      ? COLORS.yellow
      : COLORS.green;

  return (
    <View style={styles.container}>
      {/* Zone labels */}
      <View style={styles.zoneLabels}>
        <Text style={[styles.zoneText, { color: COLORS.red }]}>0</Text>
        <Text style={[styles.zoneText, { color: COLORS.red }]}>Critical</Text>
        <Text style={[styles.zoneText, { color: COLORS.yellow }]}>Warning</Text>
        <Text style={[styles.zoneText, { color: COLORS.green }]}>Stable</Text>
        <Text style={[styles.zoneText, { color: COLORS.green }]}>100</Text>
      </View>

      {/* Background zones */}
      <View style={styles.barBackground}>
        <View style={[styles.zone, { flex: 50, backgroundColor: `${COLORS.red}30` }]} />
        <View style={[styles.zone, { flex: 20, backgroundColor: `${COLORS.yellow}30` }]} />
        <View style={[styles.zone, { flex: 30, backgroundColor: `${COLORS.green}30` }]} />

        {/* Fill */}
        <View
          style={[
            styles.fill,
            {
              width: `${clampedScore}%`,
              backgroundColor: fillColor,
            },
          ]}
        />

        {/* Marker */}
        <View style={[styles.marker, { left: `${clampedScore}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
  },
  zoneLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  zoneText: {
    fontSize: 10,
    fontWeight: '600',
  },
  barBackground: {
    height: 14,
    borderRadius: 7,
    flexDirection: 'row',
    overflow: 'hidden',
    position: 'relative',
  },
  zone: {
    height: '100%',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 7,
    opacity: 0.85,
  },
  marker: {
    position: 'absolute',
    top: -2,
    width: 4,
    height: 18,
    backgroundColor: '#fff',
    borderRadius: 2,
    marginLeft: -2,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 2,
  },
});
