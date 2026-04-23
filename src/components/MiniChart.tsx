import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Line, Rect, Text as SvgText, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../constants/colors';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface DataPoint {
  value: number;
  label?: string;
  dotColor?: string;
}

interface MiniChartProps {
  data: DataPoint[];
  data2?: DataPoint[];
  color?: string;
  color2?: string;
  height?: number;
  width?: number;
  minY?: number;
  maxY?: number;
  showArea?: boolean;
  areaColor?: string;
  title?: string;
  currentValue?: string;
  currentValueColor?: string;
  zones?: Array<{ min: number; max: number; color: string }>;
}

const PAD_LEFT = 36;
const PAD_RIGHT = 10;
const PAD_TOP = 8;
const PAD_BOTTOM = 28;

function normalise(val: number, min: number, max: number, height: number): number {
  if (max === min) return height / 2;
  return PAD_TOP + (height - PAD_TOP - PAD_BOTTOM) * (1 - (val - min) / (max - min));
}

function xPos(i: number, total: number, width: number): number {
  if (total <= 1) return PAD_LEFT + (width - PAD_LEFT - PAD_RIGHT) / 2;
  return PAD_LEFT + ((width - PAD_LEFT - PAD_RIGHT) * i) / (total - 1);
}

export default function MiniChart({
  data,
  data2,
  color = COLORS.accent,
  color2 = COLORS.green,
  height = 200,
  width = SCREEN_WIDTH - 64,
  minY,
  maxY,
  showArea = false,
  areaColor,
  title,
  currentValue,
  currentValueColor,
  zones,
}: MiniChartProps) {
  const chartHeight = height;

  const values = data.map(d => d.value);
  const allValues = data2 ? [...values, ...data2.map(d => d.value)] : values;

  const computedMin = minY !== undefined ? minY : Math.min(...allValues);
  const computedMax = maxY !== undefined ? maxY : Math.max(...allValues);
  const safeMin = computedMin === computedMax ? computedMin - 1 : computedMin;
  const safeMax = computedMin === computedMax ? computedMax + 1 : computedMax;

  const points = useMemo(() => data.map((d, i) => ({
    x: xPos(i, data.length, width),
    y: normalise(d.value, safeMin, safeMax, chartHeight),
    dot: d.dotColor,
    label: d.label,
  })), [data, width, safeMin, safeMax, chartHeight]);

  const points2 = useMemo(() => data2?.map((d, i) => ({
    x: xPos(i, data2.length, width),
    y: normalise(d.value, safeMin, safeMax, chartHeight),
  })), [data2, width, safeMin, safeMax, chartHeight]);

  const polyline1 = points.map(p => `${p.x},${p.y}`).join(' ');
  const polyline2 = points2?.map(p => `${p.x},${p.y}`).join(' ');

  // Area path: close down to bottom
  const areaPath = points.length > 1
    ? `${points[0].x},${chartHeight - PAD_BOTTOM} ` + polyline1 + ` ${points[points.length - 1].x},${chartHeight - PAD_BOTTOM}`
    : '';

  // Y-axis labels (5 ticks)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(t => ({
    val: safeMin + t * (safeMax - safeMin),
    y: normalise(safeMin + t * (safeMax - safeMin), safeMin, safeMax, chartHeight),
  }));

  // X-axis labels (at most 6)
  const labelStep = Math.max(1, Math.floor(points.length / 6));
  const xLabels = points.filter((_, i) => i % labelStep === 0 || i === points.length - 1);

  const innerH = chartHeight - PAD_TOP - PAD_BOTTOM;
  const innerW = width - PAD_LEFT - PAD_RIGHT;

  return (
    <View>
      {(title || currentValue) && (
        <View style={styles.header}>
          {title ? <Text style={styles.title}>{title}</Text> : <View />}
          {currentValue && (
            <Text style={[styles.currentValue, currentValueColor ? { color: currentValueColor } : {}]}>
              {currentValue}
            </Text>
          )}
        </View>
      )}
      <Svg width={width} height={chartHeight}>
        {/* Zone backgrounds */}
        {zones?.map((zone, zi) => {
          const y1 = normalise(zone.max, safeMin, safeMax, chartHeight);
          const y2 = normalise(zone.min, safeMin, safeMax, chartHeight);
          return (
            <Rect
              key={zi}
              x={PAD_LEFT}
              y={y1}
              width={innerW}
              height={Math.max(0, y2 - y1)}
              fill={zone.color}
              opacity={0.15}
            />
          );
        })}

        {/* Grid lines */}
        {yTicks.map((tick, i) => (
          <Line
            key={i}
            x1={PAD_LEFT}
            y1={tick.y}
            x2={width - PAD_RIGHT}
            y2={tick.y}
            stroke={COLORS.border}
            strokeWidth={0.5}
            strokeDasharray="4,4"
          />
        ))}

        {/* Y axis labels */}
        {yTicks.map((tick, i) => (
          <SvgText
            key={i}
            x={PAD_LEFT - 4}
            y={tick.y + 4}
            fontSize={8}
            fill={COLORS.textSecondary}
            textAnchor="end"
          >
            {tick.val % 1 === 0 ? tick.val.toFixed(0) : tick.val.toFixed(1)}
          </SvgText>
        ))}

        {/* X axis labels */}
        {xLabels.map((p, i) => p.label ? (
          <SvgText
            key={i}
            x={p.x}
            y={chartHeight - 4}
            fontSize={8}
            fill={COLORS.textSecondary}
            textAnchor="middle"
          >
            {p.label}
          </SvgText>
        ) : null)}

        {/* Area fill (data1) */}
        {showArea && areaPath && (
          <>
            <Defs>
              <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={areaColor || color} stopOpacity={0.3} />
                <Stop offset="1" stopColor={areaColor || color} stopOpacity={0.02} />
              </LinearGradient>
            </Defs>
            <Polyline
              points={areaPath}
              fill="url(#areaGrad)"
              stroke="none"
            />
          </>
        )}

        {/* Line 2 (dashed) */}
        {polyline2 && (
          <Polyline
            points={polyline2}
            fill="none"
            stroke={color2}
            strokeWidth={1.5}
            strokeDasharray="5,3"
          />
        )}

        {/* Line 1 */}
        {polyline1 && (
          <Polyline
            points={polyline1}
            fill="none"
            stroke={color}
            strokeWidth={2}
          />
        )}

        {/* Data point dots */}
        {points.map((p, i) => (
          p.dot ? (
            <Circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={3}
              fill={p.dot}
              stroke="#fff"
              strokeWidth={0.5}
            />
          ) : null
        ))}

        {/* Axes */}
        <Line x1={PAD_LEFT} y1={PAD_TOP} x2={PAD_LEFT} y2={chartHeight - PAD_BOTTOM} stroke={COLORS.border} strokeWidth={1} />
        <Line x1={PAD_LEFT} y1={chartHeight - PAD_BOTTOM} x2={width - PAD_RIGHT} y2={chartHeight - PAD_BOTTOM} stroke={COLORS.border} strokeWidth={1} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  currentValue: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.accent,
  },
});
