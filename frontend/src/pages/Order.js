import React, { useState, useEffect, useContext, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';
import './Order.css';

const Order = () => {
  const { user } = useContext(AuthContext);
  const [meals, setMeals] = useState([]);
  const [selectedMeal, setSelectedMeal] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [orders, setOrders] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (user) {
      fetchMeals();
      fetchOrders();
      // Pre-select meal if coming from meal card
      if (location.state?.mealId) {
        setSelectedMeal(location.state.mealId);
      }
    }
  }, [user, location]);

  const clearFeedback = () => {
    setError('');
    setSuccess('');
  };

  const fetchMeals = async () => {
    try {
      const { data } = await api.getMeals();
      setMeals(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch meals');
      setError('Failed to load meals. Please refresh and try again.');
      setMeals([]);
    }
  };

  const fetchOrders = async () => {
    try {
      const { data } = await api.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch orders');
      setError('Failed to load orders. Please refresh and try again.');
      setOrders([]);
    }
  };

  const categories = useMemo(() => {
    const set = new Set(
      meals
        .map((meal) => (meal?.category || '').trim())
        .filter((category) => Boolean(category))
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [meals]);

  const filteredMeals = useMemo(() => {
    if (!categoryFilter) return meals;
    return meals.filter(
      (meal) => (meal?.category || '').toLowerCase() === categoryFilter.toLowerCase()
    );
  }, [meals, categoryFilter]);

  const cartItems = useMemo(
    () => orders.filter((order) => order.status === 'pending'),
    [orders]
  );

  const orderHistory = useMemo(
    () => orders.filter((order) => order.status !== 'pending'),
    [orders]
  );

  const cartTotal = useMemo(() => {
    return cartItems.reduce((total, order) => {
      const price = Number(order?.mealId?.price || 0);
      const qty = Number(order?.quantity || 0);
      return total + (price * qty);
    }, 0);
  }, [cartItems]);

  const handleOrder = async (e) => {
    e.preventDefault();

    if (!selectedMeal) {
      setError('Please select a meal first.');
      return;
    }

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setError('Quantity must be at least 1.');
      return;
    }

    try {
      setSubmitting(true);
      clearFeedback();
      await api.createOrder({ mealId: selectedMeal, quantity: parsedQty });
      setSuccess('Item added to cart successfully.');
      setQuantity('1');
      await fetchOrders();
    } catch (error) {
      setError('Failed to add item to cart. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateQuantity = async (orderId, nextQuantity) => {
    const parsedQty = Number(nextQuantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setError('Quantity must be at least 1.');
      return;
    }

    try {
      clearFeedback();
      await api.updateOrder(orderId, { quantity: parsedQty });
      setSuccess('Cart item updated.');
      await fetchOrders();
    } catch (error) {
      setError('Failed to update cart item. Please try again.');
    }
  };

  const handleRemoveFromCart = async (orderId) => {
    try {
      clearFeedback();
      await api.cancelOrder(orderId);
      setSuccess('Item removed from cart.');
      await fetchOrders();
    } catch (error) {
      setError('Failed to remove item from cart. Please try again.');
    }
  };

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) {
      setError('Your cart is empty. Add at least one meal before placing order.');
      return;
    }

    try {
      setPlacing(true);
      clearFeedback();

      for (const item of cartItems) {
        await api.updateOrder(item._id, {
          quantity: Number(item.quantity),
          status: 'confirmed',
        });
      }

      setSuccess('Order placed successfully. Your items are now confirmed.');
      await fetchOrders();
      navigate('/payment');
    } catch (error) {
      setError('Failed to place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  const statusClassName = (status) => {
    if (status === 'confirmed') return 'order-status order-status-confirmed';
    if (status === 'cancelled') return 'order-status order-status-cancelled';
    return 'order-status order-status-pending';
  };

  if (!user) return <div className="container mt-5"><p>Please login</p></div>;

  return (
    <div className="container mt-4 order-page-wrap">
      <h1 className="text-center mb-2 order-title">Order & Cart</h1>
      <p className="text-center order-subtitle mb-4">
        Add meals to cart, update quantities, remove items, place order, and track status.
      </p>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="card order-form-card">
            <div className="card-header order-card-header">
              <h3>Add Item to Cart</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleOrder}>
                <div className="row g-3 mb-3">
                  <div className="col-md-4">
                    <label htmlFor="category" className="form-label">Category</label>
                    <select
                      className="form-select order-input"
                      id="category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      <option value="">All Categories</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-5">
                  <label htmlFor="meal" className="form-label">Select Meal</label>
                  <select
                    className="form-select order-input"
                    id="meal"
                    value={selectedMeal}
                    onChange={(e) => setSelectedMeal(e.target.value)}
                    required
                  >
                    <option value="">Select Meal</option>
                    {Array.isArray(filteredMeals) && filteredMeals.filter((meal) => meal && meal._id).map((meal) => (
                      <option key={meal._id} value={meal._id}>{meal.name} - LKR {meal.price}</option>
                    ))}
                  </select>
                  </div>
                  <div className="col-md-3">
                  <label htmlFor="quantity" className="form-label">Quantity</label>
                  <input
                    type="number"
                    className="form-control order-input"
                    id="quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    min="1"
                    required
                  />
                  </div>
                </div>
                <button type="submit" className="btn order-primary-btn w-100" disabled={submitting}>
                  {submitting ? 'Adding...' : 'Add to Cart'}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-5 mt-4 mt-lg-0">
          <div className="card order-form-card h-100">
            <div className="card-header order-card-header d-flex justify-content-between align-items-center">
              <h3 className="mb-0">Cart Details</h3>
              <span className="order-cart-count">{cartItems.length} item(s)</span>
            </div>
            <div className="card-body">
              {cartItems.length === 0 ? (
                <p className="text-muted mb-0">No items in cart yet.</p>
              ) : (
                <>
                  <div className="order-cart-list">
                    {cartItems.map((item) => (
                      <div key={item._id} className="order-cart-row">
                        <div>
                          <h6 className="mb-1">{item.mealId?.name || 'Meal Unavailable'}</h6>
                          <p className="mb-0 small text-muted">Unit: ${Number(item.mealId?.price || 0).toFixed(2)}</p>
                        </div>
                        <div className="order-cart-actions">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => {
                              const nextQty = Number(e.target.value);
                              setOrders((current) => current.map((order) => {
                                if (order._id !== item._id) return order;
                                return { ...order, quantity: nextQty };
                              }));
                            }}
                            className="form-control form-control-sm order-qty-input"
                          />
                          <button
                            type="button"
                            className="btn btn-sm order-secondary-btn"
                            onClick={() => handleUpdateQuantity(item._id, item.quantity)}
                          >
                            Update
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm order-danger-btn"
                            onClick={() => handleRemoveFromCart(item._id)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="order-cart-summary mt-3">
                    <span className="fw-semibold">Cart Total</span>
                    <strong>${cartTotal.toFixed(2)}</strong>
                  </div>

                  <button
                    type="button"
                    className="btn order-place-btn w-100 mt-3"
                    onClick={handlePlaceOrder}
                    disabled={placing}
                  >
                    {placing ? 'Placing Order...' : 'Place Order'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <h2 className="mt-5 order-subtitle">Order Tracking</h2>
      <div className="row">
        {orderHistory.length > 0 ? (
          orderHistory.map((order) => (
            <div key={order._id} className="col-md-6 col-lg-4 mb-3">
              <div className="card order-item-card h-100">
                <div className="card-body d-flex flex-column">
                  <div className="d-flex justify-content-between gap-2 align-items-start">
                    <h5 className="card-title mb-1">{order.mealId ? order.mealId.name : 'Meal Unavailable'}</h5>
                    <span className={statusClassName(order.status)}>{order.status}</span>
                  </div>
                  <p className="card-text mb-1">Quantity: {order.quantity}</p>
                  <p className="card-text mb-2">Ordered: {new Date(order.createdAt).toLocaleString()}</p>
                  {order.qrCode && (
                    <img src={order.qrCode} alt="Order QR code" className="img-fluid order-qr mt-auto" />
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-12">
            <p className="text-center text-muted">No order history yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Order;