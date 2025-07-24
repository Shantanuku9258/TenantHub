import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { getPaymentHistory, getPaymentHistoryWithFilters, downloadPaymentReceipt } from "../api/payments";
import { toast } from "react-toastify";

export default function PaymentHistory() {
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [useAdvancedFilter, setUseAdvancedFilter] = useState(false);

  // Filter states
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");

  const tenantEmail = localStorage.getItem("email");

  const fetchPaymentHistory = async () => {
    try {
      setLoading(true);
      const response = await getPaymentHistory();
      setPaymentHistory(response);
      setFilteredHistory(response);
    } catch (error) {
      console.error("Error fetching payment history:", error);
      toast.error("Failed to fetch payment history");
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = async () => {
    if (useAdvancedFilter) {
      // Use backend filtering
      try {
        const filters = {};
        if (startDate) filters.startDate = startDate;
        if (endDate) filters.endDate = endDate;
        if (minAmount) filters.minAmount = parseFloat(minAmount);
        if (maxAmount) filters.maxAmount = parseFloat(maxAmount);

        const response = await getPaymentHistoryWithFilters(filters);
        setFilteredHistory(response);
      } catch (error) {
        console.error("Error filtering payment history:", error);
        toast.error("Failed to filter payment history");
      }
    } else {
      // Use frontend filtering
      let filtered = [...paymentHistory];

      if (startDate) {
        filtered = filtered.filter(payment => 
          new Date(payment.paymentDate).toISOString().split('T')[0] >= startDate
        );
      }

      if (endDate) {
        filtered = filtered.filter(payment => 
          new Date(payment.paymentDate).toISOString().split('T')[0] <= endDate
        );
      }

      if (minAmount) {
        filtered = filtered.filter(payment => payment.amount >= parseFloat(minAmount));
      }

      if (maxAmount) {
        filtered = filtered.filter(payment => payment.amount <= parseFloat(maxAmount));
      }

      setFilteredHistory(filtered);
    }
  };

  useEffect(() => {
    fetchPaymentHistory();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [paymentHistory, startDate, endDate, minAmount, maxAmount, useAdvancedFilter]);

  const handleDownloadReceipt = async (billId) => {
    try {
      await downloadPaymentReceipt(billId);
      toast.success("Receipt downloaded successfully");
    } catch (error) {
      console.error("Error downloading receipt:", error);
      toast.error("Failed to download receipt");
    }
  };

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setMinAmount("");
    setMaxAmount("");
    setUseAdvancedFilter(false);
  };

  const getTotalAmount = () => {
    return filteredHistory.reduce((total, payment) => total + payment.amount, 0);
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading payment history...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="min-h-screen bg-gray-100 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-6">Payment History</h1>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-700">Total Payments</h3>
              <p className="text-3xl font-bold text-blue-600">{filteredHistory.length}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-700">Total Amount</h3>
              <p className="text-3xl font-bold text-green-600">₹{getTotalAmount().toFixed(2)}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <h3 className="text-lg font-semibold text-gray-700">Average Amount</h3>
              <p className="text-3xl font-bold text-purple-600">
                ₹{filteredHistory.length > 0 ? (getTotalAmount() / filteredHistory.length).toFixed(2) : '0.00'}
              </p>
            </div>
          </div>

          {/* Advanced Filter Toggle */}
          <div className="mb-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={useAdvancedFilter}
                onChange={(e) => setUseAdvancedFilter(e.target.checked)}
                className="rounded"
              />
              Use Advanced Filtering (Backend)
            </label>
          </div>

          {/* Filters */}
          <div className="bg-white p-4 rounded shadow mb-6">
            <h3 className="font-semibold mb-3">Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <input
                type="date"
                className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                placeholder="Start Date"
              />

              <input
                type="date"
                className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                placeholder="End Date"
              />

              <input
                type="number"
                className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                placeholder="Min Amount"
                step="0.01"
              />

              <input
                type="number"
                className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                placeholder="Max Amount"
                step="0.01"
              />

              <button
                onClick={clearFilters}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Payment History Table */}
          {filteredHistory.length === 0 ? (
            <div className="text-center py-8 bg-white rounded shadow">
              <p className="text-gray-500 text-lg">No payment history found.</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Utility
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Payment ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredHistory.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {new Date(payment.paymentDate).toLocaleDateString()}
                          </div>
                          <div className="text-sm text-gray-500">
                            {new Date(payment.paymentDate).toLocaleTimeString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {payment.utilityName}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-green-600">
                            ₹{payment.amount.toFixed(2)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {payment.paymentId}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleDownloadReceipt(payment.id)}
                            className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 transition-colors text-sm"
                          >
                            Download Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 