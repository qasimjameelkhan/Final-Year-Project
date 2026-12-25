import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getAllBuyers } from "../../actions/usersAction";
import { toast } from "react-toastify";
import Loader from "../Loader";
import SideBar from "./SideBar";

const BuyersList = () => {
  const dispatch = useDispatch();
  const { buyers, loading, error } = useSelector((state) => state.buyers);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch({ type: "CLEAR_ERRORS" });
    }
    dispatch(getAllBuyers());
  }, [dispatch, error]);

  return (
    <div className="admin-dashboard">
      <SideBar />
      <div className="main-content">
        <div className="buyers-list-container">
          <h1>Buyers List</h1>
          {loading ? (
            <Loader />
          ) : (
            <>
              {error && <p className="error-message">{error}</p>}
              {buyers && buyers.length > 0 ? (
                <div className="table-container">
                  <table className="buyers-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Address</th>
                        <th>Joined Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buyers.map((buyer) => (
                        <tr key={buyer.id}>
                          <td>{buyer.username}</td>
                          <td>{buyer.email}</td>
                          <td>{buyer.phone || "N/A"}</td>
                          <td>
                            {buyer.address
                              ? `${buyer.address.street}, ${buyer.address.city}, ${buyer.address.country}`
                              : "N/A"}
                          </td>
                          <td>
                            {new Date(buyer.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                !loading && <p className="no-data">No buyers found.</p>
              )}
            </>
          )}

          <style jsx>{`
            .admin-dashboard {
              display: flex;
              min-height: 100vh;
            }

            .main-content {
              flex: 1;
              margin-left: 250px;
              background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
              min-height: 100vh;
            }

            .buyers-list-container {
              padding: 2rem;
            }

            h1 {
              color: var(--ink);
              margin-bottom: 1.5rem;
              font-size: 1.5rem;
            }

            .table-container {
              overflow-x: auto;
            }

            .buyers-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 1rem;
            }

            .buyers-table th,
            .buyers-table td {
              padding: 1rem;
              text-align: left;
              border-bottom: 1px solid var(--line);
            }

            .buyers-table th {
              background-color: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
              font-weight: 600;
              color: var(--ink);
            }

            .buyers-table tr:hover {
              background-color: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
            }

            .status-badge {
              padding: 0.25rem 0.5rem;
              border-radius: 10px;
              font-size: 0.875rem;
              font-weight: 500;
            }

            .status-badge.active {
              background-color: var(--success-soft);
              color: var(--success);
            }

            .status-badge.inactive {
              background-color: var(--danger-soft);
              color: var(--danger);
            }

            .error-message {
              color: var(--danger);
              margin-bottom: 1rem;
            }

            .no-data {
              text-align: center;
              color: var(--ink-soft);
              padding: 2rem;
            }

            @media (max-width: 768px) {
              .main-content {
                margin-left: 60px;
              }

              .buyers-list-container {
                padding: 1rem;
              }

              .buyers-table th,
              .buyers-table td {
                padding: 0.75rem;
                font-size: 0.875rem;
              }
            }
          `}</style>
        </div>
      </div>
    </div>
  );
};

export default BuyersList;
