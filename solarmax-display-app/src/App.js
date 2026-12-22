import React, { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import './App.css';
import { getJson, usePolling } from './api';
import PowerMeter from './components/powerMeter/powerMeter';
import BatteryMonitor from './components/batteryMonitor/batteryMonitor';
import EnergyMeter from './components/energyMeter/energyMeter';
import TimeFrameSelector from './components/timeFrameSelector/timeFrameSelector';
import ImpactMeter from './components/impactMeter/impactMeter';

// chart.js is by far the largest dependency: load it in a separate chunk so the
// live values can render before the charts are downloaded.
const EnergySourceChart = lazy(() =>
  import('./components/EnergySourceChart/energyDistributionChart')
);

const LIVE_INTERVAL_MS = 1000;
const SUMMARY_INTERVAL_MS = 60 * 1000;

const TIMEFRAMES = [
  { value: 'today', label: 'Today', prefix: "Today's" },
  { value: 'month', label: 'This Month', prefix: "This month's" },
  { value: 'year', label: 'This Year', prefix: "This year's" },
];

// [state key, endpoint, response field]
const SUMMARY_ENDPOINTS = [
  ['produced', '/producedPower', 'producedEnergy'],
  ['used', '/usedPower', 'usedEnergy'],
  ['bought', '/boughtPower', 'boughtEnergy'],
  ['sold', '/soldPower', 'soldEnergy'],
  ['savedCO2', '/savedCO2', 'savedCO2'],
  ['emittedCO2', '/emittedCO2', 'emitted'],
  ['systemRevenue', '/systemRevenue', 'systemRevenue'],
  ['balance', '/balance', 'balance'],
];

const SOURCE_LABELS = ['produced', 'bought'];
const USAGE_LABELS = ['used', 'sold'];

const INITIAL_LIVE = {
  solarPower: '',
  housePower: '',
  gridPower: '',
  batteryPower: '',
  batteryFill: 0,
};

const INITIAL_SUMMARY = Object.fromEntries(SUMMARY_ENDPOINTS.map(([key]) => [key, 0]));

const App = () => {
  const [live, setLive] = useState(INITIAL_LIVE);
  const [summary, setSummary] = useState(INITIAL_SUMMARY);
  const [timeframe, setTimeframe] = useState('today');

  const fetchLive = useCallback(async (signal) => {
    const data = await getJson('/general', signal);
    setLive({
      solarPower: data.solarPower,
      housePower: data.housePower,
      gridPower: data.gridPower,
      batteryPower: data.batteryPower,
      batteryFill: data.batteryCapacity ? data.batteryCharge / data.batteryCapacity : 0,
    });
  }, []);

  const fetchSummary = useCallback(async (signal) => {
    const query = '?timeframe=' + encodeURIComponent(timeframe);
    // Fetch all endpoints in parallel and apply them in a single state update.
    const results = await Promise.allSettled(
      SUMMARY_ENDPOINTS.map(([, path]) => getJson(path + query, signal))
    );
    if (signal.aborted) return;
    setSummary((previous) => {
      const next = { ...previous };
      results.forEach((result, i) => {
        const [key, , field] = SUMMARY_ENDPOINTS[i];
        if (result.status === 'fulfilled') next[key] = result.value[field];
      });
      return next;
    });
  }, [timeframe]);

  usePolling(fetchLive, LIVE_INTERVAL_MS);
  usePolling(fetchSummary, SUMMARY_INTERVAL_MS);

  const prefix = TIMEFRAMES.find((t) => t.value === timeframe).prefix;
  const sourceData = useMemo(() => [summary.produced, summary.bought], [summary.produced, summary.bought]);
  const usageData = useMemo(() => [summary.used, summary.sold], [summary.used, summary.sold]);

  return (
    <div className="app">
      <header className="headingDiv">
        <h1>Solar Monitor</h1>
      </header>

      <main className="sectionsContainer">
        <section className="section">
          <h2>General information</h2>
          <div className="meterGrid">
            <PowerMeter power={live.solarPower} name="Solar power" />
            <PowerMeter power={live.housePower} name="House power" />
            <PowerMeter power={live.gridPower} name="Grid power" />
            <PowerMeter power={live.batteryPower} name="Battery power" />
          </div>
          <BatteryMonitor batteryFill={live.batteryFill} />
        </section>

        <section className="section">
          <h2>Results</h2>
          <TimeFrameSelector timeframes={TIMEFRAMES} selected={timeframe} onSelect={setTimeframe} />

          <div className="meterGrid">
            <EnergyMeter energy={summary.produced} name={`${prefix} solar energy`} />
            <EnergyMeter energy={summary.used} name={`${prefix} used energy`} />
            <EnergyMeter energy={summary.bought} name={`${prefix} bought energy`} />
            <EnergyMeter energy={summary.sold} name={`${prefix} sold energy`} />
          </div>

          <div className="energyDistributionContainer">
            <Suspense fallback={<><div className="chartPlaceholder" /><div className="chartPlaceholder" /></>}>
              <EnergySourceChart labels={SOURCE_LABELS} datasetLabel="Energy in Wh" data={sourceData} />
              <EnergySourceChart labels={USAGE_LABELS} datasetLabel="Energy in Wh" data={usageData} />
            </Suspense>
          </div>
        </section>

        <section className="section">
          <h2>Impact</h2>
          <div className="meterGrid">
            <ImpactMeter value={summary.savedCO2 / 1000} unit="kg" name="Saved CO2" />
            <ImpactMeter value={summary.emittedCO2 / 1000} unit="kg" name="Emitted CO2" />
            <ImpactMeter value={summary.systemRevenue} unit="€" name="System revenue" />
            <ImpactMeter value={summary.balance} unit="€" name="Balance" />
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
