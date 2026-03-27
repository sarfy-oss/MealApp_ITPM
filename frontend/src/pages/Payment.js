import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { api } from '../services/api';

const Payment = () => {
  const { user } = useContext(AuthContext);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [amount, setAmount] = useState('');
  const [orderId, setOrderId] = useState('');
  const [receipt, setReceipt] = useState(null);

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.processPayment({ orderId, amount });
      setReceipt(data);
      alert('Payment successful');
    } catch (error) {
      alert('Payment failed');
    }
  };

  if (!user) return <div className="container mt-5"><p>Please login</p></div>;

  return (
    <div className="container mt-5">
      <h1 className="text-center mb-4">Payment</h1>
      {!receipt ? (
        <div className="row justify-content-center">
          <div className="col-md-6">
            <div className="card">
              <div className="card-header">
                <h3>Payment Form</h3>
              </div>
              <div className="card-body">
                <form onSubmit={handlePayment}>
                  <div className="mb-3">
                    <label htmlFor="orderId" className="form-label">Order ID</label>
                    <input
                      type="text"
                      className="form-control"
                      id="orderId"
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="amount" className="form-label">Amount</label>
                    <input
                      type="number"
                      className="form-control"
                      id="amount"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="cardNumber" className="form-label">Card Number</label>
                    <input
                      type="text"
                      className="form-control"
                      id="cardNumber"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      required
                    />
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="expiry" className="form-label">Expiry (MM/YY)</label>
                      <input
                        type="text"
                        className="form-control"
                        id="expiry"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="cvv" className="form-label">CVV</label>
                      <input
                        type="text"
                        className="form-control"
                        id="cvv"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary w-100">Pay</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="row justify-content-center">
          <div className="col-md-6">
            <div className="card">
              <div className="card-header">
                <h3 className="text-center">Receipt</h3>
              </div>
              <div className="card-body">
                <p><strong>Order ID:</strong> {receipt.orderId}</p>
                <p><strong>Amount:</strong> ${receipt.amount}</p>
                <p><strong>Status:</strong> {receipt.paymentStatus}</p>
                <p>{receipt.receipt}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payment;