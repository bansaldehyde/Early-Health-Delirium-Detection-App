# IoT Patient Monitor — Advanced Health Monitoring Delirium System

A React Native (Expo) mobile application that connects to an ESP32 Analytics Hub to display real-time patient vitals and delirium risk monitoring.

## Features

- **Dashboard**: Real-time vital signs display with color-coded alert system (GREEN/YELLOW/RED)
- **Trends**: 4 interactive time-series charts covering stability score, HR/HRV, SpO2 variance, and temperature
- **Event Log**: Scrollable history of alert state transitions with computed durations
- **Settings**: ESP32 IP configuration, polling interval selection, haptic alert toggle

## Tech Stack

- **Expo** managed workflow (TypeScript)
- **React Navigation** (bottom tabs)
- **react-native-gifted-charts** for charting
- **axios** for HTTP polling
- **expo-haptics** for alert vibrations
- **AsyncStorage** for persistent settings

## Prerequisites

- **Node.js** 18+ and npm
- **Expo CLI**: `npm install -g expo-cli` (or use `npx expo`)
- **Expo Go** app on your Android device (from Google Play Store)

## Setup

```bash
# 1. Clone/download the project
cd iot_project_app

# 2. Install dependencies
npm install

# 3. Start the Expo dev server
npx expo start
```

Scan the QR code with Expo Go on your Android device.

## Running the Mock Server (Development)

For testing without physical ESP32 hardware:

```bash
# Install express (dev dependency)
npm install express --save-dev

# Start the mock server
node mockServer.js
```

The mock server runs on port 3000 and serves:
- `GET /data` — 720 synthetic data points (6 hours of history)
- `GET /events` — alert transition events

### Connecting to the Mock Server

- **Android Emulator**: Set ESP32 IP to `10.0.2.2:3000` in Settings
- **Physical device (Expo Go)**: Find your Mac's LAN IP (`ifconfig | grep inet`) and set ESP32 IP to `<YOUR_IP>:3000` in Settings

## Pointing to a Real ESP32

1. Open the app → Settings tab
2. Enter the ESP32 Analytics Hub IP (e.g., `192.168.4.1`)
3. Tap "Save" → "Test Connection"
4. If successful, navigate to Dashboard to see live data

The ESP32 must expose:
- `GET http://<IP>/data` — JSON array of data points
- `GET http://<IP>/events` — JSON array of alert events

## Building an APK (EAS Build)

```bash
# 1. Install EAS CLI
npm install -g eas-cli

# 2. Login to Expo account
eas login

# 3. Configure EAS (first time only)
eas build:configure

# 4. Build a preview APK (cloud build, no local Android SDK needed)
eas build --platform android --profile preview
```

The APK download link will be provided after the cloud build completes (~5–10 minutes).

## Project Structure

```
src/
  screens/
    DashboardScreen.tsx      — main overview with current vitals + alert badge
    TrendsScreen.tsx          — 4 time-series charts (6-hour view)
    EventLogScreen.tsx        — scrollable alert events table
    SettingsScreen.tsx        — ESP32 IP input + polling interval config
  components/
    AlertBadge.tsx            — GREEN / YELLOW / RED colored badge
    VitalCard.tsx             — individual metric display card
    StabilityBar.tsx          — horizontal progress bar for score 0-100
    ChartPanel.tsx            — wrapper around react-native-gifted-charts
  hooks/
    usePolling.ts             — polling logic with 30s interval + error handling
  services/
    api.ts                    — axios calls to /data and /events
  utils/
    formatters.ts             — timestamp formatting, unit labels
  constants/
    colors.ts                 — alert color scheme (dark theme)
    thresholds.ts             — GREEN >= 70, YELLOW 50-69, RED < 50
```

## Alert States

| State  | Score Range | Color     | Label           |
|--------|------------|-----------|-----------------|
| GREEN  | 70–100     | `#2ecc71` | STABLE          |
| YELLOW | 50–69      | `#f39c12` | EARLY WARNING   |
| RED    | 0–49       | `#e74c3c` | DELIRIUM ALERT  |

## License

For academic/project use — IoT Health Monitoring System.
