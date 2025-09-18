// src/components/RazorpayCheckoutButton.jsx
import React, { useEffect, useState } from 'react';
import { createOrder, verifyPayment } from '../api/payments';
import { toast } from 'react-toastify';

const RazorpayCheckoutButton = ({ amountRupees = 0, billId, onSuccess }) => {
  const [isRazorpayLoaded, setIsRazorpayLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check if Razorpay is loaded
    const checkRazorpay = () => {
      if (window.Razorpay && typeof window.Razorpay === 'function') {
        setIsRazorpayLoaded(true);
        console.log('Razorpay SDK loaded successfully');
      } else {
        console.warn('Razorpay SDK not loaded yet, retrying...');
        // Retry after a short delay
        setTimeout(checkRazorpay, 500);
      }
    };

    // Initial check
    checkRazorpay();

    // Also listen for script load event
    const script = document.querySelector('script[src*="checkout.razorpay.com"]');
    if (script) {
      script.addEventListener('load', () => {
        console.log('Razorpay script loaded via event listener');
        setIsRazorpayLoaded(true);
      });
      script.addEventListener('error', () => {
        console.error('Failed to load Razorpay script');
        toast.error('Failed to load payment gateway. Please refresh the page.');
      });
    }
  }, []);

  const handlePayment = async () => {
    try {
      // Check if Razorpay is loaded
      if (!isRazorpayLoaded) {
        toast.error('Payment gateway is still loading. Please wait a moment and try again.');
        return;
      }

      if (!window.Razorpay || typeof window.Razorpay !== 'function') {
        toast.error('Payment gateway not available. Please refresh the page and try again.');
        return;
      }

      setIsLoading(true);
      console.log("Starting payment process...");
      console.log("Amount:", amountRupees, "BillId:", billId);
      
      // Check if user is authenticated
      const token = localStorage.getItem("token");
      const email = localStorage.getItem("email");
      const role = localStorage.getItem("role");
      
      console.log("Auth check - Token:", token ? "exists" : "missing");
      console.log("Auth check - Email:", email);
      console.log("Auth check - Role:", role);
      
      if (!token) {
        toast.error("Please login again to make payment");
        return;
      }

      // Create order on backend
      console.log("Creating order...");
      const orderResponse = await createOrder(amountRupees, billId);
      console.log("Order created:", orderResponse);
      
      const order = orderResponse;

      const options = {
        key: 'rzp_test_2wE75fVTaHTxoF', // 🔁 Replace with your test key
        amount: order.amount * 100, // Razorpay expects paise
        currency: order.currency,
        name: 'Tenant Utility',
        description: 'Utility Bill Payment',
        order_id: order.orderId,
        handler: async function (response) {
          try {
            console.log("Payment successful, verifying...");
            // Verify payment on backend
            const verificationData = {
              billId: billId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              paymentId: response.razorpay_payment_id, // Ensure always sent
              orderId: response.razorpay_order_id      // Ensure always sent
            };

            await verifyPayment(verificationData);
            toast.success('Payment successful! Bill has been marked as paid.');
            
            if (onSuccess) onSuccess(); // refresh UI
          } catch (error) {
            toast.error('Payment verification failed: ' + error.message);
            console.error('Payment verification error:', error);
          }
        },
        prefill: {
          name: localStorage.getItem('name') || 'User',
          email: localStorage.getItem('email') || 'user@example.com',
          contact: '9999999999',
        },
        theme: {
          color: '#3399cc',
        },
        modal: {
          ondismiss: function() {
            toast.info('Payment cancelled');
          }
        }
      };

      console.log("Creating Razorpay instance with options:", options);
      const rzp = new window.Razorpay(options);
      console.log("Razorpay instance created:", rzp);
      rzp.open();
    } catch (err) {
      console.error("Payment initialization error:", err);
      
      // Parse error message to provide better user feedback
      let errorMessage = err.message;
      
      if (err.message.includes("401")) {
        toast.error("Authentication failed. Please login again.");
      } else if (err.message.includes("403")) {
        toast.error("Access denied. You don't have permission to make payments.");
      } else if (err.message.includes("Amount limit exceeded") || err.message.includes("Amount too high")) {
        toast.error("Payment amount is too high. Maximum allowed amount is ₹1,00,000.");
      } else if (err.message.includes("Invalid amount")) {
        toast.error("Please enter a valid amount greater than ₹0.");
      } else if (err.message.includes("Amount exceeds maximum amount allowed")) {
        toast.error("Payment amount exceeds the maximum limit. Please contact support for larger payments.");
      } else {
        // Try to extract specific error message from the response
        try {
          const errorData = JSON.parse(err.message.split(' - ')[1] || '{}');
          if (errorData.message) {
            toast.error(errorData.message);
          } else {
            toast.error('Payment initialization failed: ' + errorMessage);
          }
        } catch (parseError) {
          toast.error('Payment initialization failed: ' + errorMessage);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading state or disabled state if Razorpay is not loaded
  if (!isRazorpayLoaded) {
    return (
      <button
        disabled
        className="bg-gray-400 text-white px-6 py-3 rounded-xl font-medium cursor-not-allowed"
      >
        <div className="flex items-center space-x-2">
          <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Loading Payment Gateway...</span>
        </div>
      </button>
    );
  }

  return (
    <button
      onClick={handlePayment}
      disabled={isLoading}
      className={`${
        isLoading 
          ? 'bg-gray-400 cursor-not-allowed' 
          : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:shadow-emerald-500/25 transform hover:-translate-y-0.5'
      } text-white px-6 py-3 rounded-xl font-medium shadow-lg transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/50`}
    >
      <div className="flex items-center space-x-2">
        {isLoading ? (
          <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
          </svg>
        )}
        <span>
          {isLoading ? 'Processing...' : `Pay ₹${amountRupees.toLocaleString('en-IN')}`}
        </span>
      </div>
    </button>
  );
};

export default RazorpayCheckoutButton;
