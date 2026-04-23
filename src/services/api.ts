import axios from 'axios';

export interface DataPoint {
  ts: number;
  hr: number;
  rmssd: number;
  sdnn: number;
  qtc: number;
  spo2_mean: number;
  spo2_var: number;
  temp: number;
  temp_delta: number;
  movement_rms: number;
  gsr_tonic: number;
  gsr_spikes: number;
  lead_off: boolean;
  stability_score: number;
  alert_state: 'GREEN' | 'YELLOW' | 'RED';
  battery_pct?: number;
}

export interface AlertEvent {
  ts: number;
  event: string;
  score_before: number;
  score_after: number;
  trigger_reason: string;
}

const TIMEOUT = 10000; // 10 second timeout

export async function fetchData(baseUrl: string): Promise<DataPoint[]> {
  const response = await axios.get<DataPoint[]>(`${baseUrl}/data`, {
    timeout: TIMEOUT,
  });
  return response.data;
}

export async function fetchEvents(baseUrl: string): Promise<AlertEvent[]> {
  const response = await axios.get<AlertEvent[]>(`${baseUrl}/events`, {
    timeout: TIMEOUT,
  });
  return response.data;
}
