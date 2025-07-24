import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import SharedBillForm from "../components/SharedBillForm";
import AdminBillForm from "../components/AdminBillForm";
import RazorpayCheckoutButton from "../components/RazorpayCheckoutButton";
import LoadingSpinner, { PageLoader, CardLoader } from "../components/LoadingSpinner";
import ConfirmationModal from "../components/ConfirmationModal";
import BillHistoryManager from "../components/BillHistoryManager";
import { getBillsCreatedByOwner, getMyBillStats, getMyPaymentTracking, filterBills, updateBill, deleteBill, createOwnerBill, getBillsByRole } from "../api/bills";
import { downloadBillReceipt } from "../api/payments";
import { toast } from "react-toastify";
import { getUserEmail, getUserRole } from '../api/auth';

export default function OwnerDashboard() {
  const [bills, setBills] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingBillId, setEditingBillId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [billToDelete, setBillToDelete] = useState(null);
  const [editForm, setEditForm] = useState({
    utilityName: "",
    amount: "",
    dueDate: "",
    sharedWithEmails: [],
  });

  // Filter states
  const [utilityFilter, setUtilityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [useAdvancedFilter, setUseAdvancedFilter] = useState(false);

  const ownerEmail = localStorage.getItem("email");
  const userEmail = getUserEmail();
  const userRole = getUserRole();
  const [activeTab, setActiveTab] = useState('create'); // Changed default to 'create'
  const [billType, setBillType] = useState('individual'); // 'individual' or 'shared'
  const [tenantEmail, setTenantEmail] = useState('');
  const [sharedEmails, setSharedEmails] = useState([]);
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState('');
  const [utilityName, setUtilityName] = useState('');
  const [customUtilityName, setCustomUtilityName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');

  const fetchBills = async () => {
    try {
      setLoading(true);
      
      // Check if user is authenticated
      const token = localStorage.getItem("token");
      if (!token) {
        console.warn("No authentication token found");
        toast.error("Please login to view bills");
        setBills([]);
        setFilteredBills([]);
        return;
      }
      
      const response = await getBillsCreatedByOwner(ownerEmail);
      
      // response is now always an array (empty if error occurred)
      setBills(response || []);
      setFilteredBills(response || []);
      
      if (response && response.length === 0) {
        console.log("No bills found for owner");
      }
    } catch (error) {
      console.error("Error in fetchBills:", error);
      toast.error("Failed to fetch bills. Please try again.");
      setBills([]);
      setFilteredBills([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = async () => {
    if (useAdvancedFilter) {
      // Use backend filtering
      try {
        const filters = {};
        if (utilityFilter !== "All") filters.utilityName = utilityFilter;
        if (statusFilter !== "All") filters.paid = statusFilter === "Paid";
        if (startDate) filters.startDueDate = startDate;
        if (endDate) filters.endDueDate = endDate;

        const response = await filterBills(ownerEmail, filters);
        setFilteredBills(response);
      } catch (error) {
        console.error("Error filtering bills:", error);
        toast.error("Failed to filter bills");
      }
    } else {
      // Use frontend filtering
      let filtered = [...bills];

      if (utilityFilter !== "All") {
        filtered = filtered.filter((bill) => bill.utilityName === utilityFilter);
      }

      if (statusFilter !== "All") {
        const isPaid = statusFilter === "Paid";
        filtered = filtered.filter((bill) => bill.paid === isPaid);
      }

      if (startDate) {
        filtered = filtered.filter((bill) => bill.dueDate >= startDate);
      }

      if (endDate) {
        filtered = filtered.filter((bill) => bill.dueDate <= endDate);
      }

      setFilteredBills(filtered);
    }
  };

  useEffect(() => {
    fetchBills();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [bills, utilityFilter, statusFilter, startDate, endDate, useAdvancedFilter]);

  const handleEditClick = (bill) => {
    setEditingBillId(bill.id);
    setEditForm({
      utilityName: bill.utilityName,
      amount: bill.amount.toString(),
      dueDate: bill.dueDate,
      sharedWithEmails: bill.sharedWithEmails || [],
    });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Update handleEditSubmit to send correct BillRequest payload
  const handleEditSubmit = async (id) => {
    try {
      const billData = {
        utilityName: editForm.utilityName,
        amount: parseFloat(editForm.amount),
        dueDate: editForm.dueDate, // should be YYYY-MM-DD
        billType: 'INDIVIDUAL', // or 'SHARED' if needed
        sharedTenantEmails: Array.isArray(editForm.sharedWithEmails) ? editForm.sharedWithEmails : [],
      };
      await updateBill(id, billData);
      setEditingBillId(null);
      fetchBills();
      toast.success("Bill updated successfully");
    } catch (error) {
      console.error("Error updating bill:", error);
      toast.error("Failed to update bill");
    }
  };

  const handleDeleteClick = (bill) => {
    setBillToDelete(bill);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!billToDelete) return;
    
    try {
      await deleteBill(billToDelete.id);
      fetchBills();
      toast.success("Bill deleted successfully");
    } catch (error) {
      console.error("Error deleting bill:", error);
      toast.error("Failed to delete bill");
    }
  };

  const handleDownloadReceipt = async (billId) => {
    try {
      await downloadBillReceipt(billId);
      toast.success("Receipt downloaded successfully");
    } catch (error) {
      console.error("Error downloading receipt:", error);
      toast.error("Failed to download receipt");
    }
  };

  const clearFilters = () => {
    setUtilityFilter("All");
    setStatusFilter("All");
    setStartDate("");
    setEndDate("");
    setUseAdvancedFilter(false);
  };

  const uniqueUtilities = ["All", ...new Set(bills.map((bill) => bill.utilityName))];

  // Calculate real stats from actual data
  const totalBills = bills.length;
  const paidBills = bills.filter(bill => bill.paid).length;
  const unpaidBills = bills.filter(bill => !bill.paid).length;
  const totalOutstanding = bills.filter(bill => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0);

  const stats = {
    totalBills,
    paidBills,
    unpaidBills,
    totalOutstanding,
    totalRevenue: totalOutstanding.toFixed(2),
    pendingBills: unpaidBills,
  };

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailInputChange = (e) => {
    setEmailInput(e.target.value);
    setEmailError('');
  };

  const handleEmailInputKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addEmail();
    } else if (e.key === 'Backspace' && emailInput === '' && sharedEmails.length > 0) {
      removeEmail(sharedEmails.length - 1);
    }
  };

  const addEmail = () => {
    const email = emailInput.trim();
    if (!email) return;
    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }
    if (sharedEmails.includes(email)) {
      setEmailError('This email is already added');
      return;
    }
    setSharedEmails([...sharedEmails, email]);
    setEmailInput('');
    setEmailError('');
  };

  const removeEmail = (index) => {
    setSharedEmails(sharedEmails.filter((_, i) => i !== index));
  };

  const handleOwnerBillSubmit = async (e) => {
    e.preventDefault();
    let billData = {
      utilityName: utilityName === 'Other' ? customUtilityName : utilityName,
      amount: parseFloat(amount),
      dueDate,
      billType: billType === 'individual' ? 'INDIVIDUAL' : 'SHARED',
      description: '',
    };
    if (billType === 'individual') {
      if (!tenantEmail) {
        toast.error('Please enter tenant email');
        return;
      }
      billData.sharedTenantEmails = [tenantEmail];
    } else {
      if (sharedEmails.length === 0) {
        toast.error('Please add at least one email to share the bill with.');
        return;
      }
      billData.sharedTenantEmails = sharedEmails;
    }
    try {
      await createOwnerBill(billData);
      toast.success('Bill created successfully!');
      setTenantEmail('');
      setSharedEmails([]);
      setEmailInput('');
      setEmailError('');
      setUtilityName('');
      setCustomUtilityName('');
      setAmount('');
      setDueDate('');
      fetchBills();
    } catch (error) {
      toast.error('Error creating bill');
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen gradient-bg-primary">
        <div className="flex items-center justify-center h-screen">
          <div className="spinner w-12 h-12"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-indigo-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-900 via-purple-900 to-indigo-900 bg-clip-text text-transparent mb-2">
              Welcome back, {userEmail?.split('@')[0] || 'Owner'}!
            </h1>
            {/* Debug: Uncomment to see user object after login */}
            {/* <pre>{JSON.stringify(userEmail, null, 2)}</pre> */}
            <p className="text-lg text-gray-600">
              Manage your properties and track tenant payments
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-violet-100 text-sm font-medium">Total Bills</p>
                  <p className="text-white text-3xl font-bold">{totalBills}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-emerald-100 text-sm font-medium">Paid Bills</p>
                  <p className="text-white text-3xl font-bold">{paidBills}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-amber-100 text-sm font-medium">Pending Bills</p>
                  <p className="text-white text-3xl font-bold">{stats.pendingBills}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-cyan-100 text-sm font-medium">Total Revenue</p>
                  <p className="text-white text-3xl font-bold">₹{stats.totalRevenue}</p>
                </div>
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 mb-8">
            <div className="border-b border-gray-200">
              <nav className="flex space-x-8 px-6">
                <button
                  onClick={() => setActiveTab('create')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'create'
                      ? 'border-violet-500 text-violet-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Create Bill
                </button>
                <button
                  onClick={() => setActiveTab('manage')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'manage'
                      ? 'border-violet-500 text-violet-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Bill Management
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'history'
                      ? 'border-violet-500 text-violet-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Bill History
                </button>
              </nav>
            </div>

            <div className="p-6">
              {activeTab === 'create' && (
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Create New Bill</h3>
                  <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Create New Bill</h3>
                      <div className="flex space-x-4 mb-4">
                        <button
                          className={`px-4 py-2 rounded ${billType === 'individual' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                          onClick={() => setBillType('individual')}
                        >
                          Individual Bill
                        </button>
                        <button
                          className={`px-4 py-2 rounded ${billType === 'shared' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'}`}
                          onClick={() => setBillType('shared')}
                        >
                          Shared Bill
                        </button>
                      </div>
                      <form onSubmit={handleOwnerBillSubmit} className="space-y-6">
                        {billType === 'individual' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Tenant Email</label>
                            <input
                              type="email"
                              value={tenantEmail}
                              onChange={(e) => setTenantEmail(e.target.value)}
                              required
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                              placeholder="tenant@example.com"
                            />
                          </div>
                        )}
                        {billType === 'shared' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Share with Tenants</label>
                            <div className="flex flex-wrap gap-2 mb-2">
                              {sharedEmails.map((email, idx) => (
                                <span key={email} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full flex items-center">
                                  {email}
                                  <button type="button" className="ml-2 text-blue-600 hover:text-red-600" onClick={() => removeEmail(idx)}>&times;</button>
                                </span>
                              ))}
                            </div>
                            <input
                              type="email"
                              value={emailInput}
                              onChange={handleEmailInputChange}
                              onKeyDown={handleEmailInputKeyDown}
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                              placeholder="Enter tenant email and press Enter or Comma"
                            />
                            {emailError && <p className="text-red-500 text-xs mt-1">{emailError}</p>}
                            <p className="text-xs text-gray-500 mt-1">Add multiple emails by pressing Enter or comma after each email.</p>
                          </div>
                        )}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Utility Type</label>
                          <select
                            value={utilityName}
                            onChange={(e) => setUtilityName(e.target.value)}
                            required
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          >
                            <option value="">Select utility type</option>
                            <option value="Electricity">⚡ Electricity</option>
                            <option value="Water">💧 Water</option>
                            <option value="Gas">🔥 Gas</option>
                            <option value="Internet">🌐 Internet</option>
                            <option value="Maintenance">🔧 Maintenance</option>
                            <option value="Rent">🏠 Rent</option>
                            <option value="Other">📄 Other</option>
                          </select>
                        </div>
                        {utilityName === 'Other' && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Custom Utility Name</label>
                            <input
                              type="text"
                              value={customUtilityName}
                              onChange={(e) => setCustomUtilityName(e.target.value)}
                              required
                              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                              placeholder="Enter custom utility name"
                            />
                          </div>
                        )}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Amount (₹)</label>
                          <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            required
                            step="0.01"
                            min="0"
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            placeholder="0.00"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                          <input
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            required
                            min={new Date().toISOString().split('T')[0]}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                        >
                          <div className="flex items-center justify-center">
                            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                            Create Bill
                          </div>
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'manage' && (
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Bill Management</h3>
                  {loading ? (
                    <div className="text-center py-12">
                      <div className="spinner w-12 h-12 mx-auto mb-4"></div>
                      <p className="text-gray-600">Loading bills...</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {bills.length === 0 ? (
                        <div className="text-center py-8">
                          <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <p className="text-gray-500">No bills created yet</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Tenant
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Utility
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Amount
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Due Date
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Status
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Actions
                                </th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {bills.map((bill) => (
                                <tr key={bill.id} className="hover:bg-gray-50">
                                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                    {/* Show all tenant names (comma separated) */}
                                    {bill.sharedWithTenants && bill.sharedWithTenants.length > 0
                                      ? bill.sharedWithTenants.map(t => t.name || t.email).join(", ")
                                      : "-"}
                                    {/* Show per-tenant payment status below names */}
                                    {bill.tenantPaymentStatus && Object.keys(bill.tenantPaymentStatus).length > 0 && (
                                      <ul className="mt-1 text-xs">
                                        {Object.entries(bill.tenantPaymentStatus).map(([email, obj]) => (
                                          <li key={email} className={obj.paid ? 'text-green-600' : 'text-red-600'}>
                                            {obj.name} ({email}): {obj.paid ? 'Paid' : 'Unpaid'}
                                          </li>
                                        ))}
                                      </ul>
                                    )}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                    {bill.utilityName}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                    ₹{Number(bill.amount).toFixed(2)}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                    {bill.dueDate ? new Date(bill.dueDate).toLocaleDateString() : "-"}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                      bill.status === "PAID"
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}>
                                      {bill.status === "PAID" ? 'Paid' : 'Pending'}
                                    </span>
                                  </td>
                                  {bill.tenantPaymentStatus && Object.keys(bill.tenantPaymentStatus).length > 0 ? (
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                      <p className="text-xs text-gray-500">Tenant Payment Status:</p>
                                      <ul className="text-xs">
                                        {Object.entries(bill.tenantPaymentStatus).map(([email, obj]) => (
                                          <li key={email} className={obj.paid ? 'text-green-600' : 'text-red-600'}>
                                            {obj.name} ({email}): {obj.paid ? 'Paid' : 'Unpaid'}
                                          </li>
                                        ))}
                                      </ul>
                                    </td>
                                  ) : (
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">-</td>
                                  )}
                                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                    {editingBillId === bill.id ? (
                                      <form onSubmit={e => { e.preventDefault(); handleEditSubmit(bill.id); }} className="flex flex-col gap-2">
                                        <input
                                          type="text"
                                          name="utilityName"
                                          value={editForm.utilityName}
                                          onChange={handleEditChange}
                                          className="border px-2 py-1 rounded"
                                          required
                                        />
                                        <input
                                          type="number"
                                          name="amount"
                                          value={editForm.amount}
                                          onChange={handleEditChange}
                                          className="border px-2 py-1 rounded"
                                          required
                                        />
                                        <input
                                          type="date"
                                          name="dueDate"
                                          value={editForm.dueDate}
                                          onChange={handleEditChange}
                                          className="border px-2 py-1 rounded"
                                          required
                                        />
                                        {/* Edit sharedWithEmails as comma-separated emails */}
                                        <input
                                          type="text"
                                          name="sharedWithEmails"
                                          value={editForm.sharedWithEmails.join(", ")}
                                          onChange={e => setEditForm(f => ({ ...f, sharedWithEmails: e.target.value.split(",").map(s => s.trim()).filter(Boolean) }))}
                                          className="border px-2 py-1 rounded"
                                          placeholder="Emails, comma separated"
                                        />
                                        <div className="flex gap-2">
                                          <button type="submit" className="text-green-600 hover:text-green-900">Save</button>
                                          <button type="button" onClick={() => setEditingBillId(null)} className="text-gray-600 hover:text-gray-900">Cancel</button>
                                        </div>
                                      </form>
                                    ) : (
                                      <>
                                        <button
                                          onClick={() => handleEditClick(bill)}
                                          className="text-violet-600 hover:text-violet-900 transition-colors duration-200"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          onClick={() => handleDeleteClick(bill)}
                                          className="text-red-600 hover:text-red-900 transition-colors duration-200"
                                        >
                                          Delete
                                        </button>
                                      </>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'history' && (
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Bill History & Analytics</h3>
                  <BillHistoryManager fallbackBills={bills} />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        <ConfirmationModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={handleDelete}
          title="Delete Bill"
          message={`Are you sure you want to delete the "${billToDelete?.utilityName}" bill? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
        />
      </div>
    </>
  );
} 