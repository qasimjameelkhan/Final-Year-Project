import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Auth from "./components/Auth/Auth";
import Navbar from "./components/Navbar"; // Navbar component
import Artists from "./components/Artists";
import Artworks from "./components/Artworks";
import ArtistDashboard from "./components/ArtistDashboard";
import BuyerDashboard from "./components/BuyerDashboard";
import HeroSection from "./components/HeroSection"; // Moved inside Home
import RoleSelection from "./components/RoleSelection";
import Profile from "./components/Profile";
import Footer from "./components/Footer";
import ProtectedRoute from "./utils/ProtectedRoute";
import Dashboard from "./components/admin/Dashboard";
import ArtistsList from "./components/admin/ArtistsList";
import { ToastContainer } from "react-toastify";
import LatestArts from "./components/LatestArts";
import ArtDetails from "./components/ArtDetails";
import Cart from "./components/Cart";
import Wallet from "./components/wallet/Wallet";
import WalletWrapper from "./components/wallet/WalletWrapper";
import MakeTransaction from "./components/MakeTransaction";
import BuyersList from "./components/admin/BuyersList";
import ChatView from "./components/chat/ChatView";
import VerifyArtwork from "./components/VerifyArtwork";
import ClaimArtwork from "./components/ClaimArtwork";
import ReviewQueue from "./components/admin/ReviewQueue";
import DisputesAdmin from "./components/admin/DisputesAdmin";
import ArtistVerificationAdmin from "./components/admin/ArtistVerificationAdmin";
import RecommendedForYou from "./components/RecommendedForYou";

const App = () => {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} /> {/* Home route */}
        <Route path="/auth" element={<Auth />} /> {/* Login/Sign Up route */}
        {/* Routes for other sections */}
        <Route path="/whatsnew" element={<LatestArts />} />
        <Route path="/artists" element={<Artists />} />
        <Route path="/artworks" element={<Artworks />} />
        <Route path="/art/:id" element={<ArtDetails />} />
        <Route path="/verify" element={<VerifyArtwork />} />
        <Route path="/claim/:artId" element={<ClaimArtwork />} />
        {/* protected routes */}
        <Route path="/" element={<ProtectedRoute />}>
          {/* admin panel */}
          <Route path="/admin-dashboard" element={<Dashboard />} />
          <Route path="/artists-lists" element={<ArtistsList />} />
          <Route path="/buyer-lists" element={<BuyersList />} />
          <Route path="/admin-reviews" element={<ReviewQueue />} />
          <Route path="/admin-disputes" element={<DisputesAdmin />} />
          <Route path="/admin-artists" element={<ArtistVerificationAdmin />} />

          {/* Dashboard routes */}
          <Route path="/artist-dashboard" element={<ArtistDashboard />} />
          <Route path="/buyer-dashboard" element={<BuyerDashboard />} />
          {/* Role selection route */}
          <Route path="/select-role" element={<RoleSelection />} />
          <Route path="/profile" element={<Profile />} />
          {/* Chat route */}
          <Route path="/chat" element={<ChatView />} />
          {/* Latest Arts route */}
          {/* Wallet and Cart routes */}
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/checkOut" element={<WalletWrapper />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/make-transaction" element={<MakeTransaction />} />
        </Route>
      </Routes>

      <Footer />
      <ToastContainer />
    </BrowserRouter>
  );
};

// Home page: hero, recommendations, and how an artwork gets onto ArtistryHub
const STEPS = [
  {
    title: "The artist uploads",
    text: "New artists sign up with a portfolio, which we check before their first sale.",
  },
  {
    title: "We check for copies",
    text: "Each image is compared with every artwork here and searched for on the web.",
  },
  {
    title: "Authorship is recorded",
    text: "The artist's claim is written to the Polygon blockchain, so anyone can check it.",
  },
  {
    title: "You buy with cover",
    text: "The artist is paid 14 days after your purchase. If the piece proves stolen, you get a refund.",
  },
];

const Home = () => (
  <div className="home">
    <HeroSection />
    <RecommendedForYou />

    <div className="journey-wrap">
    <section className="journey glass prism-edge" aria-labelledby="journey-title">
      <div className="journey-head">
        <h2 id="journey-title">How a piece gets here</h2>
        <p>Four checks stand between an upload and your wall.</p>
      </div>
      <ol className="journey-steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <span className="journey-num" aria-hidden="true">{i + 1}</span>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
      <div className="journey-links">
        <Link to="/artists" className="btn-glass">Meet the artists</Link>
        <Link to="/whatsnew" className="btn-glass">See what's new</Link>
      </div>
    </section>
    </div>

    <style>{`
      .journey-wrap {
        max-width: 1200px;
        margin: 3rem auto 4rem;
        padding: 0 1.5rem;
      }
      .journey {
        padding: 2.5rem;
        border-radius: var(--r-panel);
      }
      .journey-head h2 {
        font-size: clamp(1.5rem, 2.6vw, 2rem);
        margin: 0;
      }
      .journey-head p {
        color: var(--ink-soft);
        margin: 0.4rem 0 0;
      }
      .journey-steps {
        list-style: none;
        margin: 2rem 0 0;
        padding: 0;
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 1.5rem;
        counter-reset: none;
      }
      .journey-steps li {
        position: relative;
        padding-top: 3.25rem;
      }
      /* a thin line of light joins the steps */
      .journey-steps li::before {
        content: "";
        position: absolute;
        top: 1.1rem;
        left: 2.6rem;
        right: -1.5rem;
        height: 1.5px;
        background: linear-gradient(90deg, rgba(107, 78, 255, 0.45), rgba(31, 181, 214, 0.25));
      }
      .journey-steps li:last-child::before {
        display: none;
      }
      .journey-num {
        position: absolute;
        top: 0;
        left: 0;
        width: 2.25rem;
        height: 2.25rem;
        display: grid;
        place-items: center;
        border-radius: 50%;
        font-family: var(--font-display);
        font-size: 0.95rem;
        color: var(--accent);
        background: var(--glass-strong);
        border: 1px solid var(--glass-line);
        box-shadow: var(--shadow-soft);
      }
      .journey-steps h3 {
        font-size: 1.05rem;
        margin: 0 0 0.35rem;
      }
      .journey-steps p {
        color: var(--ink-soft);
        font-size: 0.93rem;
        margin: 0;
      }
      .journey-links {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-top: 2.25rem;
      }
      .journey-links a {
        text-decoration: none;
      }
      @media (max-width: 900px) {
        .journey { padding: 1.75rem; }
        .journey-steps { grid-template-columns: 1fr 1fr; row-gap: 2rem; }
        .journey-steps li:nth-child(2)::before { display: none; }
      }
      @media (max-width: 560px) {
        .journey-steps { grid-template-columns: 1fr; }
        .journey-steps li::before { display: none; }
      }
    `}</style>
  </div>
);

export default App;
