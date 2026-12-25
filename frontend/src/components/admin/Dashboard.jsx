import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllTransactions,
  getAnalyticsSummary,
} from "../../actions/analyticsActions";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import SideBar from "./SideBar";
import { FiDollarSign, FiPercent, FiFeather, FiRepeat } from "react-icons/fi";
import Loader from "../Loader";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const Dashboard = () => {
  const dispatch = useDispatch();
  const { transactions, analytics, loading } = useSelector(
    (state) => state.analytics
  );

  useEffect(() => {
    dispatch(getAllTransactions());
    dispatch(getAnalyticsSummary());
  }, [dispatch]);

  // Prepare data for the sales chart
  const prepareChartData = () => {
    if (!transactions || transactions.length === 0) return null;

    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return date.toISOString().split("T")[0];
    }).reverse();

    const dailySales = last30Days.map((date) => {
      const dayTransactions = transactions.filter(
        (t) => t.date.split("T")[0] === date
      );
      return dayTransactions.reduce((sum, t) => sum + t.amount, 0);
    });

    return {
      labels: last30Days.map((date) => new Date(date).toLocaleDateString()),
      datasets: [
        {
          label: "Daily Transactions",
          data: dailySales,
          borderColor: "rgb(75, 192, 192)",
          tension: 0.1,
        },
      ],
    };
  };

  const chartData = prepareChartData();

  return (
    <div className="admin-dashboard">
      <SideBar />
      <div className="main-content">
        <div className="dashboard-content">
          <h1>Dashboard Overview</h1>

          {loading ? (
            <Loader />
          ) : (
            <>
              {/* Summary Cards */}
              <div className="summary-cards">
                <div className="card">
                  <div className="card-icon total-sales">
                    <FiDollarSign aria-hidden="true" />
                  </div>
                  <div className="card-info">
                    <h3>Total Sales</h3>
                    <p>${analytics?.totalSales?.toFixed(2) || "0.00"}</p>
                  </div>
                </div>

                <div className="card">
                  <div className="card-icon commission">
                    <FiPercent aria-hidden="true" />
                  </div>
                  <div className="card-info">
                    <h3>Total Commission</h3>
                    <p>${analytics?.totalCommission?.toFixed(2) || "0.00"}</p>
                  </div>
                </div>

                <div className="card">
                  <div className="card-icon arts">
                    <FiFeather aria-hidden="true" />
                  </div>
                  <div className="card-info">
                    <h3>Total Arts</h3>
                    <p>{analytics?.totalArts || 0}</p>
                  </div>
                </div>

                <div className="card">
                  <div className="card-icon transactions">
                    <FiRepeat aria-hidden="true" />
                  </div>
                  <div className="card-info">
                    <h3>Total Transactions</h3>
                    <p>{transactions?.length || 0}</p>
                  </div>
                </div>
              </div>

              {/* Sales Chart */}
              <div className="chart-container">
                <h2>Transactions Overview (Last 30 Days)</h2>
                {chartData ? (
                  <Line
                    data={chartData}
                    options={{
                      responsive: true,
                      plugins: {
                        legend: {
                          position: "top",
                        },
                        title: {
                          display: true,
                          text: "Daily Transactions Trend",
                        },
                      },
                    }}
                  />
                ) : (
                  <p className="no-data">No transactions data available</p>
                )}
              </div>

              {/* Recent Transactions */}
              <div className="recent-transactions">
                <h2>Recent Transactions</h2>
                <div className="transactions-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Buyer</th>
                        <th>Seller</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions?.slice(0, 5).map((transaction) => (
                        <tr key={transaction.id}>
                          <td>
                            {new Date(transaction.date).toLocaleDateString()}
                          </td>
                          <td>{transaction.buyer}</td>
                          <td>{transaction.seller}</td>
                          <td>${transaction.amount.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          <style jsx>{`
            .admin-dashboard {
              display: flex;
              min-height: 100vh;
              width: 100%;
            }

            .main-content {
              flex: 1;
              margin-left: 250px;
              background: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
              min-height: 100vh;
              width: 70%;
            }

            .dashboard-content {
              padding: 2rem;
            }

            h1 {
              color: var(--ink);
              margin-bottom: 2rem;
              font-size: 1.8rem;
            }

            h2 {
              color: var(--ink);
              margin: 2rem 0 1rem;
              font-size: 1.4rem;
            }

            .summary-cards {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
              gap: 1.5rem;
              margin-bottom: 2rem;
            }

            .card {
              background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
              border-radius: var(--r-control);
              padding: 1.5rem;
              display: flex;
              align-items: center;
              box-shadow: var(--shadow-soft);
              transition: transform 0.3s ease;
            }

            .card:hover {
              transform: translateY(-5px);
            }

            .card-icon {
              width: 50px;
              height: 50px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              margin-right: 1rem;
              font-size: 1.5rem;
              color: white;
            }

            .total-sales {
              background: var(--prism);
            }

            .commission {
              background: linear-gradient(135deg, #1fb5d6, #4fd6b0);
            }

            .arts {
              background: linear-gradient(135deg, #ffb36b, #ff7f9e);
            }

            .transactions {
              background: linear-gradient(135deg, #b48cff, #ff8ac4);
            }

            .card-info h3 {
              margin: 0;
              font-size: 1rem;
              color: var(--ink-soft);
            }

            .card-info p {
              margin: 0.5rem 0 0;
              font-size: 1.5rem;
              font-weight: 600;
              color: var(--ink);
            }

            .chart-container {
              background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
              border-radius: var(--r-control);
              padding: 1.5rem;
              margin-bottom: 2rem;
              box-shadow: var(--shadow-soft);
            }

            .recent-transactions {
              background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
              border-radius: var(--r-control);
              padding: 1.5rem;
              box-shadow: var(--shadow-soft);
            }

            .transactions-table {
              overflow-x: auto;
            }

            table {
              width: 100%;
              border-collapse: collapse;
            }

            th,
            td {
              padding: 1rem;
              text-align: left;
              border-bottom: 1px solid var(--line);
            }

            th {
              background-color: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
              font-weight: 600;
              color: var(--ink);
            }

            tr:hover {
              background-color: var(--glass-soft); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur);
            }

            .status-badge {
              padding: 0.25rem 0.75rem;
              border-radius: 20px;
              font-size: 0.875rem;
              font-weight: 500;
            }

            .status-badge.completed {
              background-color: var(--success-soft);
              color: var(--success);
            }

            .status-badge.pending {
              background-color: var(--warn-soft);
              color: var(--warn-ink);
            }

            .status-badge.failed {
              background-color: var(--danger-soft);
              color: var(--danger);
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

              .dashboard-content {
                padding: 1rem;
              }

              .summary-cards {
                grid-template-columns: 1fr;
              }

              th,
              td {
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

export default Dashboard;