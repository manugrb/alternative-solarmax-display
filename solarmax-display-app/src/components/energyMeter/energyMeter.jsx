import React from 'react';
import Meter from '../meter/meter';

const formatEnergy = (energyInWh) => Math.round(energyInWh / 100) / 10 + 'kWh';

const EnergyMeter = ({ name, energy }) => <Meter name={name} value={formatEnergy(energy)} />;

export default EnergyMeter;
