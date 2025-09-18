import React, { useState, useEffect } from 'react';
import { getMyBills, getMyBillStats, getMyPaymentTracking } from '../api/bills';
import { downloadBillReceipt } from '../api/payments';
import { toast } from 'react-toastify';
import LoadingSpinner from './LoadingSpinner';

const BillHistoryManager = ({ fallbackBills = [] }) => {
  const [myBills, setMyBills] = useState([]);
  const [myPayments, setMyPayments] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('created');
  const [filters, setFilters] = useState({
    utilityType: 'All',
    status: 'All',
    startDate: '',
    endDate: '',
    minAmount: '',
    maxAmount: ''
  });

  useEffect(() => {
    // If fallbackBills is provided and non-empty, use it directly
    if (fallbackBills && fallbackBills.length > 0) {
      console.log('Using fallbackBills in BillHistoryManager:', fallbackBills);
      setMyBills(fallbackBills);
      setLoading(false);
      setError(null);
    } else {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallbackBills]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try to fetch data with fallbacks
      let billsData = [];
      let paymentsData = [];
      let statsData = {};

      try {
        billsData = await getMyBills();
      } catch (err) {
        console.warn('Failed to fetch my bills:', err);
        // Use fallback bills if available
        billsData = fallbackBills.length > 0 ? fallbackBills : [];
      }

      try {
        paymentsData = await getMyPaymentTracking();
      } catch (err) {
        console.warn('Failed to fetch payment tracking:', err);
        // Use paid bills as payment tracking fallback
        paymentsData = billsData.filter(bill => bill.paid);
      }

      try {
        statsData = await getMyBillStats();
      } catch (err) {
        console.warn('Failed to fetch bill stats:', err);
        // Calculate basic stats from bills data
        statsData = {
          totalBills: billsData.length,
          paidBills: billsData.filter(bill => bill.paid).length,
          outstandingAmount: billsData.filter(bill => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0).toFixed(2),
          totalSpent: billsData.filter(bill => bill.paid).reduce((sum, bill) => sum + bill.amount, 0).toFixed(2)
        };
      }
      
      setMyBills(billsData);
      setMyPayments(paymentsData);
      setStats(statsData);
      
      // Only show error if we have no data at all
      if (billsData.length === 0 && paymentsData.length === 0) {
        setError('No bill data available. Please try again later.');
      }
    } catch (error) {
      console.error('Error fetching bill history:', error);
      setError('Failed to load bill history. Please try again.');
      toast.error('Failed to load bill history');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = async (billId) => {
    try {
      await downloadBillReceipt(billId);
    } catch (error) {
      console.error("Error downloading receipt:", error);
    }
  };

  const getTenantList = (bill) => {
    // For owner-style bills, sharedWithTenants is a list of objects {email, name}
    if (bill.sharedWithTenants && bill.sharedWithTenants.length > 0 && typeof bill.sharedWithTenants[0] === 'object') {
      return bill.sharedWithTenants.map(t => t.name || t.email).join(', ');
    }
    // For tenant-style bills, sharedWithTenants is a list of emails
    if (bill.sharedWithTenants && bill.sharedWithTenants.length > 0) {
      return bill.sharedWithTenants.join(', ');
    }
    return '—';
  };

  const renderTenantPaymentStatus = (bill) => {
    if (bill.tenantPaymentStatus && typeof bill.tenantPaymentStatus === 'object' && Object.keys(bill.tenantPaymentStatus).length > 0) {
      return (
        <div className="mt-2">
          <div className="font-semibold text-xs text-gray-600 mb-1">Tenant Payment Status:</div>
          <ul className="text-xs">
            {Object.entries(bill.tenantPaymentStatus).map(([email, statusObj]) => (
              <li key={email} className="flex items-center gap-2 mb-1">
                <span>{statusObj.name || email} ({email}):</span>
                <span className={statusObj.paid ? 'text-green-600' : 'text-red-600'}>
                  {statusObj.paid ? 'Paid' : 'Unpaid'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return null;
  };

  const getFilteredBills = () => {
    let filtered = activeTab === 'created' ? myBills : myPayments;

    if (filters.utilityType !== 'All') {
      filtered = filtered.filter(bill => bill.utilityName === filters.utilityType);
    }

    if (filters.status !== 'All') {
      const isPaid = filters.status === 'Paid';
      filtered = filtered.filter(bill => bill.paid === isPaid);
    }

    if (filters.startDate) {
      filtered = filtered.filter(bill => 
        new Date(bill.dueDate).toISOString().split('T')[0] >= filters.startDate
      );
    }

    if (filters.endDate) {
      filtered = filtered.filter(bill => 
        new Date(bill.dueDate).toISOString().split('T')[0] <= filters.endDate
      );
    }

    if (filters.minAmount) {
      filtered = filtered.filter(bill => bill.amount >= parseFloat(filters.minAmount));
    }

    if (filters.maxAmount) {
      filtered = filtered.filter(bill => bill.amount <= parseFloat(filters.maxAmount));
    }

    return filtered;
  };

  const clearFilters = () => {
    setFilters({
      utilityType: 'All',
      status: 'All',
      startDate: '',
      endDate: '',
      minAmount: '',
      maxAmount: ''
    });
  };

  const getStatusBadge = (paid) => (
    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
      paid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
    }`}>
      {paid ? 'Paid' : 'Unpaid'}
    </span>
  );

  const getUtilityIcon = (utilityName) => {
    const icons = {
      'Electricity': '⚡',
      'Water': '💧',
      'Gas': '🔥',
      'Internet': '🌐',
      'Maintenance': '🔧',
      'Rent': '🏠'
    };
    return icons[utilityName] || '📄';
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error && myBills.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
          <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <h3 className="text-lg font-medium text-red-800 mb-2">Error Loading Data</h3>
          <p className="text-red-600 mb-4">{error}</p>
          <div className="space-x-3">
            <button
              onClick={fetchData}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors duration-200"
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors duration-200"
            >
              Refresh Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredBills = getFilteredBills();
  const uniqueUtilities = ['All', ...new Set([...myBills, ...myPayments].map(bill => bill.utilityName))];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/20 backdrop-blur-sm rounded-lg shadow p-6 border border-white/30">
        <h2 className="text-2xl font-bold text-white mb-4 drop-shadow-sm">Bill History & Management</h2>
        
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-blue-600">Total Bills</p>
                <p className="text-2xl font-bold text-blue-900">{stats.totalBills || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-green-600">Paid Bills</p>
                <p className="text-2xl font-bold text-green-900">{stats.paidBills || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-red-50 p-4 rounded-lg">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-red-600">Outstanding</p>
                <p className="text-2xl font-bold text-red-900">₹{stats.outstandingAmount || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-purple-600">Total Spent</p>
                <p className="text-2xl font-bold text-purple-900">₹{stats.totalSpent || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-white/30 mb-6">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('created')}
              className={`py-2 px-1 border-b-2 font-medium text-sm drop-shadow-sm ${
                activeTab === 'created'
                  ? 'border-blue-400 text-blue-300'
                  : 'border-transparent text-gray-300 hover:text-white hover:border-gray-300'
              }`}
            >
              Bills I Created ({myBills.length})
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`py-2 px-1 border-b-2 font-medium text-sm drop-shadow-sm ${
                activeTab === 'payments'
                  ? 'border-blue-400 text-blue-300'
                  : 'border-transparent text-gray-300 hover:text-white hover:border-gray-300'
              }`}
            >
              Payment Tracking ({myPayments.length})
            </button>
          </nav>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <select
              value={filters.utilityType}
              onChange={(e) => setFilters({...filters, utilityType: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {uniqueUtilities.map(utility => (
                <option key={utility} value={utility}>{utility}</option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All Status</option>
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>

            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors duration-200"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Bills List */}
        {filteredBills.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No bills found</h3>
            <p className="text-gray-500">
              {activeTab === 'created' 
                ? "You haven't created any bills yet." 
                : "No payment tracking data available."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBills.map((bill) => (
              <div key={bill.id} className="bg-white/20 backdrop-blur-sm rounded-lg p-4 border border-white/30">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <span className="text-2xl mr-3">{getUtilityIcon(bill.utilityName)}</span>
                    <div>
                      <h3 className="font-bold text-gray-900 drop-shadow-sm">{bill.utilityName}</h3>
                      <p className="text-sm text-gray-800 drop-shadow-sm">
                        Due: {new Date(bill.dueDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900 drop-shadow-sm">₹{bill.amount.toFixed(2)}</p>
                    {getStatusBadge(bill.paid)}
                  </div>
                </div>
                {/* Shared Bill Paid Status */}
                {bill.sharedWithEmails && bill.sharedWithEmails.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="text-xs font-bold text-gray-900 drop-shadow-sm mr-2">Shared With:</span>
                    {bill.sharedWithEmails.map(email => (
                      <span key={email} className={`px-2 py-1 rounded-full text-xs font-medium flex items-center ${bill.paidByEmails && bill.paidByEmails.includes(email) ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {email}
                        {bill.paidByEmails && bill.paidByEmails.includes(email) ? (
                          <span className="ml-1">✅</span>
                        ) : (
                          <span className="ml-1">❌</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}
                
                {bill.paid && bill.paymentDate && (
                  <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-green-700">
                      Paid on: {new Date(bill.paymentDate).toLocaleString()}
                    </p>
                    {bill.paymentId && (
                      <p className="text-sm text-green-600">
                        Payment ID: {bill.paymentId}
                      </p>
                    )}
                    <button
                      onClick={() => handleDownloadReceipt(bill.id)}
                      className="mt-2 bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors duration-200"
                    >
                      Download Receipt
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BillHistoryManager; 