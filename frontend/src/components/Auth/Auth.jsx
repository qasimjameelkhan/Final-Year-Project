import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { clearErrors, login, register } from "../../actions/userAction";

import { toast } from "react-toastify";
const Auth = () => {
  const dispatch = useDispatch();
  const naviagte = useNavigate();
  const { error, isAuthenticated, user } = useSelector((state) => state.user);

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState("");
  const [file, setFile] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (error) {
      setErrorMessage(error);
      dispatch(clearErrors());
      toast.error(error);
    }
    // BUYER
    // ARTIST
    // ADMIN
    if (isAuthenticated && user.type === "ADMIN") {
      naviagte("/admin-dashboard");
    } else if (isAuthenticated && user.type === "ARTIST") {
      naviagte("/artist-dashboard");
    } else if (isAuthenticated && user.type === "BUYER") {
      naviagte("/artworks");
    }
  }, [dispatch, error, isAuthenticated, naviagte, user]);

  const handleFileChange = (e) => {
    setErrorMessage(null);
    setFile(e.target.files[0]);
  };

  const handleAuthAction = async (e) => {
    e.preventDefault();
    setErrorMessage(""); // Clear previous error messages
    setNotice("");

    // Validation for username
    if (isSignUp === true) {
      const usernameRegex = /^.{6,20}$/;
      if (!usernameRegex.test(fullName)) {
        setErrorMessage("Username must be between 6 and 20 characters long.");
        return;
      }

      // Validation for password
      const passwordRegex = /^(?=.*[A-Z])(?=.*[a-zA-Z])(?=.*\d).{8,}$/;
      if (!passwordRegex.test(password)) {
        setErrorMessage(
          "Password must be at least 8 characters long, contain one uppercase letter, and include letters and numbers."
        );
        return;
      }
    }

    const RegisterformData = new FormData();
    RegisterformData.append("username", fullName);
    RegisterformData.append("email", email);
    RegisterformData.append("password", password);
    RegisterformData.append("type", role);
    if (file) {
      RegisterformData.append("files", file); // Attach the file
    }

    const formData = {
      email: email,
      password: password,
    };

    const clearFields = () => {
      setEmail("");
      setPassword("");
      setFullName("");
      setAddress("");
      setRole("");
      setFile(null);
    };

    if (isSignUp === true) {
      if (role === "ARTIST" && file === null) {
        setErrorMessage("Please upload your portfolio PDF.");
        return;
      }
      const created = await dispatch(register(RegisterformData));
      if (created) {
        const newEmail = email;
        clearFields();
        setEmail(newEmail);
        setIsSignUp(false);
        setNotice(
          role === "ARTIST"
            ? "Account created. Log in to continue. We're checking your portfolio now."
            : "Account created. Log in to continue."
        );
        toast.success("Account created");
      }
    } else {
      const ok = await dispatch(login(formData));
      if (ok) {
        clearFields();
        toast.success("Logged in");
      }
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-panel glass prism-edge">
        <aside className="auth-side">
          <h1>{isSignUp ? "Join ArtistryHub" : "Welcome back"}</h1>
          <p>
            {isSignUp
              ? "Buy original art with proof of who made it, or sell your own work with your authorship recorded on the blockchain."
              : "Log in to see your recommendations, cart and wallet, or to manage your artworks."}
          </p>
          <ul>
            <li>Every upload is checked for copies</li>
            <li>Authorship recorded on Polygon</li>
            <li>Refunds if a piece proves stolen</li>
          </ul>
        </aside>

        <section className="auth-form">
          <div className="auth-switch" role="tablist" aria-label="Log in or sign up">
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              className={!isSignUp ? "on" : ""}
              onClick={() => { setIsSignUp(false); setErrorMessage(""); setNotice(""); }}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignUp}
              className={isSignUp ? "on" : ""}
              onClick={() => { setIsSignUp(true); setErrorMessage(""); setNotice(""); }}
            >
              Sign up
            </button>
          </div>

          <form onSubmit={handleAuthAction}>
            {isSignUp && (
              <label>
                Username
                <input type="text" placeholder="6 to 20 characters" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </label>
            )}
            <label>
              Email
              <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                placeholder={isSignUp ? "8+ characters, a capital letter and a number" : "Your password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {isSignUp && (
              <>
                <label>
                  Address
                  <input type="text" placeholder="City and country" value={address} onChange={(e) => setAddress(e.target.value)} required />
                </label>
                <label>
                  I want to
                  <select value={role} onChange={(e) => setRole(e.target.value)} required>
                    <option value="">Choose one</option>
                    <option value="BUYER">Buy artwork</option>
                    <option value="ARTIST">Sell my artwork</option>
                  </select>
                </label>
                {role === "ARTIST" && (
                  <label>
                    Portfolio (PDF)
                    <input type="file" accept="application/pdf" onChange={handleFileChange} />
                    <span className="auth-hint">
                      Include images of your work. We check them before your first upload, usually within a minute.
                    </span>
                  </label>
                )}
              </>
            )}

            {notice && <div className="auth-notice" role="status">{notice}</div>}
            {errorMessage && <div className="auth-error" role="alert">{errorMessage}</div>}

            <button type="submit" className="btn-prism auth-submit">
              {isSignUp ? "Create account" : "Log in"}
            </button>
          </form>
        </section>
      </div>

      <style>{`
        .auth-wrap {
          max-width: 980px;
          margin: 3rem auto;
          padding: 0 1.5rem;
        }
        .auth-panel {
          display: grid;
          grid-template-columns: 1fr 1.1fr;
          border-radius: var(--r-panel);
          overflow: hidden;
        }
        .auth-side {
          padding: 2.75rem;
          background:
            radial-gradient(120% 90% at 0% 0%, rgba(107, 78, 255, 0.22), transparent 60%),
            radial-gradient(90% 80% at 100% 100%, rgba(31, 181, 214, 0.2), transparent 60%);
          border-right: 1px solid var(--glass-line);
        }
        .auth-side h1 {
          font-size: clamp(1.7rem, 3vw, 2.3rem);
          margin: 0 0 1rem;
        }
        .auth-side p {
          color: var(--ink-soft);
          margin: 0 0 1.75rem;
        }
        .auth-side ul {
          list-style: none;
          padding: 0;
          margin: 0;
          display: grid;
          gap: 0.7rem;
        }
        .auth-side li {
          position: relative;
          padding-left: 1.6rem;
          font-weight: 600;
          font-size: 0.95rem;
        }
        .auth-side li::before {
          content: "";
          position: absolute;
          left: 0;
          top: 0.3rem;
          width: 0.8rem;
          height: 0.8rem;
          border-radius: 3px;
          transform: rotate(45deg);
          background: var(--prism);
        }
        .auth-form {
          padding: 2.5rem 2.75rem;
          background: rgba(255, 255, 255, 0.45);
        }
        .auth-switch {
          display: inline-flex;
          padding: 4px;
          border-radius: 999px;
          background: rgba(23, 25, 51, 0.06);
          margin-bottom: 1.5rem;
        }
        .auth-switch button {
          border: none;
          background: none;
          padding: 0.5rem 1.2rem;
          border-radius: 999px;
          font-weight: 700;
          color: var(--ink-soft);
        }
        .auth-switch button.on {
          background: #fff;
          color: var(--ink);
          box-shadow: 0 4px 12px -6px rgba(43, 36, 120, 0.4);
        }
        .auth-form form {
          display: grid;
          gap: 1rem;
        }
        .auth-form label {
          display: grid;
          gap: 0.4rem;
          font-size: 0.88rem;
          font-weight: 700;
        }
        .auth-form input:not([type="file"]),
        .auth-form select {
          padding: 0.8rem 0.95rem;
          font-size: 0.98rem;
          font-weight: 500;
          width: 100%;
          box-sizing: border-box;
        }
        .auth-hint {
          font-weight: 500;
          color: var(--ink-soft);
          font-size: 0.82rem;
        }
        .auth-notice {
          padding: 0.7rem 0.9rem;
          border-radius: var(--r-control);
          background: var(--success-soft);
          color: var(--success);
          font-size: 0.9rem;
          font-weight: 600;
        }
        .auth-error {
          padding: 0.7rem 0.9rem;
          border-radius: var(--r-control);
          background: var(--danger-soft);
          color: var(--danger);
          font-size: 0.9rem;
          font-weight: 600;
        }
        .auth-submit {
          margin-top: 0.5rem;
          padding: 0.85rem;
          font-size: 1rem;
        }
        @media (max-width: 760px) {
          .auth-panel {
            grid-template-columns: 1fr;
          }
          .auth-side {
            padding: 2rem;
            border-right: none;
            border-bottom: 1px solid var(--glass-line);
          }
          .auth-side ul {
            display: none;
          }
          .auth-form {
            padding: 2rem;
          }
        }
      `}</style>
    </div>
  );
};

export default Auth;