import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

export const PaidVsUnpaidChart = ({ data }) => {
  const chartData = {
    labels: ['Paid', 'Unpaid'],
    datasets: [
      {
        data: [data.paid, data.unpaid],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(239, 68, 68, 0.8)',
        ],
        borderColor: [
          'rgba(34, 197, 94, 1)',
          'rgba(239, 68, 68, 1)',
        ],
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
      },
      title: {
        display: true,
        text: 'Paid vs Unpaid Bills',
        font: {
          size: 16,
          weight: 'bold',
        },
      },
    },
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <Pie data={chartData} options={options} />
    </div>
  );
};

export const MonthlyRevenueChart = ({ data }) => {
  const chartData = {
    labels: data.labels || [],
    datasets: [
      {
        label: 'Monthly Revenue (₹)',
        data: data.data || [],
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 2,
        borderRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Monthly Revenue',
        font: {
          size: 16,
          weight: 'bold',
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            return '₹' + value.toLocaleString();
          },
        },
      },
    },
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <Bar data={chartData} options={options} />
    </div>
  );
};

export const UtilityBreakdownChart = ({ data }) => {
  const chartData = {
    labels: data.labels || [],
    datasets: [
      {
        label: 'Amount by Utility (₹)',
        data: data.data || [],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',
          'rgba(16, 185, 129, 0.8)',
          'rgba(245, 158, 11, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(139, 92, 246, 0.8)',
        ],
        borderColor: [
          'rgba(59, 130, 246, 1)',
          'rgba(16, 185, 129, 1)',
          'rgba(245, 158, 11, 1)',
          'rgba(239, 68, 68, 1)',
          'rgba(139, 92, 246, 1)',
        ],
        borderWidth: 2,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
      },
      title: {
        display: true,
        text: 'Utility Breakdown',
        font: {
          size: 16,
          weight: 'bold',
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            return '₹' + value.toLocaleString();
          },
        },
      },
    },
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <Bar data={chartData} options={options} />
    </div>
  );
};

// Default export component that combines all charts
const AnalyticsCharts = ({ bills }) => {
  // Process bills data for charts
  const paidBills = bills.filter(bill => bill.paid).length;
  const unpaidBills = bills.filter(bill => !bill.paid).length;

  // Group bills by utility type
  const utilityData = bills.reduce((acc, bill) => {
    acc[bill.utilityName] = (acc[bill.utilityName] || 0) + bill.amount;
    return acc;
  }, {});

  const utilityChartData = {
    labels: Object.keys(utilityData),
    data: Object.values(utilityData),
  };

  // Group bills by month for revenue chart
  const monthlyData = bills.reduce((acc, bill) => {
    const month = new Date(bill.dueDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    acc[month] = (acc[month] || 0) + bill.amount;
    return acc;
  }, {});

  const revenueChartData = {
    labels: Object.keys(monthlyData),
    data: Object.values(monthlyData),
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1">
        <PaidVsUnpaidChart data={{ paid: paidBills, unpaid: unpaidBills }} />
      </div>
      <div className="lg:col-span-2">
        <MonthlyRevenueChart data={revenueChartData} />
      </div>
      <div className="lg:col-span-3">
        <UtilityBreakdownChart data={utilityChartData} />
      </div>
    </div>
  );
};

export default AnalyticsCharts; 