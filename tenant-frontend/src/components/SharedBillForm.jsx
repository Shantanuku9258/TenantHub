import React, { useState } from 'react';
import { createSharedBill } from '../api/bills';
import { toast } from 'react-toastify';

function SharedBillForm({ onSuccess }) {
  const [utilityName, setUtilityName] = useState('');
  const [customUtilityName, setCustomUtilityName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [sharedEmails, setSharedEmails] = useState([]);
  const [emailError, setEmailError] = useState('');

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
    const email = emailInput.trim().toLowerCase();
    if (!email) return;
    if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      return;
    }
    const myEmail = localStorage.getItem('email');
    if (email === myEmail) {
      setEmailError('You cannot share a bill with yourself.');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sharedEmails.length === 0) {
      toast.error('Please add at least one email to share the bill with.');
      return;
    }
    const finalUtilityName = utilityName === 'Other' ? customUtilityName : utilityName;
    if (utilityName === 'Other' && !customUtilityName.trim()) {
      toast.error('Please specify the utility type');
      return;
    }
    const billData = {
      utilityName: finalUtilityName,
      amount: parseFloat(amount),
      dueDate: dueDate ? new Date(dueDate).toISOString().split('T')[0] : '',
      billType: 'SHARED',
      description: description.trim(),
      sharedTenantEmails: sharedEmails,
    };
    console.log('Submitting billData:', billData);
    try {
      await createSharedBill(billData);
      toast.success('Shared bill created successfully!');
      if (onSuccess) onSuccess();
      setUtilityName('');
      setCustomUtilityName('');
      setAmount('');
      setDueDate('');
      setDescription('');
      setSharedEmails([]);
      setEmailInput('');
      setEmailError('');
    } catch (error) {
      console.error('Error creating shared bill:', error);
      let errorMessage = 'Error creating shared bill';
      if (error.message && error.message.includes('HTTP')) {
        if (error.message.includes('400')) {
          errorMessage = 'Invalid data provided. Please check your inputs.';
        } else if (error.message.includes('401')) {
          errorMessage = 'Authentication required. Please log in again.';
        } else if (error.message.includes('403')) {
          errorMessage = 'You do not have permission to create shared bills.';
        } else if (error.message.includes('500')) {
          errorMessage = 'Server error. Please try again later.';
        }
      }
      toast.error(errorMessage);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Create Shared Bill</h3>
        <p className="text-sm text-gray-600">Create a bill and share it with multiple tenants</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Utility Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Utility Type
          </label>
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
        {/* Custom Utility Name */}
        {utilityName === 'Other' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Custom Utility Name
            </label>
            <input
              type="text"
              value={customUtilityName}
              onChange={(e) => setCustomUtilityName(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>
        )}
        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Amount (₹)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">₹</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              step="0.01"
              min="0"
              className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              placeholder="0.00"
            />
          </div>
        </div>
        {/* Due Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Due Date
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
            min={new Date().toISOString().split('T')[0]}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>
        {/* Description (optional) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description (optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            placeholder="Add a note or description (optional)"
            rows={2}
          />
        </div>
        {/* Email Sharing Section */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Share with Tenants
          </label>
          <div className="space-y-3">
            {/* Email Tags Display */}
            {sharedEmails.length > 0 && (
              <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                {sharedEmails.map((email, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium"
                  >
                    <span>{email}</span>
                    <button
                      type="button"
                      onClick={() => removeEmail(index)}
                      className="ml-1 hover:bg-blue-200 rounded-full p-0.5 transition-colors"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            {/* Email Input */}
            <div className="relative">
              <div className="flex items-center border border-gray-300 rounded-lg focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
                <input
                  type="email"
                  value={emailInput}
                  onChange={handleEmailInputChange}
                  onKeyDown={handleEmailInputKeyDown}
                  className="flex-1 px-3 py-3 border-0 focus:outline-none focus:ring-0 bg-transparent"
                  placeholder="Enter email address and press Enter or comma"
                />
                <button
                  type="button"
                  onClick={addEmail}
                  className="flex-shrink-0 px-4 py-3 text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  Add
                </button>
              </div>
              {emailError && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  {emailError}
                </p>
              )}
            </div>
            <p className="text-xs text-gray-500">
              Press Enter or comma to add emails. You can add multiple tenants to share this bill.
            </p>
          </div>
        </div>
        {/* Submit Button */}
        <button 
          type="submit" 
          className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Create Shared Bill
          </div>
        </button>
      </form>
    </div>
  );
}

export default SharedBillForm;
