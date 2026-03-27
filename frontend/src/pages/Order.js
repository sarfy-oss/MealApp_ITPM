import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';
import './Order.css';

const Order = () => {
  const { user } = useContext(AuthContext);
  const [meals, setMeals] = useState([]);
  const [selectedMeal, setSelectedMeal] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [orders, setOrders] = useState([]);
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

  const fetchMeals = async () => {
    try {
      const { data } = await api.getMeals();
      setMeals(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch meals');
      setMeals([]);
    }
  };

  const fetchOrders = async () => {
    try {
      const { data } = await api.getOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch orders');
      setOrders([]);
    }
  };

  const handleOrder = async (e) => {
    e.preventDefault();
    try {
      await api.createOrder({ mealId: selectedMeal, quantity });
      fetchOrders();
      navigate('/payment');
    } catch (error) {
      alert('Failed to place order');
    }
  };

  if (!user) return <div className="container mt-5"><p>Please login</p></div>;

  return (
    <div className="container mt-4 order-page-wrap">
      <h1 className="text-center mb-4 order-title">Place Order</h1>
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card order-form-card">
            <div className="card-header order-card-header">
              <h3>Order Form</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleOrder}>
                <div className="mb-3">
                  <label htmlFor="meal" className="form-label">Select Meal</label>
                  <select
                    className="form-select order-input"
                    id="meal"
                    value={selectedMeal}
                    onChange={(e) => setSelectedMeal(e.target.value)}
                    required
                  >
                    <option value="">Select Meal</option>
                    {Array.isArray(meals) && meals.filter((meal) => meal && meal._id).map((meal) => (
                      <option key={meal._id} value={meal._id}>{meal.name} - ${meal.price}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-3">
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
                <button type="submit" className="btn order-primary-btn w-100">Place Order</button>
              </form>
            </div>
          </div>
        </div>
      </div>
      <h2 className="mt-5 order-subtitle">Your Orders</h2>
      <div className="row">
        {Array.isArray(orders) && orders.length > 0 ? (
          orders.map((order) => (
            <div key={order._id} className="col-md-4 mb-3">
              <div className="card order-item-card">
                <div className="card-body">
                  <h5 className="card-title">{order.mealId ? order.mealId.name : 'Meal Unavailable'}</h5>
                  <p className="card-text">Quantity: {order.quantity}</p>
                  <p className="card-text">Status: {order.status}</p>
                  {order.qrCode && (
                    <img src={order.qrCode} alt="QR Code" className="img-fluid" />
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-12">
            <p className="text-center text-muted">No orders yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Order;