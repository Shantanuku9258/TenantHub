import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import AdminBillForm from "../components/AdminBillForm";
import { PaidVsUnpaidChart, MonthlyRevenueChart, UtilityBreakdownChart } from "../components/AnalyticsCharts";
import { getMyBills, filterBills, updateBill, deleteBill, getTotalBills, getTotalAmount, getPaidVsUnpaidStats, getMonthlyRevenue, getUtilityBreakdown } from "../api/bills";
import { toast } from "react-toastify";

export default function AdminDashBoard() {
  const [utilities, setUtilities] = useState([
    { id: 1, name: "Electricity", rate: 5 },
    { id: 2, name: "Water", rate: 2 },
  ]);
  const [bills, setBills] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [editingBillId, setEditingBillId] = useState(null);
  const [editForm, setEditForm] = useState({
    tenantEmail: "",
    utilityName: "",
    amount: "",
    dueDate: "",
    paid: false,
    sharedWithEmails: [],
  });

  // Analytics states
  const [analyticsData, setAnalyticsData] = useState({
    totalBills: {},
    totalAmount: {},
    paidVsUnpaid: {},
    monthlyRevenue: {},
    utilityBreakdown: {},
  });
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Filter states
  const [utilityFilter, setUtilityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [tenantFilter, setTenantFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [useAdvancedFilter, setUseAdvancedFilter] = useState(false);

  const adminEmail = localStorage.getItem("email");

  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      const [
        totalBillsData,
        totalAmountData,
        paidVsUnpaidData,
        monthlyRevenueData,
        utilityBreakdownData
      ] = await Promise.all([
        getTotalBills(),
        getTotalAmount(),
        getPaidVsUnpaidStats(),
        getMonthlyRevenue(),
        getUtilityBreakdown()
      ]);

      setAnalyticsData({
        totalBills: totalBillsData,
        totalAmount: totalAmountData,
        paidVsUnpaid: paidVsUnpaidData,
        monthlyRevenue: monthlyRevenueData,
        utilityBreakdown: utilityBreakdownData,
      });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      toast.error("Failed to fetch analytics data");
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const fetchBills = async () => {
    try {
      const response = await getMyBills(adminEmail);
      const adminBills = response.filter(
        (bill) => bill.createdByRole === "ADMIN"
      );
      setBills(adminBills);
      setFilteredBills(adminBills);
    } catch (error) {
      console.error("Error fetching admin bills:", error);
      toast.error("Failed to fetch bills");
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

        const response = await filterBills(adminEmail, filters);
        const adminBills = response.filter(
          (bill) => bill.createdByRole === "ADMIN"
        );
        setFilteredBills(adminBills);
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

      if (tenantFilter !== "All") {
        filtered = filtered.filter((bill) => bill.tenantEmail === tenantFilter);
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
    fetchAnalytics();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [bills, utilityFilter, statusFilter, tenantFilter, startDate, endDate, useAdvancedFilter]);

  const handleEditClick = (bill) => {
    setEditingBillId(bill.id);
    setEditForm({
      tenantEmail: bill.tenantEmail,
      utilityName: bill.utilityName,
      amount: bill.amount.toString(),
      dueDate: bill.dueDate,
      paid: bill.paid,
      sharedWithEmails: bill.sharedWithEmails || [],
    });
  };

  const handleEditChange = (e) => {
    const { name, value, type, checked } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEditSubmit = async (id) => {
    try {
      const billData = {
        tenantEmail: editForm.tenantEmail,
        utilityName: editForm.utilityName,
        amount: parseFloat(editForm.amount),
        dueDate: editForm.dueDate,
        paid: editForm.paid,
        sharedWithEmails: editForm.sharedWithEmails,
      };

      await updateBill(id, billData);
      setEditingBillId(null);
      fetchBills();
      fetchAnalytics(); // Refresh analytics after update
      toast.success("Bill updated successfully");
    } catch (error) {
      console.error("Error updating bill:", error);
      toast.error("Failed to update bill");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this bill?")) return;
    
    try {
      await deleteBill(id);
      fetchBills();
      fetchAnalytics(); // Refresh analytics after delete
      toast.success("Bill deleted successfully");
    } catch (error) {
      console.error("Error deleting bill:", error);
      toast.error("Failed to delete bill");
    }
  };

  const clearFilters = () => {
    setUtilityFilter("All");
    setStatusFilter("All");
    setTenantFilter("All");
    setStartDate("");
    setEndDate("");
    setUseAdvancedFilter(false);
  };

  const uniqueUtilities = ["All", ...new Set(bills.map((bill) => bill.utilityName))];
  const uniqueTenants = ["All", ...new Set(bills.map((bill) => bill.tenantEmail))];

  return (
    <>
      <Navbar />
      <div className="min-h-screen isometric-town-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-3xl font-bold mb-6 text-white">Admin Dashboard</h1>
          {/* Debug: Uncomment to see user object after login */}
          {/* <pre>{JSON.stringify(adminEmail, null, 2)}</pre> */}

          {/* Analytics Section */}
          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Analytics Overview</h2>
            
            {analyticsLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="bg-white p-6 rounded-lg shadow animate-pulse">
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-8 bg-gray-200 rounded"></div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Analytics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                  <div className="bg-black/40 backdrop-blur-sm p-6 rounded-lg shadow border border-white/10">
                    <h3 className="text-lg font-semibold text-white">Total Bills</h3>
                    <p className="text-3xl font-bold text-blue-400">{analyticsData.totalBills.totalBills || 0}</p>
                    <p className="text-sm text-gray-300">
                      Admin: {analyticsData.totalBills.adminBills || 0} | Tenant: {analyticsData.totalBills.tenantBills || 0}
                    </p>
                  </div>
                  
                  <div className="bg-black/40 backdrop-blur-sm p-6 rounded-lg shadow border border-white/10">
                    <h3 className="text-lg font-semibold text-white">Total Amount</h3>
                    <p className="text-3xl font-bold text-green-400">₹{(analyticsData.totalAmount.totalAmount || 0).toLocaleString()}</p>
                    <p className="text-sm text-gray-300">
                      Collected: ₹{(analyticsData.totalAmount.totalCollected || 0).toLocaleString()}
                    </p>
                  </div>
                  
                  <div className="bg-black/40 backdrop-blur-sm p-6 rounded-lg shadow border border-white/10">
                    <h3 className="text-lg font-semibold text-white">Pending Amount</h3>
                    <p className="text-3xl font-bold text-red-400">₹{(analyticsData.totalAmount.totalPending || 0).toLocaleString()}</p>
                    <p className="text-sm text-gray-300">
                      {analyticsData.paidVsUnpaid.unpaid || 0} unpaid bills
                    </p>
                  </div>
                  
                  <div className="bg-black/40 backdrop-blur-sm p-6 rounded-lg shadow border border-white/10">
                    <h3 className="text-lg font-semibold text-white">Payment Rate</h3>
                    <p className="text-3xl font-bold text-purple-400">
                      {analyticsData.paidVsUnpaid.total > 0 
                        ? Math.round((analyticsData.paidVsUnpaid.paid / analyticsData.paidVsUnpaid.total) * 100)
                        : 0}%
                    </p>
                    <p className="text-sm text-gray-300">
                      {analyticsData.paidVsUnpaid.paid || 0} of {analyticsData.paidVsUnpaid.total || 0} paid
                    </p>
                  </div>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                  <PaidVsUnpaidChart data={analyticsData.paidVsUnpaid} />
                  <MonthlyRevenueChart data={analyticsData.monthlyRevenue} />
                </div>
                
                <div className="grid grid-cols-1 gap-6 mb-6">
                  <UtilityBreakdownChart data={analyticsData.utilityBreakdown} />
                </div>
              </>
            )}
          </section>

          {/* Utility Table Section */}
          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Manage Utilities</h2>
            <div className="bg-black/40 backdrop-blur-sm shadow rounded overflow-hidden border border-white/10">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold text-gray-700">Utility</th>
                    <th className="py-3 px-4 text-left font-semibold text-gray-700">Rate (per unit)</th>
                  </tr>
                </thead>
                <tbody>
                  {utilities.map((util) => (
                    <tr key={util.id} className="border-t">
                      <td className="py-3 px-4">{util.name}</td>
                      <td className="py-3 px-4">₹{util.rate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Bill Creation Section */}
          <section className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Create Bill for Tenant</h2>
            <div className="bg-black/40 backdrop-blur-sm p-6 rounded shadow border border-white/10">
              <AdminBillForm onSuccess={() => {
                fetchBills();
                fetchAnalytics();
              }} />
            </div>
          </section>

          {/* Admin Bills List */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Bills Issued</h2>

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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                <select
                  className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                </select>

                <select
                  className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={tenantFilter}
                  onChange={(e) => setTenantFilter(e.target.value)}
                >
                  {uniqueTenants.map((tenant) => (
                    <option key={tenant} value={tenant}>
                      {tenant}
                    </option>
                  ))}
                </select>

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

                <button
                  onClick={clearFilters}
                  className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Bills List */}
            {filteredBills.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No bills found.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBills.map((bill) => (
                  <div key={bill.id} className="bg-white p-6 rounded shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold">{bill.utilityName}</h3>
                        <p className="text-gray-600">Tenant: {bill.tenantEmail}</p>
                        <p className="text-sm text-gray-500">
                          Created by: {bill.createdBy} ({bill.createdByRole})
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {editingBillId === bill.id ? (
                          <>
                            <button
                              onClick={() => handleEditSubmit(bill.id)}
                              className="px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingBillId(null)}
                              className="px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEditClick(bill)}
                              className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(bill.id)}
                              className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {editingBillId === bill.id ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <input
                            type="email"
                            name="tenantEmail"
                            value={editForm.tenantEmail}
                            onChange={handleEditChange}
                            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Tenant Email"
                          />
                          <input
                            type="text"
                            name="utilityName"
                            value={editForm.utilityName}
                            onChange={handleEditChange}
                            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Utility Name"
                          />
                          <input
                            type="number"
                            name="amount"
                            value={editForm.amount}
                            onChange={handleEditChange}
                            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Amount"
                          />
                          <input
                            type="date"
                            name="dueDate"
                            value={editForm.dueDate}
                            onChange={handleEditChange}
                            className="px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            name="paid"
                            checked={editForm.paid}
                            onChange={handleEditChange}
                            className="rounded"
                          />
                          <label>Mark as Paid</label>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-500">Amount</p>
                            <p className="font-semibold text-lg">₹{bill.amount}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Due Date</p>
                            <p className="font-semibold">{new Date(bill.dueDate).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Status</p>
                            <p className={`font-semibold ${bill.paid ? 'text-green-600' : 'text-red-600'}`}>
                              {bill.paid ? "✅ Paid" : "❌ Unpaid"}
                            </p>
                          </div>
                        </div>

                        {bill.paid && bill.paymentDate && (
                          <div className="mt-4 p-3 bg-green-50 rounded border border-green-200">
                            <p className="text-sm text-green-700">
                              <strong>Payment Details:</strong>
                            </p>
                            <p className="text-sm text-green-600">
                              Paid on: {new Date(bill.paymentDate).toLocaleString()}
                            </p>
                            {bill.paymentId && (
                              <p className="text-sm text-green-600">
                                Payment ID: {bill.paymentId}
                              </p>
                            )}
                            {bill.orderId && (
                              <p className="text-sm text-green-600">
                                Order ID: {bill.orderId}
                              </p>
                            )}
                          </div>
                        )}

                        {bill.sharedWithEmails && bill.sharedWithEmails.length > 0 && (
                          <div className="mt-4">
                            <p className="text-sm text-gray-500">Shared with:</p>
                            <p className="text-sm">{bill.sharedWithEmails.join(", ")}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
