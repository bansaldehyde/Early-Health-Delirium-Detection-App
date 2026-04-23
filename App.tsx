import React, { useState, useEffect, useRef } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import DashboardScreen from './src/screens/DashboardScreen';
import TrendsScreen from './src/screens/TrendsScreen';
import EventLogScreen from './src/screens/EventLogScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { usePolling } from './src/hooks/usePolling';
import { COLORS } from './src/constants/colors';
import { DEFAULT_POLLING_INTERVAL } from './src/constants/thresholds';

const Tab = createBottomTabNavigator();

export default function App() {
  const [ipAddress, setIpAddress] = useState<string>('');
  const [pollingInterval, setPollingInterval] = useState(DEFAULT_POLLING_INTERVAL);
  const [isFirstLaunch, setIsFirstLaunch] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Load saved settings from AsyncStorage
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const savedIp = await AsyncStorage.getItem('espIpAddress');
        const savedInterval = await AsyncStorage.getItem('pollingInterval');

        if (savedIp) {
          setIpAddress(savedIp);
        } else {
          setIsFirstLaunch(true);
        }

        if (savedInterval) {
          setPollingInterval(parseInt(savedInterval, 10));
        }
      } catch (e) {
        console.error('Failed to load settings:', e);
      }
      setSettingsLoaded(true);
    };

    loadSettings();
  }, []);

  // Build base URL from IP
  const baseUrl = ipAddress
    ? ipAddress.startsWith('http')
      ? ipAddress
      : `http://${ipAddress}`
    : null;

  // Polling hook
  const {
    data,
    events,
    connectionStatus,
    lastUpdated,
    isLoading,
    error,
    retry,
    prevAlertStateRef,
  } = usePolling(baseUrl, pollingInterval * 1000);

  if (!settingsLoaded) {
    return null; // Wait for settings to load
  }

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <NavigationContainer
        theme={{
          dark: true,
          colors: {
            primary: COLORS.accent,
            background: COLORS.background,
            card: COLORS.surface,
            text: COLORS.textPrimary,
            border: COLORS.border,
            notification: COLORS.red,
          },
          fonts: {
            regular: { fontFamily: 'System', fontWeight: '400' },
            medium: { fontFamily: 'System', fontWeight: '500' },
            bold: { fontFamily: 'System', fontWeight: '700' },
            heavy: { fontFamily: 'System', fontWeight: '800' },
          },
        }}
      >
        <Tab.Navigator
          initialRouteName={isFirstLaunch ? 'Settings' : 'Dashboard'}
          screenOptions={{
            tabBarStyle: {
              backgroundColor: COLORS.surface,
              borderTopColor: COLORS.border,
              borderTopWidth: 1,
              height: 60,
              paddingBottom: 8,
              paddingTop: 4,
            },
            tabBarActiveTintColor: COLORS.accent,
            tabBarInactiveTintColor: COLORS.textSecondary,
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: '600',
            },
            headerStyle: {
              backgroundColor: COLORS.surface,
              borderBottomColor: COLORS.border,
              borderBottomWidth: 1,
              elevation: 0,
              shadowOpacity: 0,
            },
            headerTintColor: COLORS.textPrimary,
            headerTitleStyle: {
              fontWeight: '700',
              fontSize: 18,
            },
          }}
        >
          <Tab.Screen
            name="Dashboard"
            options={{
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />
              ),
              headerTitle: 'Patient Monitor',
            }}
          >
            {() => (
              <DashboardScreen
                data={data}
                connectionStatus={connectionStatus}
                lastUpdated={lastUpdated}
                isLoading={isLoading}
                error={error}
                retry={retry}
                prevAlertStateRef={prevAlertStateRef}
              />
            )}
          </Tab.Screen>

          <Tab.Screen
            name="Trends"
            options={{
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="chart-line" size={size} color={color} />
              ),
            }}
          >
            {() => <TrendsScreen data={data} />}
          </Tab.Screen>

          <Tab.Screen
            name="Events"
            options={{
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="bell-outline" size={size} color={color} />
              ),
              tabBarBadge: events.length > 0 ? events.length : undefined,
              tabBarBadgeStyle: {
                backgroundColor: COLORS.red,
                color: '#fff',
                fontSize: 10,
              },
            }}
          >
            {() => <EventLogScreen events={events} />}
          </Tab.Screen>

          <Tab.Screen
            name="Settings"
            options={{
              tabBarIcon: ({ color, size }) => (
                <MaterialCommunityIcons name="cog" size={size} color={color} />
              ),
            }}
          >
            {() => (
              <SettingsScreen
                ipAddress={ipAddress}
                setIpAddress={setIpAddress}
                pollingInterval={pollingInterval}
                setPollingInterval={setPollingInterval}
                isFirstLaunch={isFirstLaunch}
              />
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
    </>
  );
}
