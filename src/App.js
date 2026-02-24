import React from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import DoctorPortal from './pages/DoctorPortal';
import EHRPortal from './pages/EHRPortal';
import PatientPortal from './pages/PatientPortal';

const styles = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --navy: #f0f7ff;
    --navy2: #e8f4fd;
    --teal: #0077b6;
    --teal2: #005f8e;
    --accent: #e63946;
    --gold: #f4a261;
    --white: #1a1a2e;
    --muted: #4a5568;
    --card: #ffffff;
    --border: rgba(0, 119, 182, 0.15);
    --font-head: 'Syne', sans-serif;
    --font-body: 'DM Sans', sans-serif;
  }

  body {
    font-family: var(--font-body);
    background: #f0f7ff;
    color: #1a1a2e;
    min-height: 100vh;
  }

  /* NAV */
  .nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 2.5rem;
    height: 64px;
    background: rgba(255, 255, 255, 0.95);
    border-bottom: 1px solid rgba(0, 119, 182, 0.15);
    position: sticky;
    top: 0;
    z-index: 100;
    backdrop-filter: blur(12px);
  }
  .nav-logo {
    font-family: var(--font-head);
    font-size: 1.4rem;
    font-weight: 800;
    color: #0077b6;
    text-decoration: none;
    letter-spacing: -0.5px;
  }
  .nav-logo span { color: var(--white); }
  .nav-links { display: flex; gap: 0.5rem; }
  .nav-link {
    padding: 0.45rem 1.1rem;
    border-radius: 8px;
    text-decoration: none;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--muted);
    transition: all 0.2s;
  }
  .nav-link:hover { color: var(--white); background: rgba(255,255,255,0.06); }
  .nav-link.active { color: #ffffff; background: #0077b6; font-weight: 600; }

  /* HERO */
  .hero {
    text-align: center;
    padding: 5rem 2rem 3rem;
    position: relative;
  }
  .hero::before {
    content: '';
    position: absolute;
    top: 0; left: 50%; transform: translateX(-50%);
    width: 600px; height: 300px;
    background: radial-gradient(ellipse, rgba(0, 119, 182, 0.08) 0%, transparent 70%);
    pointer-events: none;
  }
  .hero-tag {
    display: inline-block;
    background: rgba(0, 119, 182, 0.08);
    border: 1px solid rgba(0, 119, 182, 0.25);
    color: #0077b6;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 2px;
    text-transform: uppercase;
    padding: 0.35rem 1rem;
    border-radius: 100px;
    margin-bottom: 1.5rem;
  }
  .hero h1 {
    font-family: var(--font-head);
    font-size: clamp(2rem, 5vw, 3.5rem);
    font-weight: 800;
    line-height: 1.1;
    margin-bottom: 1rem;
    letter-spacing: -1px;
  }
  .hero h1 em { font-style: normal; color: var(--teal); }
  .hero p { color: var(--muted); font-size: 1.05rem; max-width: 520px; margin: 0 auto 2.5rem; line-height: 1.7; }

  /* PORTAL CARDS */
  .portal-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 1.5rem;
    max-width: 960px;
    margin: 0 auto;
    padding: 0 2rem 4rem;
  }
  .portal-card {
    background: #ffffff;
    border: 1px solid rgba(0, 119, 182, 0.15);
    border-radius: 16px;
    padding: 2rem;
    text-decoration: none;
    color: inherit;
    transition: all 0.25s;
    position: relative;
    overflow: hidden;
  }
  .portal-card::before {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0; height: 3px;
    background: var(--card-accent, var(--teal));
  }
  .portal-card:hover {
    transform: translateY(-4px);
    border-color: rgba(0, 119, 182, 0.4);
    box-shadow: 0 20px 40px rgba(0, 119, 182, 0.12);
  }
  .portal-icon {
    width: 52px; height: 52px;
    border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.5rem;
    margin-bottom: 1.25rem;
  }
  .portal-card h3 { font-family: var(--font-head); font-size: 1.2rem; font-weight: 700; margin-bottom: 0.5rem; }
  .portal-card p { color: var(--muted); font-size: 0.875rem; line-height: 1.6; }
  .portal-arrow { margin-top: 1.5rem; color: var(--teal); font-weight: 600; font-size: 0.875rem; }

  /* PAGE LAYOUT */
  .page { max-width: 1100px; margin: 0 auto; padding: 2.5rem 2rem; }
  .page-title { font-family: var(--font-head); font-size: 1.75rem; font-weight: 800; margin-bottom: 0.35rem; }
  .page-sub { color: var(--muted); font-size: 0.9rem; margin-bottom: 2rem; }

  /* CARDS */
  .card {
    background: #ffffff;
    border: 1px solid rgba(0, 119, 182, 0.15);
    border-radius: 14px;
    padding: 1.5rem;
    margin-bottom: 1.25rem;
  }
  .card-title { font-family: var(--font-head); font-size: 1rem; font-weight: 700; margin-bottom: 1rem; color: var(--teal); }

  /* INPUTS */
  .field { margin-bottom: 1rem; }
  .field label { display: block; font-size: 0.8rem; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 0.4rem; }
  .input {
    width: 100%;
    background: #f8faff;
    border: 1px solid rgba(0, 119, 182, 0.2);
    border-radius: 10px;
    padding: 0.7rem 1rem;
    color: #1a1a2e;
    font-family: var(--font-body);
    font-size: 0.95rem;
    outline: none;
    transition: border 0.2s;
  }
  .input:focus { border-color: #0077b6; }
  .input::placeholder { color: var(--muted); }
  textarea.input { resize: vertical; min-height: 120px; }

  /* BUTTONS */
  .btn {
    display: inline-flex; align-items: center; gap: 0.5rem;
    padding: 0.7rem 1.5rem;
    border-radius: 10px;
    border: none;
    font-family: var(--font-body);
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    text-decoration: none;
  }
  .btn-primary { background: #0077b6; color: #ffffff; }
  .btn-primary:hover { background: #005f8e; transform: translateY(-1px); }
  .btn-secondary { background: rgba(255,255,255,0.08); color: var(--white); }
  .btn-secondary:hover { background: rgba(255,255,255,0.14); }
  .btn-danger { background: rgba(255,107,107,0.15); color: var(--accent); border: 1px solid rgba(255,107,107,0.3); }
  .btn-danger:hover { background: rgba(255,107,107,0.25); }
  .btn-success { background: rgba(0,212,170,0.15); color: var(--teal); border: 1px solid var(--border); }
  .btn-success:hover { background: var(--teal); color: var(--navy); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
  .btn-sm { padding: 0.45rem 1rem; font-size: 0.82rem; }

  /* PATIENT LIST */
  .patient-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 1rem 1.25rem;
    background: #ffffff;
    border: 1px solid rgba(0, 119, 182, 0.15);
    border-radius: 10px;
    margin-bottom: 0.6rem;
    cursor: pointer;
    transition: all 0.2s;
  }
  .patient-row:hover { border-color: rgba(0, 119, 182, 0.4); background: #f0f7ff; }
  .patient-id { font-family: monospace; font-size: 0.8rem; color: var(--teal); font-weight: 700; }
  .patient-name { font-weight: 600; font-size: 0.95rem; }
  .patient-meta { font-size: 0.8rem; color: var(--muted); }

  /* BADGE */
  .badge {
    display: inline-block; padding: 0.25rem 0.7rem;
    border-radius: 100px; font-size: 0.75rem; font-weight: 600;
  }
  .badge-green { background: rgba(0,212,170,0.15); color: var(--teal); }
  .badge-yellow { background: rgba(255,211,42,0.15); color: var(--gold); }
  .badge-red { background: rgba(255,107,107,0.15); color: var(--accent); }

  /* FINDINGS */
  .findings-box {
    background: #f8faff;
    border: 1px solid rgba(0, 119, 182, 0.2);
    border-radius: 10px;
    padding: 1.25rem;
    font-size: 0.875rem;
    line-height: 1.8;
    white-space: pre-wrap;
    color: #1a1a2e;
  }
  .summary-box {
    background: #f0fff8;
    border: 1px solid rgba(0, 119, 182, 0.25);
    border-radius: 10px;
    padding: 1.25rem;
    font-size: 0.9rem;
    line-height: 1.8;
    white-space: pre-wrap;
    color: #1a1a2e;
  }

  /* TWO COL */
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
  @media (max-width: 700px) { .two-col { grid-template-columns: 1fr; } }

  /* LOADING */
  .loading {
    display: flex; align-items: center; gap: 0.75rem;
    padding: 1.5rem; color: var(--muted); font-size: 0.9rem;
  }
  .spinner {
    width: 20px; height: 20px;
    border: 2px solid rgba(0, 119, 182, 0.2);
    border-top-color: #0077b6;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ALERT */
  .alert {
    padding: 0.9rem 1.2rem; border-radius: 10px;
    font-size: 0.875rem; margin-bottom: 1rem;
  }
  .alert-success { background: rgba(0, 119, 182, 0.08); border: 1px solid rgba(0, 119, 182, 0.3); color: #0077b6; }
  .alert-error { background: rgba(255,107,107,0.1); border: 1px solid rgba(255,107,107,0.3); color: var(--accent); }

  /* EHR TAG */
  .ehr-tag {
    display: inline-block;
    background: rgba(244, 162, 97, 0.1);
    border: 1px solid rgba(244, 162, 97, 0.3);
    color: #f4a261;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    padding: 0.2rem 0.6rem;
    border-radius: 4px;
    margin-bottom: 0.5rem;
  }

  /* SEARCH BAR */
  .search-wrap { position: relative; margin-bottom: 1.25rem; }
  .search-wrap .input { padding-left: 2.75rem; }
  .search-icon { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 1rem; pointer-events: none; }

  /* SECTION DIVIDER */
  .divider { border: none; border-top: 1px solid var(--border); margin: 1.5rem 0; }

  /* SUMMARY HISTORY */
  .summary-item {
    background: #f8faff;
    border: 1px solid rgba(0, 119, 182, 0.15);
    border-radius: 10px;
    padding: 1rem 1.25rem;
    margin-bottom: 0.75rem;
  }
  .summary-date { font-size: 0.78rem; color: var(--muted); margin-bottom: 0.5rem; }

  /* PATIENT PORTAL BG */
  .patient-bg {
    background: linear-gradient(135deg, #f0f7ff 0%, #e8f4fd 100%);
    min-height: 100vh;
  }
`;

function NavBar() {
  const loc = useLocation();
  const isActive = (path) => loc.pathname.startsWith(path) ? 'nav-link active' : 'nav-link';
  return (
    <nav className="nav">
      <Link to="/" className="nav-logo">Clinerva<span>AI</span></Link>
      <div className="nav-links">
        <Link to="/doctor" className={isActive('/doctor')}>🩺 Doctor Portal</Link>
        <Link to="/ehr" className={isActive('/ehr')}>🏥 EHR Simulation</Link>
        <Link to="/patient" className={isActive('/patient')}>👤 Patient Portal</Link>
      </div>
    </nav>
  );
}

function Home() {
  return (
    <>
      <div className="hero">
        <div className="hero-tag">AI · Clinical Decision Support</div>
        <h1>Bridging the Gap Between<br /><em>Clinical Data</em> & Patient Care</h1>
        <p>AI-powered platform that helps doctors get instant clinical insights and delivers simple, understandable summaries to patients.</p>
      </div>
      <div className="portal-grid">
        <Link to="/doctor" className="portal-card" style={{ '--card-accent': '#00d4aa' }}>
          <div className="portal-icon" style={{ background: 'rgba(0,212,170,0.1)' }}>🩺</div>
          <h3>Doctor Portal</h3>
          <p>Upload lab reports & prescriptions. Get AI clinical findings. Approve and send patient summaries.</p>
          <div className="portal-arrow">Open Portal →</div>
        </Link>
        <Link to="/ehr" className="portal-card" style={{ '--card-accent': '#ffd32a' }}>
          <div className="portal-icon" style={{ background: 'rgba(255,211,42,0.1)' }}>🏥</div>
          <h3>EHR Simulation</h3>
          <p>Simulate real-world EHR API integration. Pull patient data, run AI analysis, push findings back.</p>
          <div className="portal-arrow">Open Simulation →</div>
        </Link>
        <Link to="/patient" className="portal-card" style={{ '--card-accent': '#ff6b6b' }}>
          <div className="portal-icon" style={{ background: 'rgba(255,107,107,0.1)' }}>👤</div>
          <h3>Patient Portal</h3>
          <p>Patients log in with their mobile number to view their approved medical summaries in plain language.</p>
          <div className="portal-arrow">Open Portal →</div>
        </Link>
      </div>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <style>{styles}</style>
      <NavBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/doctor/*" element={<DoctorPortal />} />
        <Route path="/ehr/*" element={<EHRPortal />} />
        <Route path="/patient/*" element={<PatientPortal />} />
      </Routes>
    </BrowserRouter>
  );
}
