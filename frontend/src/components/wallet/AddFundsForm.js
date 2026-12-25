import React, { useState } from "react";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { useDispatch } from "react-redux";
import { createPaymentIntent, addFunds } from "../../actions/walletActions";
import { toast } from "react-toastify";
import Loader from "../Loader";
import { useNavigate } from "react-router-dom";

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      fontSize: "16px",
      fontWeight: "500",
      color: "var(--ink)",
      "::placeholder": {
        color: "var(--ink-soft)",
      },
      ":-webkit-autofill": {
        color: "var(--ink)",
      },
    },
    invalid: {
      color: "var(--danger)",
      iconColor: "#EF4444",
    },
  },
};

const AddFundsForm = () => {
  const dispatch = useDispatch();
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const [amount, setAmount] = useState("");
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      toast.error("Payment system is not ready. Please try again.");
      return;
    }

    if (!amount || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    setProcessing(true);

    try {
      const clientSecret = await dispatch(createPaymentIntent(amount));

      const { error: stripeError, paymentIntent } =
        await stripe.confirmCardPayment(clientSecret, {
          payment_method: {
            card: elements.getElement(CardElement),
          },
        });

      if (stripeError) {
        toast.error(stripeError.message);
        return;
      }

      if (paymentIntent.status === "succeeded") {
        await dispatch(addFunds(paymentIntent.id));
        toast.success("Funds added successfully!");
        setAmount("");
        navigate("/wallet");
      }
    } catch (error) {
      toast.error(error.message || "Something went wrong!");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="form-container">
      <h2 className="form-title">Add Funds to Your Wallet</h2>
      <form onSubmit={handleSubmit} className="form">
        {/* Amount Input */}
        <div className="form-group">
          <label htmlFor="amount" className="label">
            Amount to Add
          </label>
          <div className="input-container">
            <div className="currency-symbol">$</div>
            <input
              type="number"
              id="amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="amount-input"
              placeholder="0.00"
              min="1"
              step="0.01"
              required
              disabled={processing}
            />
            <div className="currency-code">USD</div>
          </div>
        </div>

        {/* Card Element */}
        <div className="form-group">
          <label className="label">Card Information</label>
          <div className="card-element-container">
            <CardElement options={CARD_ELEMENT_OPTIONS} />
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!stripe || processing}
          className={`submit-button ${processing ? "processing" : ""}`}
        >
          {processing ? (
            <div className="processing-content">
              <svg className="spinner" viewBox="0 0 24 24">
                <circle
                  className="spinner-circle"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="spinner-path"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Processing...
            </div>
          ) : (
            "Add Funds"
          )}
        </button>
      </form>

      <style jsx>{`
        .form-container {
          padding: 2rem;
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border-radius: var(--r-card);
          box-shadow: var(--shadow-soft);
        }

        .form-title {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--ink);
          margin-bottom: 2rem;
        }

        .form {
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .label {
          font-size: 0.875rem;
          font-weight: 500;
          color: var(--ink);
        }

        .input-container {
          position: relative;
          display: flex;
          align-items: center;
        }

        .currency-symbol,
        .currency-code {
          position: absolute;
          color: var(--ink-soft);
          font-size: 1.125rem;
          pointer-events: none;
        }

        .currency-symbol {
          left: 1rem;
        }

        .currency-code {
          right: 1rem;
        }

        .amount-input {
          width: 100%;
          padding: 0.75rem 3rem;
          font-size: 1.125rem;
          border: 1px solid var(--line);
          border-radius: var(--r-control);
          transition: all 0.2s;
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
        }

        .amount-input:focus {
          outline: none;
          border-color: var(--accent);
          box-shadow: var(--shadow-soft);
        }

        .amount-input:disabled {
          background-color: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          cursor: not-allowed;
        }

        .card-element-container {
          padding: 1rem;
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
          border: 1px solid var(--line);
          border-radius: var(--r-control);
          transition: all 0.2s;
        }

        .card-element-container:focus-within {
          border-color: var(--accent);
          box-shadow: var(--shadow-soft);
        }

        .submit-button {
          padding: 0.75rem 1.5rem;
          font-size: 0.875rem;
          font-weight: 500;
          color: white;
          background-color: var(--accent);
          border: none;
          border-radius: var(--r-control);
          cursor: pointer;
          transition: all 0.2s;
        }

        .submit-button:hover:not(:disabled) {
          background-color: var(--accent-deep);
        }

        .submit-button:disabled {
          background-color: var(--ink-soft);
          cursor: not-allowed;
        }

        .processing-content {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }

        .spinner {
          animation: spin 1s linear infinite;
          width: 1rem;
          height: 1rem;
        }

        .spinner-circle {
          opacity: 0.25;
        }

        .spinner-path {
          opacity: 0.75;
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 640px) {
          .form-container {
            padding: 1.5rem;
          }

          .form-title {
            font-size: 1.25rem;
          }

          .amount-input {
            font-size: 1rem;
          }
        }
      `}</style>
    </div>
  );
};

export default AddFundsForm;
