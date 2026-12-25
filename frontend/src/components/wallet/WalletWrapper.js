import React, { useState, useEffect } from "react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import Loader from "../Loader";
import CheckOut from "./CheckOut";

// Initialize Stripe with your publishable key
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

// Stripe appearance configuration
const appearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#6B4EFF",
    colorBackground: "#ffffff",
    colorText: "#171933",
    colorDanger: "#E2445C",
    fontFamily:
      'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    spacingUnit: "4px",
    borderRadius: "14px",
    fontSizeBase: "16px",
  },
  rules: {
    ".Input": {
      border: "1px solid var(--line)",
      boxShadow: "var(--shadow-soft)",
      padding: "12px",
    },
    ".Input:focus": {
      border: "2px solid var(--accent)",
      boxShadow:
        "var(--shadow-soft)",
    },
    ".Label": {
      fontWeight: "500",
    },
    ".Error": {
      color: "var(--danger)",
      marginTop: "2px",
    },
  },
};

const WalletWrapper = () => {
  const [stripeReady, setStripeReady] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let mounted = true;

    const initializeStripe = async () => {
      try {
        const stripe = await stripePromise;
        if (mounted && stripe) {
          setStripeReady(true);
        }
      } catch (err) {
        if (mounted) {
          setError("Failed to initialize payment system");
          console.error("Error loading Stripe:", err);
        }
      }
    };

    initializeStripe();

    return () => {
      mounted = false;
    };
  }, []);

  if (error) {
    return (
      <div className="error-container">
        <div className="error-content">
          <p className="error-title">Error</p>
          <p className="error-message">{error}</p>
        </div>
        <style jsx>{`
          .error-container {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
          }
          .error-content {
            text-align: center;
            color: var(--danger);
          }
          .error-title {
            font-size: 1.25rem;
            font-weight: 700;
            margin-bottom: 0.5rem;
          }
          .error-message {
            font-size: 1rem;
          }
        `}</style>
      </div>
    );
  }

  if (!stripeReady) {
    return (
      <div className="loader-container">
        <Loader />
        <style jsx>{`
          .loader-container {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="wallet-wrapper">
      <Elements stripe={stripePromise} options={{ appearance }}>
        <CheckOut />
      </Elements>
      <style jsx>{`
        .wallet-wrapper {
          min-height: 100vh;
          background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
        }
      `}</style>
    </div>
  );
};

export default WalletWrapper;
