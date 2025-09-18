import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { getUserEmail, getUserRole, getUserName, updateProfile, changePassword } from '../api/auth';
import { toast } from 'react-toastify';
import LoadingSpinner from '../components/LoadingSpinner';

const ProfilePage = () => {
  const [user, setUser] = useState({
    email: '',
    name: '',
    role: ''
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = () => {
    try {
      const email = getUserEmail();
      const role = getUserRole();
      const name = getUserName() || email?.split('@')[0] || 'User';
      
      setUser({ email, role, name });
      setFormData(prev => ({ ...prev, name }));
    } catch (error) {
      console.error('Error loading user data:', error);
      toast.error('Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    try {
      const response = await updateProfile(formData.name);
      setUser(prev => ({ ...prev, name: formData.name }));
      setEditMode(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    
    if (!formData.currentPassword) {
      toast.error('Current password is required');
      return;
    }
    
    if (!formData.newPassword) {
      toast.error('New password is required');
      return;
    }
    
    if (formData.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    
    if (formData.newPassword !== formData.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    try {
      await changePassword(formData.currentPassword, formData.newPassword);
      toast.success('Password changed successfully');
      setFormData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }));
    } catch (error) {
      console.error('Error changing password:', error);
      toast.error('Failed to change password');
    }
  };

  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'ADMIN': return 'Administrator';
      case 'OWNER': return 'Property Owner';
      case 'TENANT': return 'Tenant';
      default: return 'User';
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'ADMIN': return 'bg-red-100 text-red-800';
      case 'OWNER': return 'bg-purple-100 text-purple-800';
      case 'TENANT': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen isometric-town-bg">
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white">Profile Settings</h1>
              <p className="mt-2 text-sm text-gray-200">
                Manage your account settings and preferences
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* Sidebar Navigation */}
              <div className="lg:col-span-1">
                <div className="bg-white/10 backdrop-blur-sm rounded-lg border border-white/20 p-4">
                  <nav className="space-y-1">
                    <button
                      onClick={() => setActiveTab('profile')}
                      className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                        activeTab === 'profile'
                          ? 'bg-blue-600 text-white shadow-lg'
                          : 'text-white hover:text-blue-200 hover:bg-white/10'
                      }`}
                    >
                    <svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Profile Information
                  </button>
                  
                    <button
                      onClick={() => setActiveTab('security')}
                      className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                        activeTab === 'security'
                          ? 'bg-blue-600 text-white shadow-lg'
                          : 'text-white hover:text-blue-200 hover:bg-white/10'
                      }`}
                    >
                    <svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Security
                  </button>
                  
                    <button
                      onClick={() => setActiveTab('notifications')}
                      className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                        activeTab === 'notifications'
                          ? 'bg-blue-600 text-white shadow-lg'
                          : 'text-white hover:text-blue-200 hover:bg-white/10'
                      }`}
                    >
                    <svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4.19 4.19A2 2 0 004 6v10a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-1.81 1.19zM9 9h6v6H9V9z" />
                    </svg>
                    Notifications
                  </button>
                  
                    <button
                      onClick={() => setActiveTab('preferences')}
                      className={`w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                        activeTab === 'preferences'
                          ? 'bg-blue-600 text-white shadow-lg'
                          : 'text-white hover:text-blue-200 hover:bg-white/10'
                      }`}
                    >
                    <svg className="mr-3 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Preferences
                  </button>
                  </nav>
                </div>
              </div>

              {/* Main Content */}
              <div className="lg:col-span-3">
                {activeTab === 'profile' && (
                  <div className="bg-white/10 backdrop-blur-sm shadow-xl rounded-lg border border-white/20">
                    <div className="px-6 py-8 sm:p-8">
                      <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl leading-6 font-semibold text-white">
                          Profile Information
                        </h3>
                        <button
                          onClick={() => setEditMode(!editMode)}
                          className="inline-flex items-center px-4 py-2 border border-white/30 shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                        >
                          {editMode ? 'Cancel' : 'Edit'}
                        </button>
                      </div>

                      <form onSubmit={handleProfileUpdate}>
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                          <div>
                            <label className="block text-sm font-medium text-white mb-2">
                              Full Name
                            </label>
                            <input
                              type="text"
                              name="name"
                              value={formData.name}
                              onChange={handleInputChange}
                              disabled={!editMode}
                              className="block w-full border-white/30 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-white/5 disabled:text-gray-300 bg-white/10 text-white placeholder-gray-400"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-white mb-2">
                              Email Address
                            </label>
                            <input
                              type="email"
                              value={user.email}
                              disabled
                              className="block w-full border-white/30 rounded-md shadow-sm bg-white/5 text-gray-300 sm:text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-white mb-2">
                              Account Type
                            </label>
                            <div className="mt-1">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium shadow-sm ${getRoleBadgeColor(user.role)}`}>
                                {getRoleDisplayName(user.role)}
                              </span>
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-white mb-2">
                              Member Since
                            </label>
                            <div className="mt-1 text-sm text-gray-300 bg-white/5 px-3 py-2 rounded-md">
                              {new Date().toLocaleDateString()}
                            </div>
                          </div>
                        </div>

                        {editMode && (
                          <div className="mt-8 flex justify-end">
                            <button
                              type="submit"
                              className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-md shadow-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                            >
                              Save Changes
                            </button>
                          </div>
                        )}
                      </form>
                    </div>
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="bg-white/10 backdrop-blur-sm shadow-xl rounded-lg border border-white/20">
                    <div className="px-6 py-8 sm:p-8">
                      <h3 className="text-xl leading-6 font-semibold text-white mb-8">
                        Security Settings
                      </h3>

                      <form onSubmit={handlePasswordChange} className="space-y-6">
                        <div>
                          <label className="block text-sm font-medium text-white mb-2">
                            Current Password
                          </label>
                          <div className="relative">
                            <input
                              type={showPasswords.current ? "text" : "password"}
                              name="currentPassword"
                              value={formData.currentPassword}
                              onChange={handleInputChange}
                              className="block w-full pr-10 border-white/30 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white/10 text-white placeholder-gray-400"
                              placeholder="Enter your current password"
                            />
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility('current')}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-300 hover:text-white transition-colors"
                            >
                              {showPasswords.current ? (
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                                </svg>
                              ) : (
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-white mb-2">
                            New Password
                          </label>
                          <div className="relative">
                            <input
                              type={showPasswords.new ? "text" : "password"}
                              name="newPassword"
                              value={formData.newPassword}
                              onChange={handleInputChange}
                              className="block w-full pr-10 border-white/30 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white/10 text-white placeholder-gray-400"
                              placeholder="Enter your new password"
                            />
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility('new')}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-300 hover:text-white transition-colors"
                            >
                              {showPasswords.new ? (
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                                </svg>
                              ) : (
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-white mb-2">
                            Confirm New Password
                          </label>
                          <div className="relative">
                            <input
                              type={showPasswords.confirm ? "text" : "password"}
                              name="confirmPassword"
                              value={formData.confirmPassword}
                              onChange={handleInputChange}
                              className="block w-full pr-10 border-white/30 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white/10 text-white placeholder-gray-400"
                              placeholder="Confirm your new password"
                            />
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility('confirm')}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-300 hover:text-white transition-colors"
                            >
                              {showPasswords.confirm ? (
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                                </svg>
                              ) : (
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-md shadow-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                          >
                            Change Password
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="bg-white/10 backdrop-blur-sm shadow-xl rounded-lg border border-white/20">
                    <div className="px-6 py-8 sm:p-8">
                      <h3 className="text-xl leading-6 font-semibold text-white mb-8">
                        Notification Preferences
                      </h3>

                      <div className="space-y-6">
                        <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                          <div>
                            <h4 className="text-sm font-medium text-white">Bill Due Reminders</h4>
                            <p className="text-sm text-gray-300">Get notified when bills are due</p>
                          </div>
                          <button className="bg-blue-600 relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                            <span className="translate-x-5 inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"></span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                          <div>
                            <h4 className="text-sm font-medium text-white">Payment Confirmations</h4>
                            <p className="text-sm text-gray-300">Receive confirmation when payments are processed</p>
                          </div>
                          <button className="bg-blue-600 relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                            <span className="translate-x-5 inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"></span>
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                          <div>
                            <h4 className="text-sm font-medium text-white">New Bill Notifications</h4>
                            <p className="text-sm text-gray-300">Get notified when new bills are created</p>
                          </div>
                          <button className="bg-gray-200 relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
                            <span className="translate-x-0 inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"></span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'preferences' && (
                  <div className="bg-white/10 backdrop-blur-sm shadow-xl rounded-lg border border-white/20">
                    <div className="px-6 py-8 sm:p-8">
                      <h3 className="text-xl leading-6 font-semibold text-white mb-8">
                        Account Preferences
                      </h3>

                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-medium text-white mb-2">
                            Currency
                          </label>
                          <select className="block w-full border-white/30 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white/10 text-white">
                            <option>Indian Rupee (₹)</option>
                            <option>US Dollar ($)</option>
                            <option>Euro (€)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-white mb-2">
                            Time Zone
                          </label>
                          <select className="block w-full border-white/30 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white/10 text-white">
                            <option>Asia/Kolkata (IST)</option>
                            <option>UTC</option>
                            <option>America/New_York</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-white mb-2">
                            Language
                          </label>
                          <select className="block w-full border-white/30 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white/10 text-white">
                            <option>English</option>
                            <option>Hindi</option>
                            <option>Spanish</option>
                          </select>
                        </div>

                        <div className="flex justify-end">
                          <button className="inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-md shadow-lg text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors">
                            Save Preferences
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProfilePage; 