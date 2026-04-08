import React, { useState, useEffect, useContext } from 'react';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('users');
  
  // User Management State
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  
  // Form States
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
  });

  const [resetPasswordData, setResetPasswordData] = useState({
    userId: null,
    newPassword: '',
  });

  const [showResetModal, setShowResetModal] = useState(false);
  const [messageAlert, setMessageAlert] = useState('');

  // Meals Management State
  const [meals, setMeals] = useState([]);
  const [createName, setCreateName] = useState('');
  const [createCategory, setCreateCategory] = useState('');
  const [createPrice, setCreatePrice] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createImage, setCreateImage] = useState(null);

  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImage, setEditImage] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [showCreateMealForm, setShowCreateMealForm] = useState(false);

  // Meal Plans Admin State
  const [mealPlans, setMealPlans] = useState([]);
  const [selectedMealPlan, setSelectedMealPlan] = useState(null);

  // Orders Admin State
  const [allOrders, setAllOrders] = useState([]);

  // Payments Admin State
  const [allPayments, setAllPayments] = useState([]);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchUsers();
      fetchMeals();
      fetchAllMealPlans();
      fetchAllOrders();
      fetchAllPayments();
    }
  }, [user]);

  useEffect(() => {
    // Filter users based on search term
    if (!users || !Array.isArray(users)) {
      setFilteredUsers([]);
      return;
    }
    
    if (searchTerm.trim() === '') {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  }, [searchTerm, users]);

  // ========== USER MANAGEMENT FUNCTIONS ==========

  const fetchUsers = async () => {
    try {
      const { data } = await api.getAllUsers();
      const usersArray = Array.isArray(data) ? data : [];
      setUsers(usersArray);
      setFilteredUsers(usersArray);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      setUsers([]);
      setFilteredUsers([]);
      showAlert('Failed to fetch users', 'error');
    }
  };

  const handleOpenUserModal = (userToEdit = null) => {
    if (userToEdit) {
      setIsEditMode(true);
      setSelectedUser(userToEdit);
      setFormData({
        name: userToEdit.name,
        email: userToEdit.email,
        password: '',
        role: userToEdit.role,
      });
    } else {
      setIsEditMode(false);
      setSelectedUser(null);
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'student',
      });
    }
    setShowUserModal(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    try {
      if (isEditMode) {
        const payload = { ...formData };
        if (!payload.password) delete payload.password;
        await api.updateUserAdmin(selectedUser._id, payload);
        showAlert('User updated successfully', 'success');
      } else {
        await api.createUserAdmin(formData);
        showAlert('User created successfully', 'success');
      }
      setShowUserModal(false);
      fetchUsers();
    } catch (error) {
      showAlert(error.response?.data?.message || 'Failed to save user', 'error');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await api.deleteUserAdmin(userId);
        showAlert('User deleted successfully', 'success');
        fetchUsers();
      } catch (error) {
        showAlert('Failed to delete user', 'error');
      }
    }
  };

  const handleToggleStatus = async (userId) => {
    try {
      await api.toggleUserStatus(userId);
      showAlert('Account status updated', 'success');
      fetchUsers();
    } catch (error) {
      showAlert('Failed to toggle status', 'error');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      if (!resetPasswordData.newPassword) {
        showAlert('Please enter a new password', 'error');
        return;
      }
      await api.resetUserPassword(resetPasswordData.userId, {
        newPassword: resetPasswordData.newPassword,
      });
      showAlert('Password reset successfully', 'success');
      setShowResetModal(false);
      setResetPasswordData({ userId: null, newPassword: '' });
      fetchUsers();
    } catch (error) {
      showAlert('Failed to reset password', 'error');
    }
  };

  const openResetPasswordModal = (userId) => {
    setResetPasswordData({ userId, newPassword: '' });
    setShowResetModal(true);
  };

  // ========== MEAL MANAGEMENT FUNCTIONS ==========

  const fetchMeals = async () => {
    try {
      const { data } = await api.getMeals();
      const mealsArray = Array.isArray(data) ? data : [];
      setMeals(mealsArray);
    } catch (error) {
      console.error('Failed to fetch meals:', error);
      setMeals([]);
    }
  };

  const handleCreateMeal = async (e) => {
    e.preventDefault();
    try {
      const payload = new FormData();
      payload.append('name', createName);
      payload.append('category', createCategory);
      payload.append('price', createPrice);
      payload.append('description', createDescription);
      if (createImage) {
        payload.append('image', createImage);
      }

      await api.createMeal(payload);
      showAlert('Meal created successfully', 'success');
      setCreateName('');
      setCreateCategory('');
      setCreatePrice('');
      setCreateDescription('');
      setCreateImage(null);
      setShowCreateMealForm(false);
      fetchMeals();
    } catch (error) {
      showAlert('Failed to create meal', 'error');
    }
  };

  const handleEditMeal = async (meal) => {
    setEditingMeal(meal);
    setEditName(meal.name);
    setEditCategory(meal.category);
    setEditPrice(meal.price);
    setEditDescription(meal.description);
    setEditImage(null);
    setShowEditModal(true);
  };

  const handleUpdateMeal = async (e) => {
    e.preventDefault();
    try {
      const payload = new FormData();
      payload.append('name', editName);
      payload.append('category', editCategory);
      payload.append('price', editPrice);
      payload.append('description', editDescription);
      if (editImage) {
        payload.append('image', editImage);
      }

      await api.updateMeal(editingMeal._id, payload);
      showAlert('Meal updated successfully', 'success');
      setShowEditModal(false);
      setEditingMeal(null);
      fetchMeals();
    } catch (error) {
      showAlert('Failed to update meal', 'error');
    }
  };

  const handleDeleteMeal = async (mealId) => {
    if (window.confirm('Are you sure you want to delete this meal?')) {
      try {
        await api.deleteMeal(mealId);
        showAlert('Meal deleted successfully', 'success');
        fetchMeals();
      } catch (error) {
        showAlert('Failed to delete meal', 'error');
      }
    }
  };

  // ========== MEAL PLAN ADMIN FUNCTIONS ==========

  const fetchAllMealPlans = async () => {
    try {
      const { data } = await api.getAllMealPlans();
      setMealPlans(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch meal plans:', error);
      setMealPlans([]);
      showAlert('Failed to fetch meal plans', 'error');
    }
  };

  const handleDeleteMealPlan = async (mealPlanId) => {
    if (window.confirm('Are you sure you want to delete this meal plan?')) {
      try {
        await api.deleteMealPlan(mealPlanId);
        showAlert('Meal plan deleted successfully', 'success');
        fetchAllMealPlans();
      } catch (error) {
        showAlert('Failed to delete meal plan', 'error');
      }
    }
  };

  // ========== ORDERS ADMIN FUNCTIONS ==========

  const fetchAllOrders = async () => {
    try {
      const { data } = await api.getAllOrders();
      setAllOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
      setAllOrders([]);
      showAlert('Failed to fetch orders', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      await api.updateOrder(orderId, { status: newStatus });
      showAlert('Order status updated successfully', 'success');
      fetchAllOrders();
    } catch (error) {
      showAlert('Failed to update order status', 'error');
    }
  };

  // ========== PAYMENTS ADMIN FUNCTIONS ==========

  const fetchAllPayments = async () => {
    try {
      const { data } = await api.getAllPayments();
      setAllPayments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch payments:', error);
      setAllPayments([]);
      showAlert('Failed to fetch payments', 'error');
    }
  };

  const handleUpdatePaymentStatus = async (paymentId, newStatus) => {
    try {
      await api.updatePaymentStatus(paymentId, { paymentStatus: newStatus });
      showAlert('Payment status updated successfully', 'success');
      fetchAllPayments();
    } catch (error) {
      showAlert('Failed to update payment status', 'error');
    }
  }

  // ========== UTILITY FUNCTIONS ==========

  const showAlert = (message, type) => {
    setMessageAlert({ message, type });
    setTimeout(() => setMessageAlert(''), 3000);
  };

  const getMealImageUrl = (imagePath) => {
    const defaultImage = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="900" height="500" viewBox="0 0 900 500"%3E%3Crect width="900" height="500" fill="%23eceff3"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%2364748b" font-family="Arial" font-size="40"%3ENo Meal Image%3C/text%3E%3C/svg%3E';
    if (!imagePath) return defaultImage;
    const normalizedPath = String(imagePath).replace(/\\/g, '/');
    if (normalizedPath.startsWith('data:image/') || normalizedPath.startsWith('http://') || normalizedPath.startsWith('https://')) {
      return normalizedPath;
    }
    return `http://localhost:5000/${normalizedPath.replace(/^\/+/, '')}`;
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="admin-dashboard-wrapper">
        <div className="admin-dashboard-container">
          <div className="empty-state">Access Denied - Admin Only</div>
        </div>
      </div>
    );
  }

  // ========== RENDER ==========

  return (
    <div className="admin-dashboard-wrapper">
      <div className="admin-dashboard-container">
        {/* Alert Message */}
        {messageAlert && (
          <div className={`admin-alert admin-alert-${messageAlert.type}`}>
            {messageAlert.message}
          </div>
        )}

        {/* Welcome Header with Arrow */}
        <div className="admin-welcome-header">
          <div className="breadcrumb-welcome">
            <span className="breadcrumb-arrow">➜</span>
            <span className="breadcrumb-admin">Admin Panel</span>
            <span className="breadcrumb-arrow">→</span>
            <span className="breadcrumb-username">Welcome, {user?.name || 'Admin'}!</span>
          </div>
        </div>

        {/* Header */}
        <div className="admin-header">
          <h1>🏥 Admin Dashboard</h1>
          <div className="admin-tabs">
            <button
              className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              👥 User Management
            </button>
            <button
              className={`admin-tab-btn ${activeTab === 'meals' ? 'active' : ''}`}
              onClick={() => setActiveTab('meals')}
            >
              🍽️ Meals Management
            </button>
            <button
              className={`admin-tab-btn ${activeTab === 'mealplans' ? 'active' : ''}`}
              onClick={() => setActiveTab('mealplans')}
            >
              📅 Meal Plans
            </button>
            <button
              className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              🛒 Orders
            </button>
            <button
              className={`admin-tab-btn ${activeTab === 'payments' ? 'active' : ''}`}
              onClick={() => setActiveTab('payments')}
            >
              💳 Payments
            </button>
          </div>
        </div>

        {/* User Management Tab */}
        {activeTab === 'users' && (
          <div className="admin-tab-content">
            <div className="admin-section-header">
              <div className="admin-search-wrapper">
                <span className="admin-search-icon">🔍</span>
                <input
                  type="text"
                  className="admin-search-input"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <button
                className="admin-btn admin-btn-primary"
                onClick={() => handleOpenUserModal()}
              >
                ➕ Add New User
              </button>
            </div>

            {/* Users Table */}
            <div className="admin-table-wrapper">
              <table className="admin-users-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.isArray(filteredUsers) && filteredUsers.length > 0 ? (
                    filteredUsers.map((u) => (
                      <tr key={u._id} className={!u.isActive ? 'disabled-row' : ''}>
                        <td className="user-name">{u.name}</td>
                        <td className="user-email">{u.email}</td>
                        <td>
                          <span className={`badge badge-${u.role}`}>{u.role}</span>
                        </td>
                        <td>
                          <span
                            className={`status-badge ${u.isActive ? 'active' : 'inactive'}`}
                          >
                            {u.isActive ? '✓ Active' : '✗ Inactive'}
                          </span>
                        </td>
                        <td className="user-date">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="action-buttons">
                          <button
                            className="admin-action-btn edit-btn"
                            onClick={() => handleOpenUserModal(u)}
                            title="Edit user"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            className={`admin-action-btn status-btn ${u.isActive ? 'disable' : 'enable'}`}
                            onClick={() => handleToggleStatus(u._id)}
                            title={u.isActive ? 'Disable account' : 'Enable account'}
                          >
                            {u.isActive ? '🔒 Disable' : '🔓 Enable'}
                          </button>
                          <button
                            className="admin-action-btn reset-btn"
                            onClick={() => openResetPasswordModal(u._id)}
                            title="Reset password"
                          >
                            🔑 Reset Pass
                          </button>
                          <button
                            className="admin-action-btn delete-btn"
                            onClick={() => handleDeleteUser(u._id)}
                            title="Delete user"
                          >
                            🗑️ Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="empty-state">
                        No users found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Meals Management Tab */}
        {activeTab === 'meals' && (
          <div className="admin-tab-content">
            <div className="admin-section-header">
              {!showCreateMealForm ? (
                <button
                  className="admin-btn admin-btn-primary admin-meal-primary-btn add-meal-btn"
                  onClick={() => setShowCreateMealForm(true)}
                >
                  ➕ Add New Meal
                </button>
              ) : (
                <button
                  className="admin-btn admin-btn-secondary add-meal-btn"
                  onClick={() => setShowCreateMealForm(false)}
                >
                  ✖ Close Meal Form
                </button>
              )}
            </div>

            {showCreateMealForm && (
              <>
                {/* Create Meal Form */}
                <div className="admin-form-section">
                  <h3>Create New Meal</h3>
                  <form onSubmit={handleCreateMeal} className="admin-meal-form">
                    <div className="form-row">
                      <input
                        type="text"
                        placeholder="Meal Name"
                        value={createName}
                        onChange={(e) => setCreateName(e.target.value)}
                        required
                        className="form-control"
                      />
                      <select
                        value={createCategory}
                        onChange={(e) => setCreateCategory(e.target.value)}
                        required
                        className="form-control"
                      >
                        <option value="">Select Category</option>
                        <option value="Breakfast">Breakfast</option>
                        <option value="Lunch">Lunch</option>
                        <option value="Dinner">Dinner</option>
                        <option value="Snack">Snack</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Price"
                        value={createPrice}
                        onChange={(e) => setCreatePrice(e.target.value)}
                        required
                        className="form-control"
                      />
                    </div>
                    <textarea
                      placeholder="Description"
                      value={createDescription}
                      onChange={(e) => setCreateDescription(e.target.value)}
                      className="form-control"
                    />
                    <input
                      type="file"
                      onChange={(e) => setCreateImage(e.target.files[0])}
                      className="form-control"
                    />
                    <button type="submit" className="admin-btn admin-btn-primary admin-meal-primary-btn">
                      Create Meal
                    </button>
                  </form>
                </div>

                {/* Traditional Meals Quick Add */}
                <div className="admin-form-section traditional-meals-section">
                  <h3>🍲 Quick Add Traditional Meals</h3>
                  <p className="traditional-subtitle">Add popular traditional dishes to your menu</p>
                  <div className="traditional-meals-grid">
                    <button
                      type="button"
                      className="traditional-meal-btn"
                      onClick={() => {
                        setCreateName('Biryani');
                        setCreateCategory('Lunch');
                        setCreatePrice('250');
                        setCreateDescription('Aromatic rice dish with spices, meat, and herbs');
                      }}
                      title="Add Biryani"
                    >
                      🍚 Biryani
                    </button>
                    <button
                      type="button"
                      className="traditional-meal-btn"
                      onClick={() => {
                        setCreateName('Butter Chicken');
                        setCreateCategory('Lunch');
                        setCreatePrice('280');
                        setCreateDescription('Tender chicken in creamy tomato butter sauce');
                      }}
                      title="Add Butter Chicken"
                    >
                      🍗 Butter Chicken
                    </button>
                    <button
                      type="button"
                      className="traditional-meal-btn"
                      onClick={() => {
                        setCreateName('Dal & Rice');
                        setCreateCategory('Lunch');
                        setCreatePrice('150');
                        setCreateDescription('Nutritious lentil curry with steamed rice');
                      }}
                      title="Add Dal & Rice"
                    >
                      🥗 Dal & Rice
                    </button>
                    <button
                      type="button"
                      className="traditional-meal-btn"
                      onClick={() => {
                        setCreateName('Samosa');
                        setCreateCategory('Snack');
                        setCreatePrice('50');
                        setCreateDescription('Crispy triangular pastry with spiced potato filling');
                      }}
                      title="Add Samosa"
                    >
                      📦 Samosa
                    </button>
                    <button
                      type="button"
                      className="traditional-meal-btn"
                      onClick={() => {
                        setCreateName('Tandoori Chicken');
                        setCreateCategory('Dinner');
                        setCreatePrice('300');
                        setCreateDescription('Marinated and roasted chicken with yogurt and spices');
                      }}
                      title="Add Tandoori Chicken"
                    >
                      🍁 Tandoori Chicken
                    </button>
                    <button
                      type="button"
                      className="traditional-meal-btn"
                      onClick={() => {
                        setCreateName('Naan Bread');
                        setCreateCategory('Breakfast');
                        setCreatePrice('40');
                        setCreateDescription('Soft Indian flatbread baked in traditional oven');
                      }}
                      title="Add Naan"
                    >
                      🥖 Naan Bread
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Meals List */}
            <div className="admin-form-section">
              <h3>📋 Manage Meals</h3>
              <div className="meals-grid">
                {Array.isArray(meals) && meals.length > 0 ? (
                  meals.map((meal) => (
                    <div key={meal._id} className="meal-card">
                      <img
                        src={getMealImageUrl(meal.image)}
                        alt={meal.name}
                        className="meal-card-image"
                      />
                      <div className="meal-card-content">
                        <h4>{meal.name}</h4>
                        <p className="meal-category">{meal.category}</p>
                        <p className="meal-price">LKR {meal.price}</p>
                        <p className="meal-description">{meal.description}</p>
                      </div>
                      <div className="meal-card-actions">
                        <button
                          className="admin-action-btn admin-meal-action-btn"
                          onClick={() => handleEditMeal(meal)}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          className="admin-action-btn admin-meal-action-btn"
                          onClick={() => handleDeleteMeal(meal._id)}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                    No meals available
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Meal Plans Tab */}
        {activeTab === 'mealplans' && (
          <div className="admin-tab-content">
            <div className="admin-form-section">
              <h3>📅 All Meal Plans</h3>
              <div className="admin-table-wrapper">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Meal</th>
                      <th>Date</th>
                      <th>Meal Time</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.isArray(mealPlans) && mealPlans.length > 0 ? (
                      mealPlans.map((plan) => (
                        <tr key={plan._id}>
                          <td>{plan.userId?.name || 'N/A'}</td>
                          <td>{plan.mealId?.name || 'N/A'}</td>
                          <td>{new Date(plan.date).toLocaleDateString()}</td>
                          <td className="capitalize">{plan.mealTime}</td>
                          <td>
                            <span className="badge badge-info">{plan.status || 'pending'}</span>
                          </td>
                          <td className="action-buttons">
                            <button
                              className="admin-action-btn delete-btn"
                              onClick={() => handleDeleteMealPlan(plan._id)}
                              title="Delete meal plan"
                            >
                              🗑️ Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="empty-state">
                          No meal plans found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="admin-tab-content">
            <div className="admin-form-section">
              <h3>🛒 All Orders</h3>
              <div className="admin-table-wrapper">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Meal</th>
                      <th>Quantity</th>
                      <th>Price</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.isArray(allOrders) && allOrders.length > 0 ? (
                      allOrders.map((order) => (
                        <tr key={order._id}>
                          <td>{order.userId?.name || 'N/A'}</td>
                          <td>{order.mealId?.name || 'N/A'}</td>
                          <td className="text-center">{order.quantity}</td>
                          <td>${order.mealId?.price || 0}</td>
                          <td className="font-weight-bold">
                            ${(order.quantity * (order.mealId?.price || 0)).toFixed(2)}
                          </td>
                          <td>
                            <select
                              value={order.status}
                              onChange={(e) => handleUpdateOrderStatus(order._id, e.target.value)}
                              className="status-select"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="action-buttons">
                            <button
                              className="admin-action-btn delete-btn"
                              onClick={() => handleDeleteMealPlan(order._id)}
                              title="Delete order"
                            >
                              🗑️ Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="empty-state">
                          No orders found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === 'payments' && (
          <div className="admin-tab-content">
            <div className="admin-form-section">
              <h3>💳 All Payments</h3>
              <div className="admin-table-wrapper">
                <table className="admin-users-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Amount</th>
                      <th>Payment Status</th>
                      <th>Meal</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.isArray(allPayments) && allPayments.length > 0 ? (
                      allPayments.map((payment) => (
                        <tr key={payment._id}>
                          <td>{payment.orderId?.userId?.name || 'N/A'}</td>
                          <td className="font-weight-bold">${payment.amount?.toFixed(2) || '0.00'}</td>
                          <td>
                            <select
                              value={payment.paymentStatus}
                              onChange={(e) => handleUpdatePaymentStatus(payment._id, e.target.value)}
                              className="status-select"
                            >
                              <option value="pending">Pending</option>
                              <option value="completed">Completed</option>
                              <option value="failed">Failed</option>
                            </select>
                          </td>
                          <td>{payment.orderId?.mealId?.name || 'N/A'}</td>
                          <td>{new Date(payment.createdAt).toLocaleDateString()}</td>
                          <td className="action-buttons">
                            <button
                              className="admin-action-btn edit-btn"
                              onClick={() => setSelectedMealPlan(payment)}
                              title="View details"
                            >
                              👁️ View
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="empty-state">
                          No payments found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* USER MODAL */}
        {showUserModal && (
          <div className="admin-modal-overlay" onClick={() => setShowUserModal(false)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h2>{isEditMode ? 'Edit User' : 'Add New User'}</h2>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowUserModal(false)}
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleSaveUser} className="admin-modal-body">
                <div className="form-group">
                  <label>Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    required
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value })
                    }
                    className="form-control"
                  >
                    <option value="student">Student</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Password {isEditMode && '(Leave blank to keep current)'}</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    required={!isEditMode}
                    className="form-control"
                  />
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setShowUserModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn admin-btn-primary">
                    {isEditMode ? 'Update User' : 'Create User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* RESET PASSWORD MODAL */}
        {showResetModal && (
          <div className="admin-modal-overlay" onClick={() => setShowResetModal(false)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h2>Reset User Password</h2>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowResetModal(false)}
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleResetPassword} className="admin-modal-body">
                <div className="form-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    value={resetPasswordData.newPassword}
                    onChange={(e) =>
                      setResetPasswordData({
                        ...resetPasswordData,
                        newPassword: e.target.value,
                      })
                    }
                    required
                    className="form-control"
                    placeholder="Enter new password"
                  />
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setShowResetModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn admin-btn-primary">
                    Reset Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* EDIT MEAL MODAL */}
        {showEditModal && (
          <div className="admin-modal-overlay" onClick={() => setShowEditModal(false)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h2>Edit Meal</h2>
                <button
                  className="modal-close-btn"
                  onClick={() => setShowEditModal(false)}
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleUpdateMeal} className="admin-modal-body">
                <div className="form-group">
                  <label>Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    required
                    className="form-control"
                  >
                    <option value="Breakfast">Breakfast</option>
                    <option value="Lunch">Lunch</option>
                    <option value="Dinner">Dinner</option>
                    <option value="Snack">Snack</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Price</label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    required
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label>Image</label>
                  <input
                    type="file"
                    onChange={(e) => setEditImage(e.target.files[0])}
                    className="form-control"
                  />
                </div>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => setShowEditModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn admin-btn-primary">
                    Update Meal
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
