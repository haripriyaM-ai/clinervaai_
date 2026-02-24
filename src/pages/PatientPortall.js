import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

// ── LANGUAGE CONFIG FOR VOICE ──────────────────────────────
const LANG_BCP47 = {
  English: 'en-IN', Tamil: 'ta-IN', Hindi: 'hi-IN',
  Telugu: 'te-IN', Malayalam: 'ml-IN', Kannada: 'kn-IN',
};

// ── VOICE OVER BUTTON ──────────────────────────────────────
function VoiceOverButton({ text, language = 'English' }) {
  const [speaking, setSpeaking] = useState(false);
  const uttRef = useRef(null);

  useEffect(() => () => { if (window.speechSynthesis) window.speechSynthesis.cancel(); }, []);

  function toggleVoice() {
    if (!window.speechSynthesis) {
      alert('Voice is not supported in your browser. Please try Chrome or Edge.');
      return;
    }

    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang  = LANG_BCP47[language] || 'en-IN';
    utt.rate  = 0.85;   // slightly slower — easier to follow
    utt.pitch = 1;
    utt.volume = 1;

    utt.onstart = () => setSpeaking(true);
    utt.onend   = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);

    uttRef.current = utt;
    window.speechSynthesis.speak(utt);
  }

  return (
    <button onClick={toggleVoice}
      title={speaking ? 'Stop reading' : 'Listen to this summary read aloud'}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
        padding: '0.5rem 1.1rem', borderRadius: 8, border: 'none',
        cursor: 'pointer', fontWeight: 700, fontSize: '0.82rem',
        fontFamily: 'inherit', transition: 'all 0.2s',
        background: speaking ? 'rgba(220,38,38,0.12)' : 'rgba(0,119,182,0.1)',
        color: speaking ? '#dc2626' : 'var(--teal)',
        outline: speaking ? '2px solid rgba(220,38,38,0.3)' : 'none',
      }}>
      <span style={{ fontSize: '1rem' }}>{speaking ? '⏹' : '🔊'}</span>
      {speaking ? 'Stop Reading' : 'Listen'}
    </button>
  );
}

// ── ALLERGY BOX ───────────────────────────────────────────
function AllergyBox({ allergies }) {
  const list = Array.isArray(allergies) ? allergies : (typeof allergies === 'string' ? JSON.parse(allergies || '[]') : []);
  return (
    <div style={{ background: list.length > 0 ? 'rgba(220,38,38,0.06)' : 'rgba(16,185,129,0.05)', border: `1px solid ${list.length > 0 ? 'rgba(220,38,38,0.25)' : 'rgba(16,185,129,0.25)'}`, borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
        <span style={{ fontSize: '1.1rem' }}>{list.length > 0 ? '⚠️' : '✅'}</span>
        <span style={{ fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1.2, color: list.length > 0 ? '#dc2626' : '#059669' }}>Known Allergies</span>
      </div>
      {list.length > 0
        ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {list.map((a, i) => <span key={i} style={{ background: 'rgba(220,38,38,0.12)', color: '#dc2626', padding: '0.3rem 0.8rem', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600 }}>{a}</span>)}
          </div>
        : <div style={{ fontSize: '0.875rem', color: '#059669', fontWeight: 500 }}>None on record — no known allergies</div>}
    </div>
  );
}

// ── COMORBIDITIES BOX ─────────────────────────────────────
function ComorbiditiesBox({ comorbidities }) {
  const list = Array.isArray(comorbidities) ? comorbidities : (typeof comorbidities === 'string' ? JSON.parse(comorbidities || '[]') : []);
  return (
    <div style={{ background: list.length > 0 ? 'rgba(245,158,11,0.06)' : 'rgba(16,185,129,0.05)', border: `1px solid ${list.length > 0 ? 'rgba(245,158,11,0.3)' : 'rgba(16,185,129,0.25)'}`, borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
        <span style={{ fontSize: '1.1rem' }}>{list.length > 0 ? '🔗' : '✅'}</span>
        <span style={{ fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 1.2, color: list.length > 0 ? '#d97706' : '#059669' }}>Other Health Conditions</span>
      </div>
      {list.length > 0
        ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {list.map((c, i) => <span key={i} style={{ background: 'rgba(245,158,11,0.12)', color: '#d97706', padding: '0.3rem 0.8rem', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600 }}>{c}</span>)}
          </div>
        : <div style={{ fontSize: '0.875rem', color: '#059669', fontWeight: 500 }}>All secondary values are within normal range</div>}
    </div>
  );
}

// ── TREND CHART ───────────────────────────────────────────
function TrendChart({ vitalsHistory }) {
  const [metric, setMetric] = useState('sugar');
  if (!vitalsHistory || vitalsHistory.length < 2) return null;
  const metrics = {
    sugar:       { label: '🩸 Blood Sugar', unit: 'mg/dL', color: '#0077b6', normalMin: 70,  normalMax: 140 },
    bp_systolic: { label: '💓 BP (Systolic)', unit: 'mmHg', color: '#7c3aed', normalMin: 90,  normalMax: 120 },
    weight:      { label: '⚖️ Weight',       unit: 'kg',   color: '#059669', normalMin: null, normalMax: null },
  };
  const m    = metrics[metric];
  const data = vitalsHistory.map(v => ({ date: (v.recorded_at || '').slice(0, 10), value: parseFloat(v[metric]) || 0 })).filter(d => d.value > 0);
  if (data.length < 2) return null;
  const vals = data.map(d => d.value);
  const minVal = Math.min(...vals), maxVal = Math.max(...vals), range = maxVal - minVal || 1;
  const chartH = 100, chartW = 340, pad = 10;
  const toY = v => chartH - pad - ((v - minVal) / range) * (chartH - pad * 2);
  const toX = i => pad + (i / (data.length - 1)) * (chartW - pad * 2);
  const points = data.map((d, i) => `${toX(i)},${toY(d.value)}`).join(' ');
  const first = vals[0], last = vals[vals.length - 1];
  const trend = last < first ? '📉 Improving' : last > first ? '📈 Rising' : '➡️ Stable';
  const trendColor = last < first ? '#059669' : last > first ? '#dc2626' : '#6b7280';
  return (
    <div className="card" style={{ marginBottom: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--teal)' }}>📈 Health Trends — From Past Reports</div>
        <div style={{ display: 'flex', gap: '0.4rem' }}>
          {Object.entries(metrics).map(([key, val]) => (
            <button key={key} onClick={() => setMetric(key)}
              style={{ padding: '0.3rem 0.7rem', borderRadius: 20, border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, fontFamily: 'inherit', background: metric === key ? 'var(--teal)' : 'rgba(0,119,182,0.08)', color: metric === key ? 'white' : 'var(--muted)' }}>
              {val.label.split(' ').slice(0, 2).join(' ')}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: trendColor }}>{trend}</span>
        <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{first.toFixed(1)} → {last.toFixed(1)} {m.unit}</span>
        {m.normalMax && <span style={{ fontSize: '0.75rem', color: 'var(--muted)', marginLeft: 'auto' }}>Normal: {m.normalMin}–{m.normalMax} {m.unit}</span>}
      </div>
      <svg viewBox={`0 0 ${chartW} ${chartH + 25}`} style={{ width: '100%', height: chartH + 25, overflow: 'visible' }}>
        {m.normalMin && m.normalMax && <rect x={pad} y={toY(m.normalMax)} width={chartW - pad * 2} height={toY(m.normalMin) - toY(m.normalMax)} fill="rgba(16,185,129,0.07)" rx="3" />}
        {[0, 25, 50, 75, 100].map(p => <line key={p} x1={pad} y1={pad + (1 - p / 100) * (chartH - pad * 2)} x2={chartW - pad} y2={pad + (1 - p / 100) * (chartH - pad * 2)} stroke="rgba(0,119,182,0.07)" strokeWidth="1" />)}
        <polyline points={points} fill="none" stroke={m.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => {
          const x = toX(i), y = toY(d.value);
          const isHigh = m.normalMax && d.value > m.normalMax;
          return <g key={i}><circle cx={x} cy={y} r="5" fill={isHigh ? '#dc2626' : m.color} /><text x={x} y={y - 9} textAnchor="middle" fontSize="9" fill="var(--muted)">{d.value.toFixed(0)}</text>{(i === 0 || i === data.length - 1) && <text x={x} y={chartH + 20} textAnchor="middle" fontSize="8" fill="var(--muted)">{d.date.slice(5)}</text>}</g>;
        })}
      </svg>
    </div>
  );
}

// ── SAFEGUARD CHAT ────────────────────────────────────────
function SafeGuardChat({ approvedSummary, patientName }) {
  const [messages, setMessages] = useState([
    { role: 'bot', text: `Hi ${patientName}! 👋 I'm ClinervaAI SafeGuard. I can answer questions based on your doctor-approved summary. What would you like to know?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    const newMessages = [...messages, { role: 'user', text: userMsg }];
    setMessages(newMessages);
    setLoading(true);
    try {
      const res = await axios.post(`${API}/patient/chat`, { message: userMsg, approved_summary: approvedSummary, patient_name: patientName, history: newMessages.slice(-6) });
      setMessages(prev => [...prev, { role: 'bot', text: res.data.reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'bot', text: 'Sorry, I am unavailable right now. Please contact your doctor.' }]);
    }
    setLoading(false);
  }

  return (
    <div className="card" style={{ marginBottom: '1.25rem', borderColor: 'rgba(0,119,182,0.25)' }}>
      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--teal)', marginBottom: '1rem' }}>💬 Ask ClinervaAI — SafeGuard Assistant</div>
      <div style={{ background: 'rgba(0,119,182,0.03)', borderRadius: 8, padding: '0.75rem', marginBottom: '0.75rem', maxHeight: 220, overflowY: 'auto', border: '1px solid rgba(0,119,182,0.08)' }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: '0.6rem' }}>
            <div style={{ maxWidth: '80%', padding: '0.5rem 0.9rem', borderRadius: 12, fontSize: '0.85rem', lineHeight: 1.5, background: m.role === 'user' ? 'var(--teal)' : 'white', color: m.role === 'user' ? 'white' : 'var(--white)', border: m.role === 'bot' ? '1px solid rgba(0,119,182,0.12)' : 'none', borderBottomRightRadius: m.role === 'user' ? 2 : 12, borderBottomLeftRadius: m.role === 'bot' ? 2 : 12 }}>
              {m.text}
            </div>
          </div>
        ))}
        {loading && <div style={{ display: 'flex', justifyContent: 'flex-start' }}><div style={{ background: 'white', border: '1px solid rgba(0,119,182,0.12)', borderRadius: 12, borderBottomLeftRadius: 2, padding: '0.5rem 0.9rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Thinking...</div></div>}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input style={{ flex: 1, padding: '0.6rem 0.9rem', borderRadius: 8, border: '1px solid rgba(0,119,182,0.2)', fontFamily: 'inherit', fontSize: '0.875rem', outline: 'none', color: 'var(--white)', background: 'white' }}
          value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} placeholder="Ask about your health summary..." />
        <button onClick={sendMessage} disabled={loading || !input.trim()}
          style={{ padding: '0.6rem 1.2rem', background: 'var(--teal)', color: 'white', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem', opacity: (loading || !input.trim()) ? 0.6 : 1 }}>Send</button>
      </div>
      <div style={{ marginTop: '0.5rem', fontSize: '0.72rem', color: 'var(--muted)' }}>🔒 SafeGuard only answers based on your doctor-approved summary</div>
    </div>
  );
}

// ── MAIN PORTAL ───────────────────────────────────────────
export default function PatientPortal() {
  const [loginType, setLoginType] = useState('mobile');
  const [mobile, setMobile]       = useState('');
  const [ehrId, setEhrId]         = useState('');
  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [expanded, setExpanded]   = useState(0);
  const [showChat, setShowChat]   = useState(false);

  // Stop any speech when navigating away
  useEffect(() => () => { if (window.speechSynthesis) window.speechSynthesis.cancel(); }, []);

  async function login() {
    setLoading(true); setError('');
    try {
      const res = loginType === 'mobile'
        ? await axios.post(`${API}/patient-portal/login`, { mobile })
        : await axios.post(`${API}/patient-portal/login-ehr`, { ehr_id: ehrId });
      setData({ ...res.data, source: loginType });
    } catch {
      setError(loginType === 'mobile' ? 'No account found with this mobile number.' : 'No EHR record found. Check your EHR ID.');
    }
    setLoading(false);
  }

  // ── LOGIN SCREEN ──────────────────────────────────────────
  if (!data) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 64px)', padding: '2rem' }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🏥</div>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>Patient Portal</div>
          <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>View your medical summaries in simple language</div>
        </div>
        <div className="card">
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', background: 'rgba(0,119,182,0.05)', borderRadius: 10, padding: '0.25rem' }}>
            {['mobile', 'ehr'].map(type => (
              <button key={type} onClick={() => { setLoginType(type); setError(''); }}
                style={{ flex: 1, padding: '0.6rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s', background: loginType === type ? 'var(--teal)' : 'transparent', color: loginType === type ? 'white' : 'var(--muted)' }}>
                {type === 'mobile' ? '📱 Mobile Number' : '🏥 EHR ID'}
              </button>
            ))}
          </div>
          <div className="card-title">{loginType === 'mobile' ? 'Login with Mobile Number' : 'Login with EHR ID'}</div>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="field">
            <label>{loginType === 'mobile' ? 'Registered Mobile Number' : 'EHR Patient ID'}</label>
            <input className="input"
              value={loginType === 'mobile' ? mobile : ehrId}
              onChange={e => loginType === 'mobile' ? setMobile(e.target.value) : setEhrId(e.target.value)}
              placeholder={loginType === 'mobile' ? 'e.g. 9876543210' : 'e.g. EHR-101'}
              onKeyDown={e => e.key === 'Enter' && login()} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={login} disabled={loading}>
            {loading ? <><span className="spinner" style={{ width: 16, height: 16 }}></span>Loading...</> : '→ View My Summaries'}
          </button>
          <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(0,119,182,0.04)', borderRadius: 8, fontSize: '0.8rem', color: 'var(--muted)', lineHeight: 1.7 }}>
            💡 <b>Demo Mobile:</b> <b style={{ color: 'var(--teal)' }}>9876543210</b><br />
            💡 <b>Demo EHR:</b> <b style={{ color: 'var(--teal)' }}>EHR-101</b>, <b style={{ color: 'var(--teal)' }}>EHR-102</b>, <b style={{ color: 'var(--teal)' }}>EHR-103</b>
          </div>
        </div>
      </div>
    </div>
  );

  const { patient, summaries, vitals_history } = data;
  const latestSummary = summaries?.[0];
  const parseList = val => { if (Array.isArray(val)) return val; try { return JSON.parse(val || '[]'); } catch { return []; } };
  const latestAllergies     = parseList(latestSummary?.allergies);
  const latestComorbidities = parseList(latestSummary?.comorbidities);

  // ── DASHBOARD ─────────────────────────────────────────────
  return (
    <div className="page">
      {/* Header */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(0,119,182,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>
            {patient.gender === 'Female' ? '👩' : '👨'}
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.3rem', fontWeight: 700 }}>Welcome, {patient.name}</div>
            <div style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>
              {patient.age} yrs · {patient.gender}
              <span className={`badge ${data.source === 'ehr' ? 'badge-yellow' : 'badge-green'}`} style={{ marginLeft: '0.5rem' }}>
                {data.source === 'ehr' ? `🏥 EHR · ${patient.id}` : `Portal · ${patient.id}`}
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {latestSummary?.patient_summary && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowChat(!showChat)}>
              {showChat ? '✕ Close Chat' : '💬 Ask ClinervaAI'}
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => { window.speechSynthesis?.cancel(); setData(null); }}>Logout</button>
        </div>
      </div>

      <AllergyBox allergies={latestAllergies} />
      <ComorbiditiesBox comorbidities={latestComorbidities} />
      <TrendChart vitalsHistory={vitals_history} />

      {showChat && latestSummary?.patient_summary && (
        <SafeGuardChat approvedSummary={latestSummary.patient_summary} patientName={patient.name} />
      )}

      {/* Summaries */}
      <div style={{ fontFamily: 'var(--font-head)', fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
        Your Medical Summaries
        <span className="badge badge-green" style={{ marginLeft: '0.75rem' }}>{summaries.length} report{summaries.length !== 1 ? 's' : ''}</span>
      </div>

      {summaries.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted)' }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📭</div>
          <div>No summaries yet. Your doctor will send one after your next visit.</div>
        </div>
      )}

      {summaries.map((s, i) => {
        const sAllergies     = parseList(s.allergies);
        const sComorbidities = parseList(s.comorbidities);
        // Detect language from summary language field or fallback to English
        const summaryLang = s.language || 'English';

        return (
          <div key={s.id || i} className="card" style={i === expanded ? { borderColor: 'rgba(0,119,182,0.4)' } : {}}>
            {/* Summary header — click to expand */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => setExpanded(expanded === i ? -1 : i)}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Medical Summary #{summaries.length - i}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>🕐 {s.created_at || 'Recent'}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className="badge badge-green">✓ Doctor Approved</span>
                <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{expanded === i ? '▲' : '▼'}</span>
              </div>
            </div>

            {expanded === i && (
              <>
                <hr className="divider" />

                {/* Allergy & Comorbidity mini-cards */}
                <div className="two-col" style={{ marginBottom: '1rem' }}>
                  <div style={{ background: sAllergies.length > 0 ? 'rgba(220,38,38,0.05)' : 'rgba(16,185,129,0.05)', border: `1px solid ${sAllergies.length > 0 ? 'rgba(220,38,38,0.2)' : 'rgba(16,185,129,0.2)'}`, borderRadius: 10, padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: sAllergies.length > 0 ? '#dc2626' : '#059669', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '0.4rem' }}>
                      {sAllergies.length > 0 ? '⚠️ Allergies' : '✅ No Allergies'}
                    </div>
                    {sAllergies.length > 0 ? sAllergies.map((a, j) => <span key={j} style={{ background: 'rgba(220,38,38,0.1)', color: '#dc2626', padding: '0.2rem 0.5rem', borderRadius: 12, fontSize: '0.78rem', fontWeight: 600, marginRight: '0.3rem' }}>{a}</span>)
                      : <div style={{ fontSize: '0.82rem', color: '#059669' }}>None recorded</div>}
                  </div>
                  <div style={{ background: sComorbidities.length > 0 ? 'rgba(245,158,11,0.05)' : 'rgba(16,185,129,0.05)', border: `1px solid ${sComorbidities.length > 0 ? 'rgba(245,158,11,0.2)' : 'rgba(16,185,129,0.2)'}`, borderRadius: 10, padding: '0.75rem' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: sComorbidities.length > 0 ? '#d97706' : '#059669', textTransform: 'uppercase', letterSpacing: 1, marginBottom: '0.4rem' }}>
                      {sComorbidities.length > 0 ? '🔗 Comorbidities' : '✅ No Comorbidities'}
                    </div>
                    {sComorbidities.length > 0 ? sComorbidities.map((c, j) => <span key={j} style={{ background: 'rgba(245,158,11,0.1)', color: '#d97706', padding: '0.2rem 0.5rem', borderRadius: 12, fontSize: '0.78rem', fontWeight: 600, marginRight: '0.3rem' }}>{c}</span>)
                      : <div style={{ fontSize: '0.82rem', color: '#059669' }}>All values normal</div>}
                  </div>
                </div>

                {/* ── VOICE OVER + SUMMARY ─────────────────────── */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <div style={{ fontWeight: 600, color: 'var(--teal)', fontSize: '0.9rem' }}>
                    📋 Your health summary from your doctor:
                  </div>
                  {/* Voice button — big and prominent for patients who can't read */}
                  <VoiceOverButton text={s.patient_summary} language={summaryLang} />
                </div>

                {/* Voice instruction tip — shown once on first expand */}
                <div style={{ marginBottom: '0.6rem', padding: '0.5rem 0.75rem', background: 'rgba(0,119,182,0.05)', borderRadius: 8, fontSize: '0.78rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  🔊 <span>Tap <strong style={{ color: 'var(--teal)' }}>Listen</strong> above to have this summary read aloud to you</span>
                </div>

                <div className="summary-box" style={{ whiteSpace: 'pre-wrap' }}>{s.patient_summary}</div>

                {/* Medications list */}
                {s.medications?.length > 0 && (
                  <div style={{ marginTop: '1rem' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--teal)', marginBottom: '0.6rem' }}>💊 Your Medications</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {s.medications.map((med, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0.9rem', background: 'rgba(0,119,182,0.04)', borderRadius: 8, border: '1px solid rgba(0,119,182,0.1)', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--white)', minWidth: 120 }}>{med.name}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--teal)', fontWeight: 600 }}>{med.dosage}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>·</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{med.frequency}</span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--muted)', marginLeft: 'auto' }}>{med.duration}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(0,119,182,0.04)', borderRadius: 8, fontSize: '0.8rem', color: 'var(--muted)' }}>
                  ℹ️ Approved by your doctor. For questions, tap "Ask ClinervaAI" above or contact the hospital.
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
