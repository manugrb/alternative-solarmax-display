import React, { memo } from 'react';
import './batteryMonitor.css';

const clamp01 = (value) => Math.min(Math.max(Number(value) || 0, 0), 1);

const BatteryMonitor = ({ batteryFill }) => {
  const fill = clamp01(batteryFill);
  // >= 95 % is shown as a completely filled body
  const infillWidth = fill >= 0.95 ? 100 : (fill / 0.95) * 100;
  const percentText = Math.round(fill * 10000) / 100 + '%';

  return (
    <div
      className="batteryMonitorWrapper"
      role="meter"
      aria-label="Battery charge"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fill * 100)}
    >
      <div className="batteryBodyOutline">
        <div className="batteryInfill" style={{ transform: `scaleX(${infillWidth / 100})` }} />
        <span className="batteryFillText">{percentText}</span>
      </div>
      <div className="batteryPoleOutline" />
    </div>
  );
};

export default memo(BatteryMonitor);
