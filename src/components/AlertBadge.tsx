import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { ALERT_COLORS, ALERT_LABELS, COLORS } from '../constants/colors';

interface AlertBadgeProps {
  alertState: 'GREEN' | 'YELLOW' | 'RED';
}

export default function AlertBadge({ alertState }: AlertBadgeProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (alertState === 'RED') {
      animRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.4,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      animRef.current.start();
    } else {
      if (animRef.current) {
        animRef.current.stop();
        animRef.current = null;
      }
      pulseAnim.setValue(1);
    }

    return () => {
      if (animRef.current) {
        animRef.current.stop();
      }
    };
  }, [alertState]);

  const bgColor = ALERT_COLORS[alertState] || COLORS.green;
  const label = ALERT_LABELS[alertState] || 'UNKNOWN';

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: bgColor, opacity: alertState === 'RED' ? pulseAnim : 1 },
      ]}
    >
      <Text style={styles.text}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  text: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
