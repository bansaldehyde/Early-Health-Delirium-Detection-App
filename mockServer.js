const express = require('express');
const app = express();
const PORT = 3000;

// Generate realistic mock data
function generateDataPoints(count = 720) {
  const now = Math.floor(Date.now() / 1000);
  const points = [];

  let score = 75;
  let hr = 72;
  let rmssd = 38;
  let temp = 37.0;
  let spo2 = 97.2;
  let alertState = 'GREEN';

  for (let i = 0; i < count; i++) {
    const ts = now - (count - i) * 30;

    // Random walk for vitals
    hr = Math.max(50, Math.min(130, hr + (Math.random() - 0.5) * 4));
    rmssd = Math.max(10, Math.min(80, rmssd + (Math.random() - 0.5) * 3));
    temp = Math.max(35.5, Math.min(39.5, temp + (Math.random() - 0.5) * 0.1));
    spo2 = Math.max(88, Math.min(100, spo2 + (Math.random() - 0.5) * 0.5));
    score = Math.max(0, Math.min(100, score + (Math.random() - 0.5) * 5));

    // Simulate a dip in stability around the middle
    if (i > count * 0.4 && i < count * 0.5) {
      score = Math.max(0, score - 2);
      hr += 1;
      temp += 0.02;
    }
    if (i > count * 0.5 && i < count * 0.6) {
      score = Math.min(100, score + 1.5);
    }

    // Determine alert state from score
    if (score >= 70) alertState = 'GREEN';
    else if (score >= 50) alertState = 'YELLOW';
    else alertState = 'RED';

    const spo2Var = Math.max(0, 0.3 + Math.random() * 1.0 + (score < 50 ? 1.5 : 0));
    const tempDelta = (Math.random() - 0.5) * 0.4;
    const leadOff = Math.random() < 0.02; // 2% chance

    points.push({
      ts,
      hr: Math.round(hr),
      rmssd: parseFloat(rmssd.toFixed(1)),
      sdnn: parseFloat((rmssd * 1.3 + Math.random() * 5).toFixed(1)),
      qtc: Math.round(420 + (Math.random() - 0.5) * 40),
      spo2_mean: parseFloat(spo2.toFixed(1)),
      spo2_var: parseFloat(spo2Var.toFixed(2)),
      temp: parseFloat(temp.toFixed(2)),
      temp_delta: parseFloat(tempDelta.toFixed(3)),
      movement_rms: parseFloat((Math.random() * 0.3).toFixed(3)),
      gsr_tonic: parseFloat((2.5 + Math.random() * 2).toFixed(1)),
      gsr_spikes: Math.floor(Math.random() * 5),
      lead_off: leadOff,
      stability_score: Math.round(score),
      alert_state: alertState,
      battery_pct: Math.max(10, Math.round(95 - i * 0.1)),
    });
  }

  return points;
}

function generateEvents(dataPoints) {
  const events = [];
  let prevState = dataPoints[0]?.alert_state || 'GREEN';

  for (let i = 1; i < dataPoints.length; i++) {
    const curr = dataPoints[i];
    if (curr.alert_state !== prevState) {
      events.push({
        ts: curr.ts,
        event: `${prevState}\u2192${curr.alert_state}`,
        score_before: dataPoints[i - 1].stability_score,
        score_after: curr.stability_score,
        trigger_reason: getReasonText(prevState, curr.alert_state, dataPoints[i - 1].stability_score, curr.stability_score),
      });
      prevState = curr.alert_state;
    }
  }

  return events;
}

function getReasonText(from, to, scoreBefore, scoreAfter) {
  const diff = Math.abs(scoreBefore - scoreAfter);
  if (to === 'RED') return `Score dropped ${diff} pts — critical threshold breached`;
  if (to === 'YELLOW') return `Score dropped ${diff} pts in 10 min`;
  if (to === 'GREEN') return `Score recovered ${diff} pts — returned to stable range`;
  return `State changed from ${from} to ${to}`;
}

// Generate data once, refresh every 5 minutes to simulate changes
let dataPoints = generateDataPoints();
let eventsList = generateEvents(dataPoints);

setInterval(() => {
  dataPoints = generateDataPoints();
  eventsList = generateEvents(dataPoints);
}, 5 * 60 * 1000);

// Routes
app.get('/data', (req, res) => {
  res.json(dataPoints);
});

app.get('/events', (req, res) => {
  res.json(eventsList);
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🏥 Mock ESP32 Server running on port ${PORT}`);
  console.log(`   Data endpoint:   http://localhost:${PORT}/data`);
  console.log(`   Events endpoint: http://localhost:${PORT}/events`);
  console.log(`\n   For Android Emulator:  http://10.0.2.2:${PORT}`);
  console.log(`   For physical device:   use your Mac's LAN IP with port ${PORT}`);
  console.log(`\n   Data points: ${dataPoints.length}`);
  console.log(`   Events: ${eventsList.length}`);
  console.log(`   Data refreshes every 5 minutes\n`);
});
