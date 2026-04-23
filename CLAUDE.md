# CLAUDE.md — IoT Patient Monitor: Android App (React Native)

## Project Context

This app is the mobile equivalent of the ESP32 #2 web dashboard described in **Section 4.4** of the implementation plan. The ESP32 #2 (Analytics Hub) hosts a `/data` endpoint that returns up to 720 JSON data points (6 hours of history, one point every 30 seconds). The Android app connects to this endpoint over the hospital Wi-Fi or the ESP32 AP, polls it every 30 seconds, and renders the monitoring dashboard.

The hardware backend is already defined — do not modify any hardware or firmware specs. Your job is the Android app only.

---

## Tech Stack

- **Expo managed workflow** (via `npx create-expo-app`, TypeScript template)
- **Target platform**: Android (primary). Expo managed means iOS works for free too, but Android is the focus.
- **Language**: TypeScript
- **Dev workflow**: Expo Go on a physical Android device or emulator -- no Android Studio or SDK setup needed during development
- **APK build**: EAS Build (`eas build --platform android --profile preview`) -- builds in the cloud, outputs a downloadable APK. No local Gradle or JDK required.
- **Key libraries** (install these, do not substitute):
  - `react-native-gifted-charts` for time-series charts (Expo Go compatible, no native modules)
  - `@react-navigation/native` + `@react-navigation/bottom-tabs` for navigation
  - `@expo/vector-icons` for icons (built into Expo, do NOT use `react-native-vector-icons`)
  - `axios` for HTTP polling
  - `@react-native-async-storage/async-storage` for persisting the ESP32 IP config
  - `expo-haptics` for vibration alerts (use this instead of the bare `Vibration` API)

---

## Data Source

The ESP32 #2 exposes:

```
GET http://<ESP32_IP>/data
```

Response is a JSON array of up to 720 objects. Each object is a feature vector:

```json
{
  "ts": 1712345678,
  "hr": 72,
  "rmssd": 38.4,
  "sdnn": 52.1,
  "qtc": 435,
  "spo2_mean": 97.2,
  "spo2_var": 0.8,
  "temp": 37.12,
  "temp_delta": 0.15,
  "movement_rms": 0.08,
  "gsr_tonic": 3.2,
  "gsr_spikes": 2,
  "lead_off": false,
  "stability_score": 74,
  "alert_state": "GREEN"
}
```

The `stability_score` (0-100) and `alert_state` ("GREEN" / "YELLOW" / "RED") are computed on the ESP32 #2 by the coherence model. Do not recompute them in the app — just display them.

The app must also handle the ESP32 exposing a `/events` endpoint:

```
GET http://<ESP32_IP>/events
```

Returns a JSON array of alert transition events. The ESP32 logs these to `/events.log` on SPIFFS in CSV format and the endpoint serializes them as JSON. Field names match the SPIFFS schema exactly:

```json
[
  {
    "ts": 1712345000,
    "event": "GREEN→YELLOW",
    "score_before": 72,
    "score_after": 61,
    "trigger_reason": "Score dropped 11 pts in 10 min"
  }
]
```

Note: there is no `duration_sec` field -- duration must be computed in the app by diffing consecutive event timestamps.

---

## App Structure

```
src/
  screens/
    DashboardScreen.tsx      — main overview with current vitals + alert badge
    TrendsScreen.tsx         — 4 time-series charts (6-hour view)
    EventLogScreen.tsx       — scrollable alert events table
    SettingsScreen.tsx       — ESP32 IP input + polling interval config
  components/
    AlertBadge.tsx           — GREEN / YELLOW / RED colored badge
    VitalCard.tsx            — individual metric display card
    StabilityBar.tsx         — horizontal progress bar for score 0-100
    ChartPanel.tsx           — wrapper around react-native-gifted-charts charts
  hooks/
    usePolling.ts            — polling logic with 30s interval + error handling
  services/
    api.ts                   — axios calls to /data and /events
  utils/
    formatters.ts            — timestamp formatting, unit labels
  constants/
    colors.ts                — alert color scheme
    thresholds.ts            — GREEN >= 70, YELLOW 50-69, RED < 50
```

---

## Screen Specifications

### DashboardScreen

The main screen. Shows:

- **Alert badge** at the top (full-width colored banner): GREEN / YELLOW / RED
  - GREEN: `#2ecc71` background, white text "STABLE"
  - YELLOW: `#f39c12` background, white text "EARLY WARNING"
  - RED: `#e74c3c` background, white text "DELIRIUM ALERT" + flashing animation (use `Animated.loop`)
- **Patient header row**: "Last updated: HH:MM:SS" on the right. On the left: battery % (from a `battery_pct` field if present in the `/data` response, otherwise omit). Show "SENSOR TIMEOUT" warning (yellow) if the latest `ts` is more than 90 seconds old, otherwise "Sensor OK".
- **Vital cards grid** (2 columns):
  - HR: `{hr} bpm`
  - SpO2: `{spo2_mean}%`
  - Temp: `{temp}°C`
  - HRV (RMSSD): `{rmssd} ms`
  - QTc: `{qtc} ms`
  - Movement: `{movement_rms} g`
- **Stability score panel**: large number display (`{stability_score}/100`) + horizontal colored bar (StabilityBar component)
  - Bar fill color: match alert state color
  - Bar zones: 0-50 red, 50-70 yellow, 70-100 green
- **Trend sparklines** (mini, not interactive): last 30 minutes of stability score as a small line chart under the score number

### TrendsScreen

Four Chart.js-equivalent charts (use `react-native-gifted-charts` LineChart):

1. **Stability Score** — X: last 6 hours, Y: 0-100. Three colored zone fills: green (70-100), yellow (50-70), red (0-50). Implement zones as three stacked colored background strips behind the line. Plot `stability_score` over time. Current score shown as a large number above the chart.

2. **HR & HRV** — dual line chart. HR (`hr`) left axis, RMSSD (`rmssd`) right axis. If the library doesn't support dual Y axes, normalize both to 0-100 and label clearly. Overlay dots at any data point where the ESP32 flagged `lead_off: true` -- render these as hollow red circles to indicate R-peak artifact windows.

3. **SpO2 Variance** — plot `spo2_mean` as the main line with a shaded band of ±`spo2_var` around it. Any data point where `spo2_var > 1.5` must be highlighted: use a filled red dot and a vertical red tick at the bottom of the chart. These are the "instability windows" per section 5.2.

4. **Temperature** — plot raw `temp` over time as the primary line. Overlay `temp_delta` (deviation from the circadian cosine fit computed on-device) as a secondary dashed line. Color individual `temp` points red where `Math.abs(temp_delta) > 0.3` to indicate circadian disruption.

All charts must:
- Show X axis as HH:MM labels, not Unix timestamps
- Show the most recent data point on the right
- If fewer than 6 hours of data exist, scale the X axis to the available window
- Have a title label above each chart

### EventLogScreen

Scrollable FlatList of alert events from `/events`. The ESP32 stores these in `/events.log` on SPIFFS (CSV format, rotated when it exceeds 50KB -- oldest 20% of entries get dropped). The app should handle receiving a partial history gracefully and not assume a complete record exists.

Each row shows:
- Time (formatted as HH:MM:SS)
- Event type (e.g., "GREEN→YELLOW")
- Score before and after
- Trigger reason text (`trigger_reason`)
- Duration: compute from diff between this event's `ts` and the next event's `ts` (or "ongoing" if it's the latest). Format as "Xm Ys".

Row background: match the destination state color (yellow row for YELLOW events, red for RED).

### SettingsScreen

- Text input for ESP32 IP address (e.g., `192.168.4.1`). Persist with AsyncStorage.
- Picker / slider for polling interval: 15s / 30s / 60s (default 30s)
- Toggle for "Sound alerts" (vibration on RED state using `react-native` `Vibration` API)
- "Test Connection" button that fires a one-off GET to `/data` and shows "Connected" or the error message

---

## Polling Logic (`usePolling.ts`)

```ts
// Behavior spec — implement this yourself in clean TypeScript

- On mount: immediately fetch /data and /events
- Set up an interval timer at the configured polling interval (default 30s)
- On each tick: fetch /data, update state
- Every 5th tick (2.5 min): also fetch /events
- If fetch fails: increment errorCount. After 3 consecutive failures, set connectionStatus = "TIMEOUT"
- On success: reset errorCount, set connectionStatus = "OK"
- On unmount: clear interval
- Expose: { data, events, connectionStatus, lastUpdated, isLoading, error }
```

---

## Alert Behavior

- When `alert_state` changes from GREEN to YELLOW or RED, trigger `expo-haptics: Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning) for YELLOW, Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error) for RED` if sound alerts are enabled
- When `alert_state` is RED, animate the alert banner with a slow pulse using `Animated.loop(Animated.sequence([...]))`
- Do not trigger repeated vibrations on the same alert state — only on state transitions

---

## Colors and Theming (`constants/colors.ts`)

```ts
export const COLORS = {
  green: '#2ecc71',
  yellow: '#f39c12',
  red: '#e74c3c',
  background: '#0d1117',
  surface: '#161b22',
  textPrimary: '#e6edf3',
  textSecondary: '#8b949e',
  border: '#30363d',
  accent: '#58a6ff',
}
```

The app uses a dark theme throughout. No light mode needed.

---

## Error States to Handle

- ESP32 unreachable: show a full-screen "Cannot reach device" card with the configured IP and a "Retry" button
- `/data` returns empty array: show "Waiting for sensor data..." on DashboardScreen
- Individual field is `null` or `NaN`: display `--` instead of the value, do not crash
- `lead_off: true` on the latest data point: show a yellow banner "ECG leads disconnected" on DashboardScreen

---

## Do Not

- Do not recompute `stability_score` or `alert_state` in the app — trust the ESP32
- Use Expo managed workflow only -- do not eject to bare workflow
- Do not add authentication — the hospital network is trusted
- Do not use Redux or any global state library — React context + local state is enough
- Do not add iOS-specific code paths
- Do not use any paid or proprietary charting library

---

## Entry Point and Navigation

Bottom tab navigator with 4 tabs:
1. Dashboard (home icon)
2. Trends (chart icon)
3. Events (bell icon)
4. Settings (gear icon)

On first launch (no IP saved in AsyncStorage), navigate directly to SettingsScreen and prompt the user to enter the ESP32 IP before showing anything else.

---

## Testing Notes

To test without hardware, create a `mockServer.js` script in the repo root that runs a local Express server on port 3000 serving synthetic `/data` and `/events` responses. The app should work against `http://10.0.2.2:3000` (Android emulator localhost) or your Mac's LAN IP when testing on a physical device via Expo Go (e.g. `http://192.168.x.x:3000`) when in dev mode.

Document this in the README.

---

## Deliverables

1. Complete Expo managed workflow project (TypeScript template)
2. `README.md` with: setup steps, how to build the APK via EAS Build, how to point the app at the ESP32, how to run the mock server for dev testing
3. No placeholder screens — all 4 screens must be functional

Start with `DashboardScreen` and `usePolling.ts`. Get live data flowing before building charts.