import React from 'react';
import Meter from '../meter/meter';

const round = (number, decimalDigits) => {
  const factor = 10 ** decimalDigits;
  return Math.round(number * factor) / factor;
};

const ImpactMeter = ({ name, value, unit }) => <Meter name={name} value={round(value, 2) + unit} />;

export default ImpactMeter;
