import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import SharedBillForm from "../components/SharedBillForm";
import RazorpayCheckoutButton from "../components/RazorpayCheckoutButton";
import LoadingSpinner, { PageLoader, CardLoader } from "../components/LoadingSpinner";
import ConfirmationModal from "../components/ConfirmationModal";
import BillHistoryManager from "../components/BillHistoryManager";
import { getMyBills, filterBills, updateBill, deleteBill, getMyPaymentTracking } from "../api/bills";
import { downloadBillReceipt } from "../api/payments";
import { toast } from "react-toastify";
import { getUserEmail, getUserRole } from '../api/auth';
import { Link } from "react-router-dom";
import AnalyticsCharts from "../components/AnalyticsCharts";

export default function TenantDashBoard() {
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

  const tenantEmail = localStorage.getItem("email");
  const userEmail = getUserEmail();
  const userRole = getUserRole();
  const [activeTab, setActiveTab] = useState('bills'); // New state for tabs
  const [trackingBills, setTrackingBills] = useState([]);
  const [trackingLoading, setTrackingLoading] = useState(false);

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
      
      const response = await getMyBills(tenantEmail);
      
      // Map sharedWithTenants to sharedWithEmails for each bill
      const billsWithEmails = (response || []).map(bill => ({
        ...bill,
        sharedWithEmails: Array.isArray(bill.sharedWithTenants)
          ? bill.sharedWithTenants.map(u => u.email)
          : [],
      }));
      setBills(billsWithEmails);
      setFilteredBills(billsWithEmails);
      
      if (response && response.length === 0) {
        console.log("No bills found for tenant:", tenantEmail);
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

        const response = await filterBills(tenantEmail, filters);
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

  // Fetch payment tracking bills for tenant
  const fetchPaymentTracking = async () => {
    setTrackingLoading(true);
    try {
      const data = await getMyPaymentTracking();
      setTrackingBills(data.filter(bill => bill.createdBy === userEmail && bill.sharedWithTenants && bill.sharedWithTenants.length > 0));
    } catch (e) {
      setTrackingBills([]);
    } finally {
      setTrackingLoading(false);
    }
  };

  useEffect(() => {
    console.log("TenantDashboard mounted");
    console.log("Tenant email:", tenantEmail);
    console.log("User email:", userEmail);
    console.log("User role:", userRole);
    console.log("Token exists:", !!localStorage.getItem("token"));
    
    fetchBills();
    fetchPaymentTracking();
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

  const handleEditSubmit = async (id) => {
    try {
      const billData = {
        tenantEmail: tenantEmail,
        utilityName: editForm.utilityName,
        amount: parseFloat(editForm.amount),
        dueDate: editForm.dueDate,
        paid: false, // Keep existing paid status
        sharedWithEmails: editForm.sharedWithEmails,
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
    } catch (error) {
      console.error("Error downloading receipt:", error);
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

  // After fetching bills, split them:
  const myEmail = getUserEmail();
  const createdByMe = bills.filter(
    (bill) => {
      if (!bill.createdBy) return false;
      if (typeof bill.createdBy === 'object') {
        return bill.createdBy.email === myEmail;
      }
      if (typeof bill.createdBy === 'string') {
        return bill.createdBy === myEmail;
      }
      return false;
    }
  );
  const sharedWithMe = bills.filter(
    (bill) =>
      bill.sharedWithEmails &&
      bill.sharedWithEmails.includes(myEmail) &&
      (!bill.createdBy || bill.createdBy.email !== myEmail)
  );

  // Calculate real stats from actual data
  const totalBills = createdByMe.length;
  const paidBills = createdByMe.filter(bill => bill.paid).length;
  const unpaidBills = sharedWithMe.filter(bill => !bill.paid).length;
  const totalOutstanding = sharedWithMe.filter(bill => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0);

  const stats = {
    totalBills,
    paidBills,
    unpaidBills,
    totalOutstanding,
    totalAmount: totalOutstanding.toFixed(2),
    pendingBills: unpaidBills,
  };

  const recentBills = bills.slice(-3);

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
              Welcome back, {userEmail?.split('@')[0] || 'Tenant'}!
            </h1>
            {/* Debug: Uncomment to see user object after login */}
            {/* <pre>{JSON.stringify(userEmail, null, 2)}</pre> */}
            <p className="text-lg text-gray-600">
              Here's an overview of your bills and payments
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-violet-100 text-sm font-medium">Total Bills</p>
                  <p className="text-white text-3xl font-bold">{stats.totalBills}</p>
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
                  <p className="text-white text-3xl font-bold">{stats.paidBills}</p>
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
                  <p className="text-cyan-100 text-sm font-medium">Total Amount</p>
                  <p className="text-white text-3xl font-bold">₹{stats.totalAmount}</p>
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
                  onClick={() => setActiveTab('bills')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'bills'
                      ? 'border-violet-500 text-violet-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  My Bills ({bills.length})
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'history'
                      ? 'border-violet-500 text-violet-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Bill History & Management
                </button>
                <button
                  onClick={() => setActiveTab('tracking')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'tracking'
                      ? 'border-violet-500 text-violet-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                  disabled={trackingBills.length === 0}
                  style={{ opacity: trackingBills.length === 0 ? 0.5 : 1 }}
                >
                  Payment Tracking
                </button>
              </nav>
            </div>

            <div className="p-6">
              {activeTab === 'bills' && (
                <>
                  {loading ? (
                    <div className="text-center py-12">
                      <div className="spinner w-12 h-12 mx-auto mb-4"></div>
                      <p className="text-gray-600">Loading bills...</p>
                    </div>
                  ) : (
                    <>
                      {/* Create Bill Section */}
                      <div className="mb-8">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
                          <div>
                            <h3 className="text-xl font-semibold text-gray-900">Create Shared Bill</h3>
                            <p className="text-sm text-gray-600 mt-1">Split utility bills with roommates</p>
                          </div>
                          <button
                            onClick={() => setShowForm(!showForm)}
                            className="bg-gradient-to-r from-violet-600 to-purple-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-violet-500/25 transform hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-violet-500/50 mt-4 sm:mt-0"
                          >
                            <div className="flex items-center">
                              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                              </svg>
                              {showForm ? "Cancel" : "Create Shared Bill"}
                            </div>
                          </button>
                        </div>

                        {showForm && (
                          <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                            <SharedBillForm
                              onSuccess={() => {
                                fetchBills();
                                setShowForm(false);
                                toast.success("Shared bill created successfully");
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Filters Section */}
                      <div className="mb-6">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-4">
                          <h3 className="text-lg font-semibold text-gray-900 mb-4 lg:mb-0">Filter Bills</h3>
                          
                          <div className="flex items-center">
                            <label className="flex items-center gap-2 text-sm text-gray-600">
                              <input
                                type="checkbox"
                                checked={useAdvancedFilter}
                                onChange={(e) => setUseAdvancedFilter(e.target.checked)}
                                className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                              />
                              Use Advanced Filtering (Backend)
                            </label>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                          <select
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all duration-200"
                            value={utilityFilter}
                            onChange={(e) => setUtilityFilter(e.target.value)}
                          >
                            {uniqueUtilities.map((utility) => (
                              <option key={utility} value={utility}>
                                {utility}
                              </option>
                            ))}
                          </select>

                          <select
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all duration-200"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                          >
                            <option value="All">All Status</option>
                            <option value="Paid">Paid</option>
                            <option value="Unpaid">Unpaid</option>
                          </select>

                          <input
                            type="date"
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all duration-200"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            placeholder="Start Date"
                          />

                          <input
                            type="date"
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all duration-200"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            placeholder="End Date"
                          />

                          <button
                            onClick={clearFilters}
                            className="bg-gray-500 text-white px-4 py-3 rounded-xl font-medium hover:bg-gray-600 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-gray-500/50"
                          >
                            Clear Filters
                          </button>
                        </div>
                      </div>

                      {/* Bills List */}
                      {bills.length === 0 ? (
                        <div className="text-center py-12">
                          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No bills found</h3>
                          <p className="text-gray-500 mb-4">
                            {!localStorage.getItem("token") 
                              ? "Please login to view your bills." 
                              : "Get started by creating a new shared bill."}
                          </p>
                          {localStorage.getItem("token") && (
                            <button
                              onClick={() => setShowForm(true)}
                              className="bg-gradient-to-r from-violet-600 to-purple-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-violet-500/25 transform hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-violet-500/50"
                            >
                              Create Your First Bill
                            </button>
                          )}
                        </div>
                      ) : filteredBills.length === 0 ? (
                        <div className="text-center py-12">
                          <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                          <h3 className="text-lg font-medium text-gray-900 mb-2">No bills match your filters</h3>
                          <p className="text-gray-500 mb-4">
                            Try adjusting your search criteria or clear the filters to see all bills.
                          </p>
                          <button
                            onClick={clearFilters}
                            className="bg-gray-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-gray-500/25 transform hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-gray-500/50"
                          >
                            Clear Filters
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {filteredBills.map((bill) => (
                            <div key={bill.id} className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-200">
                              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-4">
                                <div className="flex-1">
                                  <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-lg font-semibold text-gray-900">{bill.utilityName}</h3>
                                    <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                                      bill.paid
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}>
                                      {bill.paid ? "✅ Paid" : "❌ Unpaid"}
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-600">
                                    Created by: {typeof bill.createdBy === 'object' ? (bill.createdBy?.email || bill.createdBy?.name || bill.createdBy?.username || 'Unknown') : bill.createdBy} ({bill.createdByRole})
                                  </p>
                                </div>
                                
                                <div className="flex gap-2 mt-4 sm:mt-0">
                                  {editingBillId === bill.id ? (
                                    <>
                                      <button
                                        onClick={() => handleEditSubmit(bill.id)}
                                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors duration-200"
                                      >
                                        Save
                                      </button>
                                      <button
                                        onClick={() => setEditingBillId(null)}
                                        className="bg-gray-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-600 transition-colors duration-200"
                                      >
                                        Cancel
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      {bill.createdBy === tenantEmail && (
                                        <>
                                          <button
                                            onClick={() => handleEditClick(bill)}
                                            className="bg-violet-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors duration-200"
                                          >
                                            Edit
                                          </button>
                                          <button
                                            onClick={() => handleDeleteClick(bill)}
                                            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors duration-200"
                                          >
                                            Delete
                                          </button>
                                        </>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>

                              {editingBillId === bill.id ? (
                                <div className="space-y-4">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <input
                                      type="text"
                                      name="utilityName"
                                      value={editForm.utilityName}
                                      onChange={handleEditChange}
                                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all duration-200"
                                      placeholder="Utility Name"
                                    />
                                    <input
                                      type="number"
                                      name="amount"
                                      value={editForm.amount}
                                      onChange={handleEditChange}
                                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all duration-200"
                                      placeholder="Amount"
                                    />
                                    <input
                                      type="date"
                                      name="dueDate"
                                      value={editForm.dueDate}
                                      onChange={handleEditChange}
                                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all duration-200"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                                    <div>
                                      <p className="text-sm text-gray-500">Amount</p>
                                      <p className="font-semibold text-lg text-gray-900">₹{bill.amount}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-gray-500">Due Date</p>
                                      <p className="font-semibold text-gray-900">{new Date(bill.dueDate).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-gray-500">Status</p>
                                      <p className={`font-semibold ${bill.paid ? 'text-emerald-600' : 'text-amber-600'}`}>
                                        {bill.paid ? "✅ Paid" : "❌ Unpaid"}
                                      </p>
                                    </div>
                                  </div>

                                  {bill.paid && bill.paymentDate && (
                                    <div className="mb-4 p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                                      <p className="text-sm text-emerald-700 font-medium mb-2">Payment Details:</p>
                                      <p className="text-sm text-emerald-600">
                                        Paid on: {new Date(bill.paymentDate).toLocaleString()}
                                      </p>
                                      {bill.paymentId && (
                                        <p className="text-sm text-emerald-600">
                                          Payment ID: {bill.paymentId}
                                        </p>
                                      )}
                                      <div className="mt-3">
                                        <button
                                          onClick={() => handleDownloadReceipt(bill.id)}
                                          className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors duration-200"
                                        >
                                          <svg className="w-4 h-4 mr-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                          </svg>
                                          Download Receipt
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  {bill.sharedWithEmails && bill.sharedWithEmails.length > 0 && (
                                    <div className="mb-4">
                                      <p className="text-sm text-gray-500 mb-1">Shared with:</p>
                                      <p className="text-sm text-gray-900">{bill.sharedWithEmails.join(", ")}</p>
                                    </div>
                                  )}

                                  {!bill.paid &&
                                    (bill.tenantEmail === tenantEmail || (bill.sharedWithEmails && bill.sharedWithEmails.includes(tenantEmail))) && (
                                      <div className="mt-4">
                                        <RazorpayCheckoutButton
                                          amountRupees={bill.amount}
                                          billId={bill.id}
                                          onSuccess={fetchBills}
                                        />
                                      </div>
                                    )
                                  }
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {activeTab === 'history' && (
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">Bill History & Analytics</h3>
                      <BillHistoryManager fallbackBills={bills} />
                    </div>
                  )}

                  {activeTab === 'tracking' && (
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">Payment Tracking for Shared Bills</h3>
                      {trackingLoading ? (
                        <div className="text-center py-8">Loading...</div>
                      ) : trackingBills.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">No shared bills created by you.</div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Utility</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shared With</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {trackingBills.map((bill) => (
                                <tr key={bill.id}>
                                  <td className="px-6 py-4 whitespace-nowrap">{bill.utilityName}</td>
                                  <td className="px-6 py-4 whitespace-nowrap">₹{bill.amount}</td>
                                  <td className="px-6 py-4 whitespace-nowrap">{bill.dueDate ? new Date(bill.dueDate).toLocaleDateString() : '-'}</td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${bill.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{bill.status === 'PAID' ? 'Paid' : 'Pending'}</span>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <ul className="text-xs">
                                      {bill.tenantPaymentStatus && Object.entries(bill.tenantPaymentStatus).map(([email, paid]) => (
                                        <li key={email} className={paid ? 'text-green-600' : 'text-red-600'}>
                                          {email}: {paid ? 'Paid' : 'Unpaid'}
                                        </li>
                                      ))}
                                    </ul>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Charts Section */}
          <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Analytics Overview</h3>
            <AnalyticsCharts bills={bills} />
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        <ConfirmationModal
          isOpen={deleteModalOpen}
          onConfirm={handleDelete}
          onCancel={() => setDeleteModalOpen(false)}
          title="Delete Bill"
          message="Are you sure you want to delete this bill? This action cannot be undone."
          confirmText="Delete"
          cancelText="Cancel"
        />
      </div>
    </>
  );
}
