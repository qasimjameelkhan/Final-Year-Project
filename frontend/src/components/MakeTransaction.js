import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { getWalletDetails, clearErrors } from "../actions/walletActions";
import { getCart } from "../actions/cartActions";
import {
  createOrder,
  clearErrors as clearOrderErrors,
} from "../actions/orderActions";

const MakeTransaction = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { cartItems } = useSelector((state) => state.cart);
  const {
    wallet,
    loading: walletLoading,
    error: walletError,
  } = useSelector((state) => state.wallet);
  const {
    loading: orderLoading,
    error: orderError,
    order,
  } = useSelector((state) => state.order);

  useEffect(() => {
    if (walletError) {
      toast.error(walletError);
      dispatch(clearErrors());
    }
    if (orderError) {
      toast.error(orderError);
      dispatch(clearOrderErrors());
    }
    if (order) {
      toast.success("Order placed successfully!");
      navigate("/buyer-dashboard");
    }
  }, [walletError, orderError, order, dispatch, navigate]);

  useEffect(() => {
    dispatch(getWalletDetails());
    dispatch(getCart());
  }, [dispatch]);

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => total + item.art.price, 0);
  };

  const calculateCommission = () => {
    const subtotal = calculateTotal();
    return (subtotal * 0.05).toFixed(2);
  };

  const calculateGrandTotal = () => {
    const subtotal = calculateTotal();
    const commission = parseFloat(calculateCommission());
    return (subtotal + commission).toFixed(2);
  };

  const handleConfirmTransaction = () => {
    // Create orders for each cart item
    cartItems.forEach((item) => {
      dispatch(
        createOrder({
          artId: item.art.id,
          quantity: 1,
        })
      );
    });
  };

  if (walletLoading || orderLoading) {
    return <div className="loading">Loading...</div>;
  }

  const totalAmount = parseFloat(calculateGrandTotal());
  const remainingBalance = wallet ? wallet.amount - totalAmount : 0;

  return (
    <div className="transaction-container">
      <div className="transaction-card">
        <h2>Confirm Your Purchase</h2>

        <div className="transaction-details">
          <div className="detail-item">
            <span>Total Items:</span>
            <span>{cartItems.length}</span>
          </div>

          <div className="detail-item">
            <span>Subtotal:</span>
            <span>${calculateTotal().toFixed(2)}</span>
          </div>

          <div className="detail-item">
            <span>Commission (5%):</span>
            <span>${calculateCommission()}</span>
          </div>

          <div className="detail-item total">
            <span>Total Amount:</span>
            <span>${totalAmount}</span>
          </div>

          <div className="detail-item">
            <span>Current Wallet Balance:</span>
            <span>${wallet?.amount?.toFixed(2) || 0}</span>
          </div>

          <div className="detail-item remaining">
            <span>Remaining Balance:</span>
            <span>${remainingBalance.toFixed(2)}</span>
          </div>
        </div>

        <div className="transaction-actions">
          <Link to="/cart" className="back-btn">
            Back to Cart
          </Link>
          <button
            className="confirm-btn"
            onClick={handleConfirmTransaction}
            disabled={remainingBalance < 0}
          >
            Confirm Purchase
          </button>
        </div>
      </div>

      <style jsx>{`
        .transaction-container {
          max-width: 600px;
          margin: 2rem auto;
          padding: 0 1rem;
        }

        .transaction-card {
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: var(--r-card);
          box-shadow: var(--shadow-soft);
          padding: 2rem;
        }

        h2 {
          text-align: center;
          color: var(--ink);
          margin-bottom: 2rem;
          font-size: 1.8rem;
        }

        .transaction-details {
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: var(--r-control);
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .detail-item {
          display: flex;
          justify-content: space-between;
          padding: 0.8rem 0;
          border-bottom: 1px solid var(--line);
        }

        .detail-item:last-child {
          border-bottom: none;
        }

        .detail-item.total {
          font-weight: bold;
          font-size: 1.1rem;
          color: var(--ink);
        }

        .detail-item.remaining {
          font-weight: bold;
          color: ${remainingBalance >= 0 ? "#28a745" : "#dc3545"};
        }

        .transaction-actions {
          display: flex;
          gap: 1rem;
          justify-content: center;
        }

        .back-btn,
        .confirm-btn {
          padding: 0.8rem 1.5rem;
          border-radius: 10px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .back-btn {
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          color: var(--ink);
          text-decoration: none;
          border: 1px solid var(--line);
        }

        .back-btn:hover {
          background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
        }

        .confirm-btn {
          background: var(--success);
          color: white;
          border: none;
        }

        .confirm-btn:hover {
          background: var(--success);
        }

        .confirm-btn:disabled {
          background: var(--ink-soft);
          cursor: not-allowed;
        }

        .loading {
          text-align: center;
          padding: 2rem;
          color: var(--ink-soft);
        }
      `}</style>
    </div>
  );
};

export default MakeTransaction;
