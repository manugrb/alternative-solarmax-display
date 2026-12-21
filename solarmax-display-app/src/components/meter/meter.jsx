import React, { memo } from 'react';
import './meter.css';

const Meter = ({ name, value }) => (
  <div className="meter">
    <span className="meterLabel">{name}</span>
    <output className="meterValue">{value}</output>
  </div>
);

export default memo(Meter);
