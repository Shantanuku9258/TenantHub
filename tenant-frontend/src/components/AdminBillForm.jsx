import React, { useState, useEffect } from 'react';
import { createBill } from '../api/bills';
import { toast } from 'react-toastify';

function AdminBillForm({ onSuccess }) {
  const [utilityName, setUtilityName] = useState('');
  const [customUtilityName, setCustomUtilityName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [billType, setBillType] = useState('INDIVIDUAL'); // INDIVIDUAL or SHARED
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const utilityOptions = [
    'Electricity',
    'Water',
    'Gas',
    'Internet',
    'Maintenance',
    'Rent',
    'Other'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const finalUtilityName = utilityName === 'Other' ? customUtilityName : utilityName;
      
      if (!finalUtilityName.trim()) {
        toast.error('Please enter a utility name');
        return;
      }

      const billData = {
        utilityName: finalUtilityName,
        amount: parseFloat(amount),
        dueDate: dueDate,
        description: description,
        billType: billType
      };

      await createBill(billData);
      toast.success('Bill created successfully!');
      
      // Reset form
      setUtilityName('');
      setCustomUtilityName('');
      setAmount('');
      setDueDate('');
      setDescription('');
      setBillType('INDIVIDUAL');
      
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error creating bill:', error);
      toast.error(error.message || 'Failed to create bill');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Create Bill</h3>
        <p className="text-sm text-gray-600">Create a new utility bill</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Utility Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Utility Name *
          </label>
          <select
            value={utilityName}
            onChange={(e) => setUtilityName(e.target.value)}
            required
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          >
            <option value="">Select utility</option>
            {utilityOptions.map(option => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {/* Custom Utility Name */}
        {utilityName === 'Other' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Custom Utility Name *
            </label>
            <input
              type="text"
              value={customUtilityName}
              onChange={(e) => setCustomUtilityName(e.target.value)}
              required
              placeholder="Enter custom utility name"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            />
          </div>
        )}

        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amount (₹) *
          </label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            min="0"
            step="0.01"
            placeholder="Enter amount"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Due Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Due Date *
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Bill Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Bill Type *
          </label>
          <select
            value={billType}
            onChange={(e) => setBillType(e.target.value)}
            required
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          >
            <option value="INDIVIDUAL">Individual</option>
            <option value="SHARED">Shared</option>
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="3"
            placeholder="Enter bill description (optional)"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create Bill'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminBillForm;
