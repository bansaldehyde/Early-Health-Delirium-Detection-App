import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { COLORS, ALERT_COLORS } from '../constants/colors';
import { formatTime, formatDuration, getDestinationState } from '../utils/formatters';
import { AlertEvent } from '../services/api';

interface EventLogScreenProps {
  events: AlertEvent[];
}

export default function EventLogScreen({ events }: EventLogScreenProps) {
  if (events.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>📋</Text>
        <Text style={styles.emptyText}>No alert events recorded</Text>
        <Text style={styles.emptySubtext}>
          Events will appear here when the patient's stability score changes alert levels
        </Text>
      </View>
    );
  }

  // Sort events by timestamp descending (newest first)
  const sortedEvents = [...events].sort((a, b) => b.ts - a.ts);

  const renderEvent = ({ item, index }: { item: AlertEvent; index: number }) => {
    const destState = getDestinationState(item.event);
    const bgColor = ALERT_COLORS[destState] || COLORS.surface;

    // Compute duration: diff between this event and the next (chronologically)
    // Since sorted descending, "next chronologically" is the previous item in our sorted array
    let durationText = 'ongoing';
    if (index > 0) {
      const nextEvent = sortedEvents[index - 1];
      const durationSec = nextEvent.ts - item.ts;
      if (durationSec > 0) {
        durationText = formatDuration(durationSec);
      }
    }

    return (
      <View style={[styles.eventRow, { backgroundColor: `${bgColor}20`, borderLeftColor: bgColor }]}>
        <View style={styles.eventHeader}>
          <Text style={styles.eventTime}>{formatTime(item.ts)}</Text>
          <View style={[styles.eventBadge, { backgroundColor: `${bgColor}40` }]}>
            <Text style={[styles.eventType, { color: bgColor }]}>{item.event}</Text>
          </View>
        </View>

        <View style={styles.scoreRow}>
          <Text style={styles.scoreLabel}>Score: </Text>
          <Text style={styles.scoreValue}>{item.score_before}</Text>
          <Text style={styles.scoreArrow}> → </Text>
          <Text style={[styles.scoreValue, { color: bgColor }]}>{item.score_after}</Text>
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>⏱ {durationText}</Text>
          </View>
        </View>

        <Text style={styles.reason}>{item.trigger_reason}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>Alert Events</Text>
        <Text style={styles.headerCount}>{events.length} events</Text>
      </View>
      <FlatList
        data={sortedEvents}
        renderItem={renderEvent}
        keyExtractor={(item, index) => `${item.ts}-${index}`}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  emptyContainer: {
    flex: 1, backgroundColor: COLORS.background,
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptySubtext: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center' },
  headerBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '700' },
  headerCount: { color: COLORS.textSecondary, fontSize: 13 },
  listContent: { padding: 16, paddingBottom: 32 },
  eventRow: {
    borderRadius: 10, padding: 14, marginBottom: 10,
    borderLeftWidth: 4, borderWidth: 1, borderColor: COLORS.border,
  },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  eventTime: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  eventBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  eventType: { fontSize: 12, fontWeight: '700' },
  scoreRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  scoreLabel: { color: COLORS.textSecondary, fontSize: 13 },
  scoreValue: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700' },
  scoreArrow: { color: COLORS.textSecondary, fontSize: 13 },
  durationBadge: {
    marginLeft: 'auto', backgroundColor: `${COLORS.accent}20`,
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8,
  },
  durationText: { color: COLORS.accent, fontSize: 11, fontWeight: '600' },
  reason: { color: COLORS.textSecondary, fontSize: 12, fontStyle: 'italic' },
});
