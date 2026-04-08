import React, { useState, useContext, useEffect, useMemo, useCallback } from 'react';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';
import './Payment.css';

const Payment = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const clearFeedback = () => {
    setError('');
    setSuccess('');
  };

  const fetchData = useCallback(async () => {
    try {
      clearFeedback();
      const [ordersResponse, paymentsResponse] = await Promise.all([
        api.getOrders(),
        api.getPayments(),
      ]);

      const allOrders = Array.isArray(ordersResponse.data) ? ordersResponse.data : [];
      const allPayments = Array.isArray(paymentsResponse.data) ? paymentsResponse.data : [];

      // Confirmed orders are ready for online payment.
      setOrders(allOrders.filter((order) => order.status === 'confirmed'));
      setPayments(allPayments);
    } catch (fetchError) {
      setError('Failed to load payment data. Please refresh and try again.');
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, fetchData]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order._id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const calculatedAmount = useMemo(() => {
    if (!selectedOrder || !selectedOrder.mealId) return 0;
    return Number(selectedOrder.mealId.price || 0) * Number(selectedOrder.quantity || 0);
  }, [selectedOrder]);

  const formattedAmount = calculatedAmount.toFixed(2);
  const completedPayments = payments.filter((payment) => payment.paymentStatus === 'completed').length;
  const pendingPayments = payments.filter((payment) => payment.paymentStatus === 'pending').length;

  const shortId = (value) => {
    if (!value) return 'N/A';
    const text = String(value);
    return `${text.slice(0, 6)}...${text.slice(-4)}`;
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    if (!selectedOrderId) {
      setError('Please select an order for payment.');
      return;
    }

    if (paymentMethod === 'card') {
      if (!/^\d{16}$/.test(cardNumber.replace(/\s/g, ''))) {
        setError('Card number must be 16 digits.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(expiry)) {
        setError('Expiry should be in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cvv)) {
        setError('CVV should be 3 or 4 digits.');
        return;
      }
    }

    try {
      setSubmitting(true);
      clearFeedback();
      await api.processPayment({
        orderId: selectedOrderId,
        amount: calculatedAmount,
        paymentMethod,
      });

      setSuccess('Payment completed successfully. Digital receipt generated.');
      setCardNumber('');
      setExpiry('');
      setCvv('');
      await fetchData();
    } catch (error) {
      setError('Payment failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (paymentId, nextStatus) => {
    try {
      clearFeedback();
      await api.updatePaymentStatus(paymentId, { paymentStatus: nextStatus });
      setSuccess('Payment status updated.');
      await fetchData();
    } catch (updateError) {
      setError('Failed to update payment status.');
    }
  };

  const downloadReceipt = (payment) => {
    const lines = [
      'Digital Receipt',
      `Payment ID: ${payment._id}`,
      `Order ID: ${payment.orderId?._id || payment.orderId}`,
      `Amount: $${Number(payment.amount || 0).toFixed(2)}`,
      `Status: ${payment.paymentStatus}`,
      `Date: ${new Date(payment.createdAt).toLocaleString()}`,
      `${payment.receipt || ''}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `receipt-${payment._id}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (!user) return <div className="container mt-5"><p>Please login</p></div>;

  return (
    <div className="container mt-4 payment-page-wrap">
      <h1 className="payment-title mb-3">Payments</h1>
      <p className="payment-subtitle mb-4">Pay online, check payment history, update status, and download digital receipts.</p>

      <section className="payment-stats-grid mb-4">
        <article className="payment-stat-card">
          <p className="payment-stat-label">Confirmed Orders</p>
          <h3>{orders.length}</h3>
        </article>
        <article className="payment-stat-card">
          <p className="payment-stat-label">Completed Payments</p>
          <h3>{completedPayments}</h3>
        </article>
        <article className="payment-stat-card">
          <p className="payment-stat-label">Pending Payments</p>
          <h3>{pendingPayments}</h3>
        </article>
      </section>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="row g-4">
        <div className="col-lg-7">
          <div className="card payment-main-card">
            <div className="card-header payment-card-header">
              <h3>Online Payment</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handlePayment}>
                <div className="mb-3">
                  <label htmlFor="order" className="form-label">Select Order</label>
                  <select
                    id="order"
                    className="form-select payment-input"
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    required
                  >
                    <option value="">Select confirmed order</option>
                    {orders.map((order) => (
                      <option key={order._id} value={order._id}>
                        {order.mealId?.name || 'Meal'} x {order.quantity} ({shortId(order._id)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="method" className="form-label">Payment Method</label>
                    <select
                      id="method"
                      className="form-select payment-input"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      <option value="card">Card</option>
                      <option value="wallet">Wallet</option>
                      <option value="bank">Bank Transfer</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Bill Amount</label>
                    <div className="payment-amount-box">${formattedAmount}</div>
                  </div>
                </div>

                {paymentMethod === 'card' && (
                  <div className="row g-3 mt-1">
                    <div className="col-12">
                      <label htmlFor="cardNumber" className="form-label">Card Number</label>
                      <input
                        id="cardNumber"
                        className="form-control payment-input"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value.replace(/[^\d]/g, '').slice(0, 16))}
                        placeholder="1234123412341234"
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="expiry" className="form-label">Expiry (MM/YY)</label>
                      <input
                        id="expiry"
                        className="form-control payment-input"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value.slice(0, 5))}
                        placeholder="12/27"
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="cvv" className="form-label">CVV</label>
                      <input
                        id="cvv"
                        className="form-control payment-input"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
                        placeholder="123"
                        required
                      />
                    </div>
                  </div>
                )}

                <button type="submit" className="btn payment-primary-btn w-100 mt-3" disabled={submitting}>
                  {submitting ? 'Processing...' : 'Pay Online'}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card payment-main-card h-100">
            <div className="card-header payment-card-header">
              <h3>Bill Calculation</h3>
            </div>
            <div className="card-body">
              {selectedOrder ? (
                <div className="payment-bill-breakdown">
                  <div className="payment-line-item">
                    <span>Meal</span>
                    <strong>{selectedOrder.mealId?.name || 'N/A'}</strong>
                  </div>
                  <div className="payment-line-item">
                    <span>Unit Price</span>
                    <strong>${Number(selectedOrder.mealId?.price || 0).toFixed(2)}</strong>
                  </div>
                  <div className="payment-line-item">
                    <span>Quantity</span>
                    <strong>{selectedOrder.quantity}</strong>
                  </div>
                  <div className="payment-line-item payment-total-row">
                    <span>Total</span>
                    <strong>${formattedAmount}</strong>
                  </div>
                </div>
              ) : (
                <p className="text-muted mb-0">Select an order to see bill details.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-5">
        <h2 className="payment-history-title">Payment History & Transaction Tracking</h2>
        <div className="row g-3 mt-1">
          {payments.length > 0 ? (
            payments.map((payment) => (
              <div key={payment._id} className="col-md-6 col-lg-4">
                <div className="card payment-history-card h-100">
                  <div className="card-body d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <h5 className="mb-1">{payment.orderId?.mealId?.name || 'Order Payment'}</h5>
                      <span className={`payment-status payment-status-${payment.paymentStatus}`}>
                        {payment.paymentStatus}
                      </span>
                    </div>
                    <p className="mb-1">Amount: <strong>${Number(payment.amount || 0).toFixed(2)}</strong></p>
                    <p className="mb-1">Order: {shortId(payment.orderId?._id || payment.orderId)}</p>
                    <p className="mb-2">Date: {new Date(payment.createdAt).toLocaleString()}</p>
                    <p className="small text-muted mb-3">Receipt: {payment.receipt}</p>

                    <div className="mt-auto d-flex flex-wrap gap-2">
                      <select
                        className="form-select form-select-sm payment-history-select"
                        defaultValue={payment.paymentStatus}
                        onChange={(e) => handleStatusUpdate(payment._id, e.target.value)}
                      >
                        <option value="pending">pending</option>
                        <option value="completed">completed</option>
                        <option value="failed">failed</option>
                      </select>
                      <button
                        type="button"
                        className="btn btn-sm payment-receipt-btn"
                        onClick={() => downloadReceipt(payment)}
                      >
                        Download Receipt
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-12">
              <p className="text-muted">No payment history yet.</p>
            </div>
          )}
        </div>
      </section>

    </div>
  );
};

export default Payment;