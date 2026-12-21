import React from 'react';
import Meter from '../meter/meter';

const PowerMeter = ({ name, power }) => <Meter name={name} value={power + 'W'} />;

export default PowerMeter;
