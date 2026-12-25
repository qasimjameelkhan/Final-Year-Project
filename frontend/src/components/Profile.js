import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const Profile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const navigate = useNavigate();

  const handleEditProfile = () => {
    setIsEditing(!isEditing);
  };

  const handleNavigateToHome = () => {
    navigate("/");
  };

  return (
    <div style={styles.profileContainer}>
      <div style={styles.profileHeader}>
        <h1 style={styles.headerTitle}>User Profile</h1>
        <p style={styles.headerText}>Welcome to your profile page!</p>
      </div>

      <div style={styles.profileBody}>
        <button style={styles.editBtn} onClick={handleEditProfile}>
          {isEditing ? "Cancel Edit" : "Edit Profile"}
        </button>

        <button style={styles.purchaseBtn} onClick={handleNavigateToHome}>
          Go to Home
        </button>

        {isEditing && (
          <div style={styles.editForm}>
            <h2 style={styles.editFormTitle}>Edit your profile details:</h2>
            <div style={styles.formGroup}>
              <label style={styles.label}>Name</label>
              <input
                type="text"
                placeholder="Enter your name"
                style={styles.input}
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                style={styles.input}
              />
            </div>
            <button style={styles.saveBtn}>Save Changes</button>
          </div>
        )}
      </div>
    </div>
  );
};

// Inline styles for the Profile component
const styles = {
  profileContainer: {
    backgroundColor: "#f5f7fb",
    padding: "40px",
    borderRadius: "var(--r-control)",
    boxShadow: "var(--shadow-soft)",
    maxWidth: "800px",
    margin: "20px auto",
    fontFamily: "inherit",
  },
  profileHeader: {
    textAlign: "center",
    marginBottom: "30px",
  },
  headerTitle: {
    fontSize: "36px",
    color: "var(--ink)",
    marginBottom: "10px",
  },
  headerText: {
    fontSize: "18px",
    color: "var(--ink-soft)",
  },
  profileBody: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  editBtn: {
    padding: "12px 20px",
    fontSize: "16px",
    cursor: "pointer",
    border: "none",
    borderRadius: "10px",
    transition: "background-color 0.3s",
    margin: "10px 0",
    backgroundColor: "var(--accent)",
    color: "white",
  },
  purchaseBtn: {
    padding: "12px 20px",
    fontSize: "16px",
    cursor: "pointer",
    border: "none",
    borderRadius: "10px",
    backgroundColor: "var(--accent)",
    color: "white",
    marginTop: "10px",
  },
  editForm: {
    marginTop: "20px",
    backgroundColor: "var(--glass)", backdropFilter: "var(--blur)", WebkitBackdropFilter: "var(--blur)",
    padding: "20px",
    borderRadius: "var(--r-control)",
    boxShadow: "var(--shadow-soft)",
    width: "100%",
    maxWidth: "400px",
  },
  editFormTitle: {
    fontSize: "24px",
    color: "var(--ink)",
    marginBottom: "15px",
  },
  formGroup: {
    marginBottom: "15px",
  },
  label: {
    fontSize: "14px",
    color: "var(--ink-soft)",
  },
  input: {
    width: "100%",
    padding: "10px",
    fontSize: "16px",
    border: "1px solid var(--line)",
    borderRadius: "10px",
    marginTop: "5px",
  },
  saveBtn: {
    backgroundColor: "var(--warn)",
    color: "white",
    padding: "12px 20px",
    fontSize: "16px",
    cursor: "pointer",
    border: "none",
    borderRadius: "10px",
    marginTop: "20px",
  },
};

export default Profile;
