import React, { memo, useMemo } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

// Register once per module load (not on every render). Only the pieces a doughnut
// needs are registered, so the rest of chart.js is tree-shaken from this chunk.
ChartJS.register(ArcElement, Tooltip, Legend);

const COLORS = ['#00ff00', '#ff0000'];

const OPTIONS = {
  responsive: true,
  maintainAspectRatio: true,
  aspectRatio: 1,
  plugins: {
    legend: {
      position: 'bottom',
      labels: { color: '#e6e6e6', boxWidth: 14 },
    },
  },
};

const EnergySourceChart = ({ labels, datasetLabel, data }) => {
  const chartData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: datasetLabel,
          data,
          backgroundColor: COLORS,
          borderColor: COLORS,
          borderWidth: 1,
        },
      ],
    }),
    [labels, datasetLabel, data]
  );

  return (
    <div className="chartWrapper">
      <Doughnut data={chartData} options={OPTIONS} />
    </div>
  );
};

export default memo(EnergySourceChart);
