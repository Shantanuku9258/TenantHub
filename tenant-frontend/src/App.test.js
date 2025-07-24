import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import App from './App';

// Mock the API modules
jest.mock('./api/auth', () => ({
  login: jest.fn(),
  register: jest.fn(),
  validateToken: jest.fn(),
}));

jest.mock('./api/bills', () => ({
  getBills: jest.fn(),
  createBill: jest.fn(),
  updateBill: jest.fn(),
  deleteBill: jest.fn(),
}));

jest.mock('./api/payments', () => ({
  processPayment: jest.fn(),
  getPaymentHistory: jest.fn(),
}));

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

test('renders app without crashing', () => {
  renderWithProviders(<App />);
  // The app should render without throwing any errors
  expect(document.body).toBeInTheDocument();
});

test('app has basic structure', () => {
  renderWithProviders(<App />);
  // Check if the app container exists
  const appElement = document.querySelector('.App');
  expect(appElement).toBeInTheDocument();
}); 