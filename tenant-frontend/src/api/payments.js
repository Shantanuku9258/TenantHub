const API_BASE_URL = "http://localhost:8080/api";

// Helper function to refresh token
const refreshTokenIfNeeded = async () => {
  try {
    const refreshToken = localStorage.getItem("refreshToken");
    if (!refreshToken) {
      throw new Error("No refresh token available");
    }

    const response = await fetch(`${API_BASE_URL.replace('/api', '')}/api/v1/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Update stored tokens
    localStorage.setItem("token", data.accessToken || data.token);
    if (data.refreshToken) {
      localStorage.setItem("refreshToken", data.refreshToken);
    }
    
    return data.accessToken || data.token;
  } catch (error) {
    console.error("Token refresh failed:", error);
    // Clear tokens on refresh failure
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    throw error;
  }
};

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  if (!token) {
    console.warn("No authentication token found");
    return {
      "Content-Type": "application/json",
    };
  }
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`,
  };
};

// Create a Razorpay order
export async function createOrder(amount, billId = null) {
  try {
    console.log("Creating order with amount:", amount, "billId:", billId);
    
    // Ensure amount is an integer
    const amountInt = Math.round(parseFloat(amount));
    console.log("Amount converted to integer:", amountInt);
    
    const params = new URLSearchParams();
    params.append('amount', amountInt.toString());
    if (billId) {
      params.append('billId', billId.toString());
    }

    let headers = await getAuthHeaders();
    console.log("Request headers:", headers);

    let response = await fetch(`${API_BASE_URL}/payment/create-order?${params}`, {
      method: "POST",
      headers: headers,
    });

    console.log("Response status:", response.status);
    console.log("Response headers:", response.headers);

    // If 401, try to refresh token and retry
    if (response.status === 401) {
      console.log("Token expired, attempting to refresh...");
      try {
        await refreshTokenIfNeeded();
        headers = await getAuthHeaders();
        
        response = await fetch(`${API_BASE_URL}/payment/create-order?${params}`, {
          method: "POST",
          headers: headers,
        });
        
        console.log("Retry response status:", response.status);
      } catch (refreshError) {
        console.error("Token refresh failed:", refreshError);
        throw new Error("Authentication failed. Please login again.");
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error response body:", errorText);
      throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    console.log("Order created successfully:", result);
    return result;
  } catch (error) {
    console.error("Error creating order:", error);
    throw error;
  }
}

// Verify payment with Razorpay
export async function verifyPayment(paymentData) {
  try {
    console.log("Verifying payment with data:", paymentData);
    
    const response = await fetch(`${API_BASE_URL}/payment/verify`, {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error verifying payment:", error);
    throw error;
  }
}

// Get order details
export async function getOrderDetails(orderId) {
  try {
    const response = await fetch(`${API_BASE_URL}/payment/order/${orderId}`, {
      method: "GET",
      headers: await getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching order details:", error);
    throw error;
  }
}

// Get payment history for a tenant
export async function getPaymentHistory() {
  try {
    const response = await fetch(`${API_BASE_URL}/payment/history`, {
      method: "GET",
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      throw new Error("Failed to fetch payment history");
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching payment history:", error);
    throw error;
  }
}

// Get payment history with filters
export async function getPaymentHistoryWithFilters(email, filters = {}) {
  try {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== "") {
        params.append(key, value);
      }
    });

    const response = await fetch(`${API_BASE_URL}/payment/history/${email}/filter?${params}`, {
      method: "GET",
      headers: await getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching filtered payment history:", error);
    throw error;
  }
}

// Download receipt for a bill
export async function downloadBillReceipt(billId) {
  try {
    const response = await fetch(`${API_BASE_URL}/payment/receipt/${billId}`, {
      method: "GET",
      headers: await getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt_${billId}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    return true;
  } catch (error) {
    console.error("Error downloading receipt:", error);
    throw error;
  }
}

// Get all payments for the current user
export async function getMyPayments() {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/my-payments`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching my payments:", error);
    return [];
  }
}

// Get payments by role (ADMIN/OWNER or TENANT)
export async function getPaymentsByRole(role) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/role/${role}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching payments by role:", error);
    return [];
  }
}

// Get payments for a specific bill
export async function getPaymentsByBill(billId) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/bill/${billId}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching payments by bill:", error);
    return [];
  }
}

// Get payment by ID
export async function getPaymentById(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/${id}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching payment by ID:", error);
    throw error;
  }
}

// Create a new payment
export async function createPayment(paymentData) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating payment:", error);
    throw error;
  }
}

// Update a payment
export async function updatePayment(id, paymentData) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating payment:", error);
    throw error;
  }
}

// Delete a payment
export async function deletePayment(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting payment:", error);
    throw error;
  }
}

// Get payment statistics
export async function getPaymentStats() {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/stats`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching payment stats:", error);
    return {};
  }
}

// Download payment receipt
export async function downloadPaymentReceipt(paymentId) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/${paymentId}/receipt`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${paymentId}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    return true;
  } catch (error) {
    console.error("Error downloading receipt:", error);
    throw error;
  }
}

// Process Razorpay payment
export async function processRazorpayPayment(paymentData) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/razorpay`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error processing Razorpay payment:", error);
    throw error;
  }
}

// Verify payment by ID
export async function verifyPaymentById(paymentId, verificationData) {
  try {
    const response = await fetch(`${API_BASE_URL}/payments/${paymentId}/verify`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(verificationData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error verifying payment:", error);
    throw error;
  }
} 