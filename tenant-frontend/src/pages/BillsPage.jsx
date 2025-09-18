import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { getMyBills, getBillsByRole, getBillsCreatedByOwner } from '../api/bills';
import { getUserEmail, getUserRole } from '../api/auth';
import { toast } from 'react-toastify';
import LoadingSpinner from '../components/LoadingSpinner';

const BillsPage = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const userEmail = getUserEmail();
  const userRole = getUserRole();

  useEffect(() => {
    fetchBills();
  }, []);

  const fetchBills = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let response;
      if (userRole === 'TENANT') {
        response = await getMyBills(userEmail);
      } else if (userRole === 'OWNER') {
        response = await getBillsCreatedByOwner(userEmail);
      } else {
        response = await getBillsByRole('ADMIN');
      }
      
      setBills(response || []);
    } catch (error) {
      console.error('Error fetching bills:', error);
      setError('Failed to load bills');
      toast.error('Failed to load bills');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen isometric-town-bg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <LoadingSpinner />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen isometric-town-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">
              Bills Management
            </h1>
            <p className="text-lg text-gray-200">
              View and manage all your bills
            </p>
          </div>

          {error ? (
            <div className="text-center py-12">
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md mx-auto">
                <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <h3 className="text-lg font-medium text-red-800 mb-2">Error Loading Bills</h3>
                <p className="text-red-600 mb-4">{error}</p>
                <button
                  onClick={fetchBills}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors duration-200"
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : bills.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No bills found</h3>
              <p className="text-gray-500">
                {userRole === 'TENANT' 
                  ? "You don't have any bills assigned to you yet." 
                  : "No bills have been created yet."}
              </p>
            </div>
          ) : (
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl shadow-xl border border-white/30">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  All Bills ({bills.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-white/30 backdrop-blur-sm">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Bill Details
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Due Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Created By
                      </th>
                      {userRole === 'OWNER' && (
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                          Tenants
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="bg-white/20 backdrop-blur-sm divide-y divide-gray-200">
                    {bills.map((bill) => (
                      <tr key={bill.id} className="hover:bg-white/30">
                        <td className="px-6 py-4">
                          <div>
                            <div className="text-sm font-bold text-gray-900 drop-shadow-sm">
                              {bill.utilityName}
                            </div>
                            <div className="text-sm text-gray-800 drop-shadow-sm">
                              {bill.createdBy && (bill.createdBy.email || bill.createdBy.name || bill.createdBy.username)}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900 drop-shadow-sm">
                          ₹{bill.amount.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 drop-shadow-sm">
                          {new Date(bill.dueDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            bill.paid
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {bill.paid ? 'Paid' : 'Unpaid'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 drop-shadow-sm">
                          {bill.createdBy && (bill.createdBy.email || bill.createdBy.name || bill.createdBy.username)}
                          {bill.createdByRole ? ` (${bill.createdByRole})` : ''}
                        </td>
                        {userRole === 'OWNER' && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900 drop-shadow-sm">
                            {Array.isArray(bill.sharedWithTenants) && bill.sharedWithTenants.length > 0 ? (
                              typeof bill.sharedWithTenants[0] === 'object' ? (
                                <div>
                                  <div>{bill.sharedWithTenants.map(t => (t.name && t.name.trim() !== '' ? t.name : t.email)).join(', ')}</div>
                                  {bill.tenantPaymentStatus && (
                                    <ul className="text-xs mt-1">
                                      {Object.entries(bill.tenantPaymentStatus).map(([email, statusObj]) => (
                                        <li key={email} className={statusObj.paid ? 'text-green-700 font-semibold drop-shadow-sm' : 'text-red-700 font-semibold drop-shadow-sm'}>
                                          {(statusObj.name || email)}: {statusObj.paid ? 'Paid' : 'Unpaid'}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              ) : (
                                <div>{bill.sharedWithTenants.join(', ')}</div>
                              )
                            ) : (
                              '-'
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default BillsPage; 