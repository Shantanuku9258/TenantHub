const API_BASE_URL = "http://localhost:8080/api";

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

// Get all bills for the current user
export async function getMyBills() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.warn("No authentication token found");
      throw new Error("Authentication required");
    }

    // Fetch both bills created by user and bills shared with user
    const [myBillsResponse, sharedBillsResponse] = await Promise.all([
      fetch(`${API_BASE_URL}/bills/my-bills`, {
        method: "GET",
        headers: getAuthHeaders(),
      }),
      fetch(`${API_BASE_URL}/bills/shared-with-me`, {
        method: "GET",
        headers: getAuthHeaders(),
      })
    ]);

    if (myBillsResponse.status === 401 || sharedBillsResponse.status === 401) {
      console.warn("Authentication failed - token may be expired");
      localStorage.removeItem("token");
      localStorage.removeItem("email");
      localStorage.removeItem("role");
      throw new Error("Authentication expired");
    }

    if (myBillsResponse.status === 403 || sharedBillsResponse.status === 403) {
      console.warn("Access denied - insufficient permissions");
      throw new Error("Access denied");
    }

    if (!myBillsResponse.ok || !sharedBillsResponse.ok) {
      throw new Error(`HTTP error: ${myBillsResponse.status} or ${sharedBillsResponse.status}`);
    }

    const myBills = await myBillsResponse.json();
    const sharedBills = await sharedBillsResponse.json();
    
    // Combine both arrays and remove duplicates based on bill ID
    const allBills = [...(myBills || []), ...(sharedBills || [])];
    const uniqueBills = allBills.filter((bill, index, self) => 
      index === self.findIndex(b => b.id === bill.id)
    );
    
    console.log("My Bills API response:", myBills);
    console.log("Shared Bills API response:", sharedBills);
    console.log("Combined unique bills:", uniqueBills);
    
    return uniqueBills;
  } catch (error) {
    console.error("Error fetching my bills:", error);
    if (error.message === "Authentication required" || error.message === "Authentication expired") {
      throw error;
    }
    return [];
  }
}

// Get bills by role (ADMIN/OWNER or TENANT)
export async function getBillsByRole(role) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/role/${role}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching bills by role:", error);
    return [];
  }
}

// Create a new bill
export async function createBill(billData) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(billData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating bill:", error);
    throw error;
  }
}

// Update a bill
export async function updateBill(id, billData) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/${id}`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(billData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating bill:", error);
    throw error;
  }
}

// Delete a bill
export async function deleteBill(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error deleting bill:", error);
    throw error;
  }
}

// Get bill by ID
export async function getBillById(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/${id}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching bill by ID:", error);
    throw error;
  }
}

// Filter bills
export async function filterBills(filters = {}) {
  try {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== "") {
        params.append(key, value);
      }
    });

    const response = await fetch(`${API_BASE_URL}/bills/my-bills/filter?${params}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error filtering bills:", error);
    return [];
  }
}

// Get bill statistics
export async function getBillStats() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/stats`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching bill stats:", error);
    return {};
  }
}

// Get bills created by current user
export async function getBillsCreatedByMe() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/created-by-me`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching bills created by me:", error);
    return [];
  }
}

// Get my bill statistics
export async function getMyBillStats() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/my-stats`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching my bill stats:", error);
    return {};
  }
}

// Get payment tracking for my bills
export async function getMyPaymentTracking() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.warn("No authentication token found");
      throw new Error("Authentication required");
    }

    const response = await fetch(`${API_BASE_URL}/bills/tenant/tracking`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (response.status === 401) {
      console.warn("Authentication failed - token may be expired");
      localStorage.removeItem("token");
      localStorage.removeItem("email");
      localStorage.removeItem("role");
      throw new Error("Authentication expired");
    }

    if (!response.ok) throw new Error('Failed to fetch payment tracking');
    return await response.json();
  } catch (error) {
    console.error("Error fetching payment tracking:", error);
    if (error.message === "Authentication required" || error.message === "Authentication expired") {
      throw error;
    }
    return [];
  }
}

// Get bills shared with current tenant
export async function getBillsSharedWithMe() {
  try {
    const token = localStorage.getItem("token");
    if (!token) {
      console.warn("No authentication token found");
      throw new Error("Authentication required");
    }

    const response = await fetch(`${API_BASE_URL}/bills/shared-with-me`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (response.status === 401) {
      console.warn("Authentication failed - token may be expired");
      localStorage.removeItem("token");
      localStorage.removeItem("email");
      localStorage.removeItem("role");
      throw new Error("Authentication expired");
    }

    if (!response.ok) throw new Error('Failed to fetch shared bills');
    return await response.json();
  } catch (error) {
    console.error("Error fetching shared bills:", error);
    if (error.message === "Authentication required" || error.message === "Authentication expired") {
      throw error;
    }
    return [];
  }
}

// Create a shared bill (Tenant)
export async function createSharedBill(billData) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/shared`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(billData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating shared bill:", error);
    throw error;
  }
}

// Create an owner bill (Owner creates bill for tenants)
export async function createOwnerBill(billData) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/owner`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(billData),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error creating owner bill:", error);
    throw error;
  }
}

// Update bill sharing (add/remove tenants from shared list)
export async function updateBillSharing(billId, sharedEmails) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/${billId}/sharing`, {
      method: "PUT",
      headers: await getAuthHeaders(),
      body: JSON.stringify(sharedEmails),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error updating bill sharing:", error);
    throw error;
  }
}

// Remove a specific tenant from bill sharing
export async function removeTenantFromSharing(billId, tenantEmail) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/${billId}/sharing/${tenantEmail}`, {
      method: "DELETE",
      headers: await getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error removing tenant from sharing:", error);
    throw error;
  }
}

// Add a tenant to bill sharing
export async function addTenantToSharing(billId, tenantEmail) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/${billId}/sharing/${tenantEmail}`, {
      method: "POST",
      headers: await getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error adding tenant to sharing:", error);
    throw error;
  }
}

// Analytics endpoints for admin dashboard
export async function getTotalBills() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/analytics/total-bills`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching total bills:", error);
    throw error;
  }
}

export async function getTotalAmount() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/analytics/total-amount`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching total amount:", error);
    throw error;
  }
}

export async function getPaidVsUnpaidStats() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/analytics/paid-vs-unpaid`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching paid vs unpaid stats:", error);
    throw error;
  }
}

export async function getMonthlyRevenue() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/analytics/monthly-revenue`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching monthly revenue:", error);
    throw error;
  }
}

export async function getUtilityBreakdown() {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/analytics/utility-breakdown`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching utility breakdown:", error);
    throw error;
  }
}

export async function getBillsCreatedByOwner(email) {
  try {
    const response = await fetch(`${API_BASE_URL}/bills/owner/${email}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch owner bills');
    return await response.json();
  } catch (error) {
    console.error("Error fetching bills created by owner:", error);
    return [];
  }
} 