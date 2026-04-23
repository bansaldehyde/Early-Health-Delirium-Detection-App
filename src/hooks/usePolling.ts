import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchData, fetchEvents, DataPoint, AlertEvent } from '../services/api';
import { MAX_CONSECUTIVE_FAILURES, EVENTS_FETCH_INTERVAL } from '../constants/thresholds';

export type ConnectionStatus = 'OK' | 'TIMEOUT' | 'CONNECTING';

interface PollingState {
  data: DataPoint[];
  events: AlertEvent[];
  connectionStatus: ConnectionStatus;
  lastUpdated: Date | null;
  isLoading: boolean;
  error: string | null;
}

export function usePolling(baseUrl: string | null, intervalMs: number = 30000) {
  const [state, setState] = useState<PollingState>({
    data: [],
    events: [],
    connectionStatus: 'CONNECTING',
    lastUpdated: null,
    isLoading: true,
    error: null,
  });

  const errorCountRef = useRef(0);
  const tickCountRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevAlertStateRef = useRef<string | null>(null);

  const doFetch = useCallback(async (fetchEventsNow: boolean) => {
    if (!baseUrl) return;

    try {
      const dataResult = await fetchData(baseUrl);
      let eventsResult = state.events;

      if (fetchEventsNow) {
        eventsResult = await fetchEvents(baseUrl);
      }

      errorCountRef.current = 0;

      setState(prev => ({
        ...prev,
        data: dataResult,
        events: fetchEventsNow ? eventsResult : prev.events,
        connectionStatus: 'OK',
        lastUpdated: new Date(),
        isLoading: false,
        error: null,
      }));
    } catch (err: any) {
      errorCountRef.current += 1;
      const isTimeout = errorCountRef.current >= MAX_CONSECUTIVE_FAILURES;

      setState(prev => ({
        ...prev,
        connectionStatus: isTimeout ? 'TIMEOUT' : prev.connectionStatus,
        isLoading: false,
        error: err?.message || 'Connection failed',
      }));
    }
  }, [baseUrl]);

  // Initial fetch on mount or when baseUrl changes
  useEffect(() => {
    if (!baseUrl) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        connectionStatus: 'CONNECTING',
      }));
      return;
    }

    // Reset state
    errorCountRef.current = 0;
    tickCountRef.current = 0;
    setState(prev => ({
      ...prev,
      isLoading: true,
      connectionStatus: 'CONNECTING',
    }));

    // Immediately fetch both /data and /events
    doFetch(true);

    // Set up polling interval
    intervalRef.current = setInterval(() => {
      tickCountRef.current += 1;
      const shouldFetchEvents = tickCountRef.current % EVENTS_FETCH_INTERVAL === 0;
      doFetch(shouldFetchEvents);
    }, intervalMs);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [baseUrl, intervalMs, doFetch]);

  const retry = useCallback(() => {
    errorCountRef.current = 0;
    setState(prev => ({
      ...prev,
      isLoading: true,
      connectionStatus: 'CONNECTING',
      error: null,
    }));
    doFetch(true);
  }, [doFetch]);

  return {
    ...state,
    retry,
    prevAlertStateRef,
  };
}
