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
  const [historySubTab, setHistorySubTab] = useState('created'); // New state for history sub-tabs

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
      
      const response = await getMyBills();
      console.log("API bills response:", response);
      console.log("Response type:", typeof response);
      console.log("Response length:", response ? response.length : 'undefined');
      
      // Map sharedWithTenants to sharedWithEmails for each bill
      const billsWithEmails = (response || []).map(bill => {
        console.log("Processing bill:", bill);
        console.log("Bill sharedWithTenants:", bill.sharedWithTenants);
        console.log("Bill createdBy:", bill.createdBy);
        
        return {
          ...bill,
          sharedWithEmails: Array.isArray(bill.sharedWithTenants)
            ? bill.sharedWithTenants.map(u => u.email)
            : [],
        };
      });
      
      console.log("Processed bills:", billsWithEmails);
      setBills(billsWithEmails);
      setFilteredBills(billsWithEmails);
      
      if (response && response.length === 0) {
        console.log("No bills found for tenant:", tenantEmail);
      }
    } catch (error) {
      console.error("Error in fetchBills:", error);
      
      if (error.message === "Authentication required" || error.message === "Authentication expired") {
        toast.error("Session expired. Please login again.");
        // Redirect to login or handle logout
        window.location.href = "/login";
        return;
      }
      
      if (error.message === "Access denied") {
        toast.error("You don't have permission to view bills. Please contact your administrator.");
      } else {
        toast.error("Failed to fetch bills. Please try again.");
      }
      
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

  // Fetch payment tracking bills for tenant - Simplified
  const fetchPaymentTracking = async () => {
    setTrackingLoading(true);
    try {
      // Use the same bills data that's already fetched
      // No need to make another API call
      console.log("fetchPaymentTracking - using existing bills data:", bills);
      setTrackingBills(bills); // Use the same bills array
    } catch (e) {
      console.error("Error fetching payment tracking:", e);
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
  }, []);
  
  // Update tracking bills when bills change
  useEffect(() => {
    if (bills.length > 0) {
      fetchPaymentTracking();
    }
  }, [bills]);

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

  // New states for history sub-tabs - Fixed logic
  const billsICreated = bills.filter(
    bill => {
      if (!bill.createdBy) return false;
      const creatorEmail = typeof bill.createdBy === 'object' ? bill.createdBy.email : bill.createdBy;
      return creatorEmail === userEmail || creatorEmail === tenantEmail;
    }
  );
  
  const billsToPay = bills.filter(
    bill => {
      if (!bill.sharedWithEmails || !Array.isArray(bill.sharedWithEmails)) return false;
      const creatorEmail = bill.createdBy ? (typeof bill.createdBy === 'object' ? bill.createdBy.email : bill.createdBy) : null;
      const isSharedWithMe = bill.sharedWithEmails.includes(userEmail) || bill.sharedWithEmails.includes(tenantEmail);
      const isNotCreatedByMe = creatorEmail !== userEmail && creatorEmail !== tenantEmail;
      return isSharedWithMe && isNotCreatedByMe;
    }
  );

  // Debug logs
  console.log("bills:", bills);
  console.log("billsICreated:", billsICreated);
  console.log("trackingBills:", trackingBills);
  console.log("billsToPay:", billsToPay);
  console.log("userEmail:", userEmail);
  console.log("billsICreated length:", billsICreated.length);
  console.log("billsToPay length:", billsToPay.length);
  console.log("trackingBills length:", trackingBills.length);
  console.log("bills length:", bills.length);
  console.log("Sample bill structure:", bills[0]);
  console.log("Bills with sharedWithEmails:", bills.filter(bill => bill.sharedWithEmails && bill.sharedWithEmails.length > 0));
  console.log("Bills where user is in sharedWithEmails:", bills.filter(bill => 
    bill.sharedWithEmails && 
    bill.sharedWithEmails.includes(userEmail)
  ));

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
      <div className="min-h-screen isometric-town-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-white mb-2">
              Welcome back, {userEmail?.split('@')[0] || 'Tenant'}!
            </h1>
            {/* Debug: Uncomment to see user object after login */}
            {/* <pre>{JSON.stringify(userEmail, null, 2)}</pre> */}
            <p className="text-lg text-gray-200">
              Here's an overview of your bills and payments
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-violet-600/20 to-purple-700/20 backdrop-blur-sm rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300 border border-violet-500/30 hover:border-violet-400/50 hover:shadow-violet-500/25">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-violet-200 text-sm font-medium mb-1">Total Bills</p>
                  <p className="text-white text-3xl font-bold">{stats.totalBills}</p>
                  <div className="w-8 h-1 bg-gradient-to-r from-violet-400 to-purple-500 rounded-full mt-2"></div>
                </div>
                <div className="w-14 h-14 bg-gradient-to-br from-violet-500/30 to-purple-600/30 rounded-xl flex items-center justify-center backdrop-blur-sm border border-violet-400/20">
                  <svg className="w-7 h-7 text-violet-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-600/20 to-green-700/20 backdrop-blur-sm rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300 border border-emerald-500/30 hover:border-emerald-400/50 hover:shadow-emerald-500/25">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-emerald-200 text-sm font-medium mb-1">Paid Bills</p>
                  <p className="text-white text-3xl font-bold">{stats.paidBills}</p>
                  <div className="w-8 h-1 bg-gradient-to-r from-emerald-400 to-green-500 rounded-full mt-2"></div>
                </div>
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500/30 to-green-600/30 rounded-xl flex items-center justify-center backdrop-blur-sm border border-emerald-400/20">
                  <svg className="w-7 h-7 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-600/20 to-orange-700/20 backdrop-blur-sm rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300 border border-amber-500/30 hover:border-amber-400/50 hover:shadow-amber-500/25">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-amber-200 text-sm font-medium mb-1">Pending Bills</p>
                  <p className="text-white text-3xl font-bold">{stats.pendingBills}</p>
                  <div className="w-8 h-1 bg-gradient-to-r from-amber-400 to-orange-500 rounded-full mt-2"></div>
                </div>
                <div className="w-14 h-14 bg-gradient-to-br from-amber-500/30 to-orange-600/30 rounded-xl flex items-center justify-center backdrop-blur-sm border border-amber-400/20">
                  <svg className="w-7 h-7 text-amber-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-cyan-600/20 to-blue-700/20 backdrop-blur-sm rounded-2xl p-6 shadow-xl transform hover:scale-105 transition-all duration-300 border border-cyan-500/30 hover:border-cyan-400/50 hover:shadow-cyan-500/25">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-cyan-200 text-sm font-medium mb-1">Total Amount</p>
                  <p className="text-white text-3xl font-bold">₹{stats.totalAmount}</p>
                  <div className="w-8 h-1 bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full mt-2"></div>
                </div>
                <div className="w-14 h-14 bg-gradient-to-br from-cyan-500/30 to-blue-600/30 rounded-xl flex items-center justify-center backdrop-blur-sm border border-cyan-400/20">
                  <svg className="w-7 h-7 text-cyan-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="bg-black/40 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 mb-8">
            <div className="border-b border-white/20">
              <nav className="flex space-x-8 px-6">
                <button
                  onClick={() => setActiveTab('bills')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'bills'
                      ? 'border-violet-400 text-violet-300'
                      : 'border-transparent text-gray-200 hover:text-white hover:border-gray-400'
                  }`}
                >
                  My Bills ({bills.length})
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'history'
                      ? 'border-violet-400 text-violet-300'
                      : 'border-transparent text-gray-200 hover:text-white hover:border-gray-400'
                  }`}
                >
                  Bill Management
                </button>
                <button
                  onClick={() => setActiveTab('tracking')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all duration-200 ${
                    activeTab === 'tracking'
                      ? 'border-violet-400 text-violet-300'
                      : 'border-transparent text-gray-200 hover:text-white hover:border-gray-400'
                  }`}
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
                        <div className="bg-gradient-to-br from-indigo-600/10 to-purple-700/10 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-indigo-500/20 hover:border-indigo-400/30 transition-all duration-300">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                            <div className="relative">
                              <div className="absolute -inset-1 bg-gradient-to-r from-violet-600 to-purple-600 rounded-lg blur opacity-20"></div>
                              <div className="relative">
                                <h3 className="text-xl font-semibold text-white flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-br from-violet-500/30 to-purple-600/30 rounded-xl flex items-center justify-center backdrop-blur-sm border border-violet-400/20">
                                    <svg className="w-5 h-5 text-violet-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                  </div>
                                  Create Shared Bill
                                </h3>
                                <p className="text-sm text-gray-300 mt-2 ml-13">Split utility bills with roommates and track payments</p>
                              </div>
                            </div>
                            <button
                              onClick={() => setShowForm(!showForm)}
                              className="bg-gradient-to-r from-violet-600 to-purple-600 text-white px-8 py-3 rounded-xl font-medium shadow-lg hover:shadow-violet-500/25 transform hover:-translate-y-0.5 hover:scale-105 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-violet-500/50 mt-4 sm:mt-0 relative overflow-hidden group"
                            >
                              <div className="absolute inset-0 bg-gradient-to-r from-violet-700 to-purple-700 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
                              <div className="relative flex items-center">
                                <svg className="w-5 h-5 mr-2 transition-transform duration-200 group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showForm ? "M6 18L18 6M6 6l12 12" : "M12 6v6m0 0v6m0-6h6m-6 0H6"} />
                                </svg>
                                {showForm ? "Cancel" : "Create Shared Bill"}
                              </div>
                            </button>
                          </div>

                          {showForm && (
                            <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-xl p-6 border border-slate-600/30 backdrop-blur-sm">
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
                      </div>

                      {/* Filters Section */}
                      <div className="mb-6">
                        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 shadow-xl border border-white/20">
                          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-6">
                            <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4 lg:mb-0">
                              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                              </svg>
                              Filter Bills
                            </h3>
                            
                            <div className="flex items-center">
                              <label className="flex items-center gap-2 text-sm text-gray-300">
                                <input
                                  type="checkbox"
                                  checked={useAdvancedFilter}
                                  onChange={(e) => setUseAdvancedFilter(e.target.checked)}
                                  className="rounded border-white/30 bg-white/10 text-violet-600 focus:ring-violet-500"
                                />
                                Use Advanced Filtering (Backend)
                              </label>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                            <select
                              className="w-full px-4 py-3 border border-white/30 bg-white/10 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-200"
                              value={utilityFilter}
                              onChange={(e) => setUtilityFilter(e.target.value)}
                            >
                              {uniqueUtilities.map((utility) => (
                                <option key={utility} value={utility} className="bg-gray-800 text-white">
                                  {utility}
                                </option>
                              ))}
                            </select>

                            <select
                              className="w-full px-4 py-3 border border-white/30 bg-white/10 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-200"
                              value={statusFilter}
                              onChange={(e) => setStatusFilter(e.target.value)}
                            >
                              <option value="All" className="bg-gray-800 text-white">All Status</option>
                              <option value="Paid" className="bg-gray-800 text-white">Paid</option>
                              <option value="Unpaid" className="bg-gray-800 text-white">Unpaid</option>
                            </select>

                            <input
                              type="date"
                              className="w-full px-4 py-3 border border-white/30 bg-white/10 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-200 placeholder-gray-400"
                              value={startDate}
                              onChange={(e) => setStartDate(e.target.value)}
                              placeholder="Start Date"
                            />

                            <input
                              type="date"
                              className="w-full px-4 py-3 border border-white/30 bg-white/10 text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-200 placeholder-gray-400"
                              value={endDate}
                              onChange={(e) => setEndDate(e.target.value)}
                              placeholder="End Date"
                            />

                            <button
                              onClick={clearFilters}
                              className="bg-gray-600 text-white px-4 py-3 rounded-xl font-medium hover:bg-gray-700 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-gray-500/50 shadow-lg hover:shadow-xl transform hover:scale-105"
                            >
                              Clear Filters
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Bills List */}
                      {bills.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 max-w-md mx-auto">
                            <svg className="mx-auto h-12 w-12 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <h3 className="text-lg font-medium text-white mb-2">No bills found</h3>
                            <p className="text-gray-300 mb-4">
                              {!localStorage.getItem("token") 
                                ? "Please login to view your bills." 
                                : "No bills were found for your account. If you believe this is an error, please contact your admin or try creating a new bill."}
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
                        </div>
                      ) : filteredBills.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-8 max-w-md mx-auto">
                            <svg className="mx-auto h-12 w-12 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <h3 className="text-lg font-medium text-white mb-2">No bills match your filters</h3>
                            <p className="text-gray-300 mb-4">
                              Try adjusting your search criteria or clear the filters to see all bills.
                            </p>
                            <button
                              onClick={clearFilters}
                              className="bg-gray-600 text-white px-6 py-3 rounded-xl font-medium shadow-lg hover:shadow-gray-500/25 transform hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-gray-500/50"
                            >
                              Clear Filters
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {filteredBills.map((bill, index) => (
                            <div key={bill.id} className="bg-gradient-to-br from-slate-800/40 to-slate-900/40 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-slate-600/30 hover:border-slate-500/50 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] group">
                              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between mb-4">
                                <div className="flex-1">
                                  <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500/30 to-indigo-600/30 rounded-lg flex items-center justify-center backdrop-blur-sm border border-blue-400/20">
                                        <svg className="w-5 h-5 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                        </svg>
                                      </div>
                                      <h3 className="text-lg font-semibold text-white group-hover:text-blue-300 transition-colors duration-200">{bill.utilityName}</h3>
                                    </div>
                                    <span className={`inline-flex px-4 py-2 text-sm font-semibold rounded-full shadow-lg backdrop-blur-sm transition-all duration-200 ${
                                      bill.paid
                                        ? 'bg-gradient-to-r from-emerald-500/20 to-green-600/20 text-emerald-300 border border-emerald-500/40 shadow-emerald-500/25'
                                        : 'bg-gradient-to-r from-amber-500/20 to-orange-600/20 text-amber-300 border border-amber-500/40 shadow-amber-500/25'
                                    }`}>
                                      {bill.paid ? "✅ Paid" : "⏳ Unpaid"}
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-300 ml-13">
                                    Created by: {typeof bill.createdBy === 'object' ? (bill.createdBy?.email || bill.createdBy?.name || bill.createdBy?.username || 'Unknown') : bill.createdBy} ({bill.createdByRole})
                                  </p>
                                </div>
                                
                                <div className="flex gap-2 mt-4 sm:mt-0">
                                  {editingBillId === bill.id ? (
                                    <>
                                      <button
                                        onClick={() => handleEditSubmit(bill.id)}
                                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-all duration-200 shadow-lg hover:shadow-emerald-500/25 transform hover:scale-105"
                                      >
                                        Save
                                      </button>
                                      <button
                                        onClick={() => setEditingBillId(null)}
                                        className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 transition-all duration-200 shadow-lg hover:shadow-gray-500/25 transform hover:scale-105"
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
                                            className="bg-violet-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-violet-700 transition-all duration-200 shadow-lg hover:shadow-violet-500/25 transform hover:scale-105"
                                          >
                                            Edit
                                          </button>
                                          <button
                                            onClick={() => handleDeleteClick(bill)}
                                            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-all duration-200 shadow-lg hover:shadow-red-500/25 transform hover:scale-105"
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
                                      className="w-full px-4 py-3 border border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-200 bg-white/10 backdrop-blur-sm text-white placeholder-gray-400"
                                      placeholder="Utility Name"
                                    />
                                    <input
                                      type="number"
                                      name="amount"
                                      value={editForm.amount}
                                      onChange={handleEditChange}
                                      className="w-full px-4 py-3 border border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-200 bg-white/10 backdrop-blur-sm text-white placeholder-gray-400"
                                      placeholder="Amount"
                                    />
                                    <input
                                      type="date"
                                      name="dueDate"
                                      value={editForm.dueDate}
                                      onChange={handleEditChange}
                                      className="w-full px-4 py-3 border border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all duration-200 bg-white/10 backdrop-blur-sm text-white placeholder-gray-400"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                                    <div>
                                      <p className="text-sm text-gray-400">Amount</p>
                                      <p className="font-semibold text-lg text-white">₹{bill.amount}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-gray-400">Due Date</p>
                                      <p className="font-semibold text-white">{new Date(bill.dueDate).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-gray-400">Status</p>
                                      <p className={`font-semibold ${bill.paid ? 'text-emerald-400' : 'text-amber-400'}`}>
                                        {bill.paid ? "✅ Paid" : "❌ Unpaid"}
                                      </p>
                                    </div>
                                  </div>

                                  {bill.paid && bill.paymentDate && (
                                    <div className="mb-4 p-4 bg-emerald-500/10 backdrop-blur-sm rounded-lg border border-emerald-500/30">
                                      <p className="text-sm text-emerald-400 font-medium mb-2">Payment Details:</p>
                                      <p className="text-sm text-emerald-300">
                                        Paid on: {new Date(bill.paymentDate).toLocaleString()}
                                      </p>
                                      {bill.paymentId && (
                                        <p className="text-sm text-emerald-300">
                                          Payment ID: {bill.paymentId}
                                        </p>
                                      )}
                                      <div className="mt-3">
                                        <button
                                          onClick={() => handleDownloadReceipt(bill.id)}
                                          className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-all duration-200 shadow-lg hover:shadow-emerald-500/25 transform hover:scale-105"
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
                                      <p className="text-sm text-gray-400 mb-1">Shared with:</p>
                                      <p className="text-sm text-white">{bill.sharedWithEmails.join(", ")}</p>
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
                      <h3 className="text-xl font-semibold text-white mb-6">Bill Management</h3>
                      
                      {/* Summary Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-blue-500/20 backdrop-blur-sm rounded-xl p-6 flex flex-col items-center shadow border border-blue-300/30">
                          <span className="text-3xl font-bold text-blue-300">{bills.filter(b => {
                            const creatorEmail = b.createdBy ? (typeof b.createdBy === 'object' ? b.createdBy.email : b.createdBy) : null;
                            return creatorEmail === userEmail || creatorEmail === tenantEmail;
                          }).length}</span>
                          <span className="text-sm text-blue-200 mt-2">Bills Created</span>
                        </div>
                        <div className="bg-emerald-500/20 backdrop-blur-sm rounded-xl p-6 flex flex-col items-center shadow border border-emerald-300/30">
                          <span className="text-3xl font-bold text-emerald-300">{bills.filter(b => {
                            const creatorEmail = b.createdBy ? (typeof b.createdBy === 'object' ? b.createdBy.email : b.createdBy) : null;
                            return (creatorEmail === userEmail || creatorEmail === tenantEmail) && b.paid;
                          }).length}</span>
                          <span className="text-sm text-emerald-200 mt-2">Paid Bills</span>
                        </div>
                        <div className="bg-amber-500/20 backdrop-blur-sm rounded-xl p-6 flex flex-col items-center shadow border border-amber-300/30">
                          <span className="text-3xl font-bold text-amber-300">{bills.filter(b => {
                            const creatorEmail = b.createdBy ? (typeof b.createdBy === 'object' ? b.createdBy.email : b.createdBy) : null;
                            return (creatorEmail === userEmail || creatorEmail === tenantEmail) && !b.paid;
                          }).length}</span>
                          <span className="text-sm text-amber-200 mt-2">Pending Bills</span>
                        </div>
                        <div className="bg-purple-500/20 backdrop-blur-sm rounded-xl p-6 flex flex-col items-center shadow border border-purple-300/30">
                          <span className="text-3xl font-bold text-purple-300">₹{bills.filter(b => {
                            const creatorEmail = b.createdBy ? (typeof b.createdBy === 'object' ? b.createdBy.email : b.createdBy) : null;
                            return (creatorEmail === userEmail || creatorEmail === tenantEmail) && b.paid;
                          }).reduce((sum, b) => sum + Number(b.amount), 0).toFixed(2)}</span>
                          <span className="text-sm text-purple-200 mt-2">Total Collected</span>
                        </div>
                      </div>

                      {/* Bills Management Table */}
                      <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-white/20">
                        <h4 className="text-lg font-semibold text-white mb-4">My Created Bills</h4>
                        {bills.filter(bill => {
                          const creatorEmail = bill.createdBy ? (typeof bill.createdBy === 'object' ? bill.createdBy.email : bill.createdBy) : null;
                          return creatorEmail === userEmail || creatorEmail === tenantEmail;
                        }).length === 0 ? (
                          <div className="text-center py-12">
                            <svg className="mx-auto h-12 w-12 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <h3 className="text-lg font-medium text-white mb-2">No bills created yet</h3>
                            <p className="text-gray-200 mb-4">Create your first bill to get started with bill management.</p>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                              <thead className="bg-black/50 backdrop-blur-sm">
                                <tr>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Utility</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Amount</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Due Date</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Status</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Shared With</th>
                                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="bg-black/60 backdrop-blur-sm divide-y divide-white/20">
                                {bills.filter(bill => {
                                  const creatorEmail = bill.createdBy ? (typeof bill.createdBy === 'object' ? bill.createdBy.email : bill.createdBy) : null;
                                  return creatorEmail === userEmail || creatorEmail === tenantEmail;
                                }).map((bill) => (
                                  <tr key={bill.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-white font-medium">{bill.utilityName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-white font-medium">₹{bill.amount}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-200">{bill.dueDate ? new Date(bill.dueDate).toLocaleDateString() : '-'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                        bill.paid ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-white'
                                      }`}>
                                        {bill.paid ? 'Paid' : 'Pending'}
                                      </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-200 text-sm">
                                      {bill.sharedWithEmails && bill.sharedWithEmails.length > 0 
                                        ? bill.sharedWithEmails.join(', ') 
                                        : 'None'
                                      }
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap space-x-2">
                                      {!bill.paid && (
                                        <>
                                          <button 
                                            onClick={() => handleEditClick(bill)} 
                                            className="text-violet-300 hover:text-violet-200 transition-colors duration-200 text-sm font-medium"
                                          >
                                            Edit
                                          </button>
                                          <button 
                                            onClick={() => handleDeleteClick(bill)} 
                                            className="text-red-300 hover:text-red-200 transition-colors duration-200 text-sm font-medium"
                                          >
                                            Delete
                                          </button>
                                        </>
                                      )}
                                      {bill.paid && bill.paymentId && (
                                        <button 
                                          onClick={() => handleDownloadReceipt(bill.id)} 
                                          className="text-emerald-300 hover:text-emerald-200 transition-colors duration-200 text-sm font-medium"
                                        >
                                          Download Receipt
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                    </div>
                  )}

                  {activeTab === 'tracking' && (
                    <div>
                      <h3 className="text-xl font-semibold text-white mb-6">Payment Tracking</h3>
                      
                      <div className="bg-black/40 backdrop-blur-sm rounded-xl p-6 shadow-xl border border-white/20">
                        <h4 className="text-lg font-semibold text-white mb-4">Bills Shared With Me</h4>
                        <div className="text-center py-12">
                          <svg className="mx-auto h-12 w-12 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <h3 className="text-lg font-medium text-white mb-2">No shared bills found</h3>
                          <p className="text-gray-200 mb-4">You have no bills shared with you to pay.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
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
      </div>
    </>
  );
}
