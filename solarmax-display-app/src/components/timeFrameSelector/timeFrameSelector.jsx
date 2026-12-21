import React, { memo } from 'react';
import './timeFrameSelector.css';

const TimeFrameSelector = ({ timeframes, selected, onSelect }) => (
  <div className="timeframeSelector" role="group" aria-label="Time frame">
    {timeframes.map(({ value, label }) => (
      <button
        key={value}
        type="button"
        className="timeframeButton"
        aria-pressed={value === selected}
        onClick={() => onSelect(value)}
      >
        {label}
      </button>
    ))}
  </div>
);

export default memo(TimeFrameSelector);
