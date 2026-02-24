import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const LANGUAGES = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam'];

// ── SHARED COMPONENTS ─────────────────────────────────────

function VitalsChart({ series }) {
  const [range, setRange] = useState(7);
  const [metric, setMetric] = useState('sugar');

  const data = range === 7 ? series.slice(-7) : series;
  if (!data || data.length < 2) return null;

  const metrics = {
    sugar:       { label: 'Blood Sugar (mg/dL)', color: '#e63946', key: 'sugar' },
    bp_systolic: { label: 'Systolic BP (mmHg)',  color: '#0077b6', key: 'bp_systolic' },
    weight:      { label: 'Weight (kg)',          color: '#f4a261', key: 'weight' },
  };
  const m = metrics[metric];
  const values = data.map(d => Number(d[m.key]) || 0);
  const minV = Math.min(...values) * 0.95;
  const maxV = Math.max(...values) * 1.05;
  const W = 400, H = 100;

  const pts = data.map((d, i) => ({
    x: (i / (data.length - 1)) * W,
    y: H - ((Number(d[m.key]) - minV) / (maxV - minV || 1)) * H,
    val: d[m.key],
    date: (d.date || d.recorded_at || '').slice(5),
  }));
  const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
  const area = `${pts[0].x},${H} ` + pts.map(p => `${p.x},${p.y}`).join(' ') + ` ${pts[pts.length-1].x},${H}`;
  const last = data[data.length - 1];

  return (
    <div className="card" style={{ marginBottom: '1.25rem' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'0.75rem', marginBottom:'1rem' }}>
        <div style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--teal)' }}>📊 Vitals Trend</div>
        <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap', alignItems:'center' }}>
          {Object.entries(metrics).map(([k, v]) => (
            <button key={k} onClick={() => setMetric(k)}
              style={{ padding:'0.3rem 0.7rem', borderRadius:6, border:'none', cursor:'pointer', fontSize:'0.75rem', fontWeight:600, transition:'all 0.15s',
                background: metric===k ? v.color : 'rgba(0,119,182,0.07)',
                color: metric===k ? 'white' : 'var(--muted)' }}>
              {k==='sugar' ? '🩸 Sugar' : k==='bp_systolic' ? '💓 BP' : '⚖️ Weight'}
            </button>
          ))}
          <div style={{ width:1, height:20, background:'rgba(0,119,182,0.15)', margin:'0 0.25rem' }} />
          {[7, 30].map(d => (
            <button key={d} onClick={() => setRange(d)}
              style={{ padding:'0.3rem 0.7rem', borderRadius:6, border:'none', cursor:'pointer', fontSize:'0.75rem', fontWeight:600, transition:'all 0.15s',
                background: range===d ? 'var(--teal)' : 'rgba(0,119,182,0.07)',
                color: range===d ? 'white' : 'var(--muted)' }}>
              {d===7 ? '7 Days' : '1 Month'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ fontSize:'0.78rem', color:'var(--muted)', marginBottom:'0.6rem' }}>{m.label}</div>

      <svg viewBox={`-5 -15 ${W+20} ${H+35}`} style={{ width:'100%', height:H+35, overflow:'visible' }}>
        <defs>
          <linearGradient id={`g-${metric}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={m.color} stopOpacity="0.15" />
            <stop offset="100%" stopColor={m.color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 25, 50, 75, 100].map(p => (
          <line key={p} x1="0" y1={H*(1-p/100)} x2={W} y2={H*(1-p/100)} stroke="rgba(0,119,182,0.07)" strokeWidth="1" />
        ))}
        <polygon points={area} fill={`url(#g-${metric})`} />
        <polyline points={polyline} fill="none" stroke={m.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4" fill={m.color} stroke="white" strokeWidth="1.5" />
            <text x={p.x} y={p.y-9} textAnchor="middle" fontSize="8.5" fill="var(--muted)" fontWeight="600">{p.val}</text>
            {(i===0 || i===pts.length-1 || data.length<=10) &&
              <text x={p.x} y={H+22} textAnchor="middle" fontSize="7.5" fill="var(--muted)">{p.date}</text>}
          </g>
        ))}
      </svg>

      <div style={{ display:'flex', gap:'0.75rem', flexWrap:'wrap', marginTop:'0.75rem' }}>
        {[['🩸', 'Sugar', last?.sugar + ' mg/dL', '#e63946'],
          ['💓', 'BP', `${last?.bp_systolic}/${last?.bp_diastolic} mmHg`, '#0077b6'],
          ['⚖️', 'Weight', last?.weight + ' kg', '#f4a261']
        ].map(([icon, label, val, color]) => (
          <div key={label} style={{ background:'rgba(0,119,182,0.04)', borderRadius:8, padding:'0.5rem 0.75rem', border:'1px solid rgba(0,119,182,0.1)', fontSize:'0.8rem', flex:1, minWidth:80 }}>
            <div style={{ color:'var(--muted)', marginBottom:2 }}>{icon} {label}</div>
            <div style={{ fontWeight:700, color }}>{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AllergiesCard({ allergies }) {
  const list = typeof allergies === 'string' ? (JSON.parse(allergies||'[]')) : (allergies||[]);
  if (!list.length) return null;
  return (
    <div style={{ background:'rgba(230,57,70,0.05)', border:'1px solid rgba(230,57,70,0.2)', borderRadius:12, padding:'1rem 1.25rem', marginBottom:'1rem' }}>
      <div style={{ fontSize:'0.72rem', color:'#e63946', fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:'0.6rem' }}>⚠️ Detected Allergies / Sensitivities</div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:'0.4rem' }}>
        {list.map((a, i) => (
          <span key={i} style={{ background:'rgba(230,57,70,0.1)', color:'#e63946', border:'1px solid rgba(230,57,70,0.25)', borderRadius:20, padding:'0.25rem 0.75rem', fontSize:'0.82rem', fontWeight:600 }}>⚠ {a}</span>
        ))}
      </div>
    </div>
  );
}

function ComorbiditiesCard({ comorbidities }) {
  const list = typeof comorbidities === 'string' ? (JSON.parse(comorbidities||'[]')) : (comorbidities||[]);
  if (!list.length) return null;
  return (
    <div style={{ background:'rgba(244,162,97,0.05)', border:'1px solid rgba(244,162,97,0.2)', borderRadius:12, padding:'1rem 1.25rem', marginBottom:'1rem' }}>
      <div style={{ fontSize:'0.72rem', color:'#f4a261', fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:'0.6rem' }}>🔍 Comorbidities Detected</div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:'0.4rem' }}>
        {list.map((c, i) => (
          <span key={i} style={{ background:'rgba(244,162,97,0.1)', color:'#c17a3a', border:'1px solid rgba(244,162,97,0.3)', borderRadius:20, padding:'0.25rem 0.75rem', fontSize:'0.82rem', fontWeight:600 }}>• {c}</span>
        ))}
      </div>
    </div>
  );
}

function RiskScoreCard({ riskScore }) {
  if (!riskScore) return null;
  const level = riskScore.toLowerCase().includes('high') ? 'high' : riskScore.toLowerCase().includes('moderate') ? 'moderate' : 'low';
  const cfg = { high:['#e63946','rgba(230,57,70,0.07)'], moderate:['#f4a261','rgba(244,162,97,0.07)'], low:['#2ecc71','rgba(46,204,113,0.07)'] };
  const [color, bg] = cfg[level];
  return (
    <div style={{ background:bg, border:`1px solid ${color}40`, borderRadius:12, padding:'1rem 1.25rem', marginBottom:'1rem' }}>
      <div style={{ fontSize:'0.72rem', color, fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:'0.4rem' }}>🎯 Risk Score — Doctor Only</div>
      <div style={{ fontSize:'0.88rem', lineHeight:1.7 }}>{riskScore}</div>
    </div>
  );
}

// ── EHR PORTAL ────────────────────────────────────────────
export default function EHRPortal() {
  const [allPatients, setAllPatients] = useState([]);
  const [patients, setPatients]       = useState([]);
  const [search, setSearch]           = useState('');
  const [selected, setSelected]       = useState(null);
  const [ehrData, setEhrData]         = useState(null);
  const [result, setResult]           = useState(null);
  const [loading, setLoading]         = useState(false);
  const [analyzing, setAnalyzing]     = useState(false);
  const [alert, setAlert]             = useState(null);
  const [sent, setSent]               = useState(false);
  const [isEditing, setIsEditing]     = useState(false);
  const [editedSummary, setEditedSummary] = useState('');
  const [language, setLanguage]       = useState('English');

  useEffect(() => {
    axios.get(`${API}/ehr/patients`).then(r => { setAllPatients(r.data); setPatients(r.data); });
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setPatients(q ? allPatients.filter(p =>
      p.id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || p.diagnosis.toLowerCase().includes(q)
    ) : allPatients);
  }, [search, allPatients]);

  async function selectPatient(id) {
    setLoading(true); setResult(null); setAlert(null); setSent(false); setIsEditing(false); setEditedSummary('');
    const res = await axios.get(`${API}/ehr/patient/${id}`);
    setEhrData(res.data); setSelected(id); setLoading(false);
  }

  async function analyze() {
    setAnalyzing(true); setAlert(null); setResult(null); setSent(false); setIsEditing(false);
    try {
      const res = await axios.post(`${API}/ehr/analyze/${selected}`, { language });
      setResult(res.data); setEditedSummary(res.data.patient_summary);
    } catch { setAlert({ type:'error', msg:'Analysis failed. Check API key.' }); }
    setAnalyzing(false);
  }

  async function approveAndSend() {
    try {
      await axios.post(`${API}/ehr/approve/${selected}`, {
        edited_summary: editedSummary,
        clinical_findings: result.clinical_findings,
        allergies: result.allergies || [],
        comorbidities: result.comorbidities || [],
        risk_score: result.risk_score || '',
      });
      setSent(true);
      setAlert({ type:'success', msg:`✓ Approved and pushed to EHR + Patient Portal for ${ehrData.name}` });
    } catch { setAlert({ type:'error', msg:'Failed to send.' }); }
  }

  const vitals = ehrData?.vitals_series || [];

  return (
    <div className="page">
      {/* Header */}
      <div style={{ marginBottom:'1.5rem' }}>
        <div style={{ display:'inline-block', padding:'0.25rem 0.75rem', background:'rgba(244,162,97,0.1)', border:'1px solid rgba(244,162,97,0.3)', borderRadius:20, color:'#f4a261', fontSize:'0.75rem', fontWeight:700, letterSpacing:1, marginBottom:'0.5rem' }}>EHR SIMULATION</div>
        <div className="page-title">EHR Integration Demo</div>
        <div className="page-sub">Pull patient data → AI Analysis → Push results back to EHR</div>
      </div>

    

      <div className="two-col" style={{ alignItems:'start', gap:'1.5rem' }}>
        {/* LEFT: Patient list */}
        <div>
          <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:'0.75rem' }}>EHR Records</div>
          <div className="search-wrap" style={{ marginBottom:'0.75rem' }}>
            <span className="search-icon">🔍</span>
            <input className="input" placeholder="Search ID, Name or Diagnosis..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          {patients.length === 0 && <div style={{ padding:'1rem', color:'var(--muted)', fontSize:'0.85rem', textAlign:'center' }}>No records found</div>}
          {patients.map(p => (
            <div key={p.id} className="patient-row" onClick={() => selectPatient(p.id)}
              style={selected===p.id ? { borderColor:'var(--teal)', background:'rgba(0,119,182,0.04)' } : {}}>
              <div>
                <div className="patient-id">{p.id}</div>
                <div className="patient-name">{p.name}</div>
                <div className="patient-meta">{p.age} yrs · {p.diagnosis?.slice(0,32)}{p.diagnosis?.length>32?'...':''}</div>
              </div>
              {selected===p.id && <span className="badge badge-green">Selected</span>}
            </div>
          ))}
        </div>

        {/* RIGHT: EHR Data */}
        <div>
          {loading && <div className="loading"><div className="spinner"></div>Fetching EHR record...</div>}
          {ehrData && !loading && (
            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem', flexWrap:'wrap', gap:'0.5rem' }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:'1rem' }}>{ehrData.name}</div>
                  <div style={{ fontSize:'0.78rem', color:'var(--muted)' }}>{ehrData.age} yrs · {ehrData.gender} · {ehrData.id}</div>
                </div>
                <span className="badge badge-yellow">LIVE EHR</span>
              </div>

              {/* Diagnosis */}
              <div style={{ background:'rgba(0,119,182,0.04)', borderRadius:8, padding:'0.6rem 0.9rem', marginBottom:'0.75rem', fontSize:'0.85rem' }}>
                <span style={{ color:'var(--muted)', fontSize:'0.72rem' }}>DIAGNOSIS &nbsp;</span>
                <span style={{ fontWeight:600 }}>{ehrData.diagnosis}</span>
              </div>

              {/* Medications */}
              <div style={{ marginBottom:'0.75rem' }}>
                <div style={{ fontSize:'0.72rem', color:'var(--muted)', textTransform:'uppercase', letterSpacing:1, marginBottom:'0.4rem' }}>Medications</div>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'0.35rem' }}>
                  {ehrData.medications?.map(m => <span key={m} className="badge badge-green">{m}</span>)}
                </div>
              </div>

              {/* Vitals + Labs grid */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.4rem', marginBottom:'1rem' }}>
                {Object.entries({ ...ehrData.vitals, ...ehrData.lab_results }).map(([k,v]) => (
                  <div key={k} style={{ background:'rgba(0,0,0,0.05)', borderRadius:7, padding:'0.5rem 0.7rem', fontSize:'0.8rem' }}>
                    <div style={{ color:'var(--muted)', fontSize:'0.7rem', marginBottom:1 }}>{k}</div>
                    <div style={{ fontWeight:600 }}>{v}</div>
                  </div>
                ))}
              </div>

              {/* Language + Analyze */}
              <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginBottom:'0.75rem' }}>
                <span style={{ fontSize:'0.8rem', color:'var(--muted)' }}>🌐 Language:</span>
                <select className="input" style={{ width:'auto', padding:'0.4rem 0.8rem', fontSize:'0.82rem' }}
                  value={language} onChange={e => setLanguage(e.target.value)}>
                  {LANGUAGES.map(l => <option key={l}>{l}</option>)}
                </select>
              </div>
              <button className="btn btn-primary" onClick={analyze} disabled={analyzing} style={{ width:'100%', justifyContent:'center' }}>
                {analyzing ? <><span className="spinner" style={{width:16,height:16}}></span>Analyzing...</> : '⚡ Analyze with AI'}
              </button>
            </div>
          )}
        </div>
      </div>

      {analyzing && <div className="loading" style={{ justifyContent:'center', padding:'2rem' }}><div className="spinner"></div>Running multi-agent AI analysis...</div>}
      {alert && <div className={`alert alert-${alert.type}`} style={{ marginTop:'1rem' }}>{alert.msg}</div>}

      {result && (
        <div style={{ marginTop:'1.5rem' }}>
          {/* Vitals Chart */}
          {vitals.length >= 2 && <VitalsChart series={vitals} />}

          {/* Risk Score - Doctor Only */}
          <RiskScoreCard riskScore={result.risk_score} />

          {/* Allergies + Comorbidities */}
          <div className="two-col" style={{ gap:'1rem', marginBottom:'0' }}>
            <AllergiesCard allergies={result.allergies} />
            <ComorbiditiesCard comorbidities={result.comorbidities} />
          </div>

          {/* Findings + Summary */}
          <div className="two-col" style={{ marginTop: '0.5rem' }}>
            <div className="card">
              <div className="card-title">🔬 Clinical Findings <span className="badge badge-yellow">Doctor</span></div>
              <div style={{ background:'rgba(255,211,42,0.06)', border:'1px solid rgba(255,211,42,0.18)', borderRadius:8, padding:'0.75rem', marginBottom:'0.75rem' }}>
                <div style={{ fontSize:'0.72rem', color:'var(--gold)', fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:'0.4rem' }}>⚡ Snapshot</div>
                <div style={{ fontSize:'0.85rem', lineHeight:1.8, whiteSpace:'pre-wrap' }}>
                  {result.clinical_findings?.split('\n').filter(l=>l.trim()).slice(0,5).join('\n')}
                </div>
              </div>
              <details>
                <summary style={{ cursor:'pointer', fontSize:'0.82rem', color:'var(--muted)' }}>▼ Full Report</summary>
                <div className="findings-box" style={{ marginTop:'0.5rem', whiteSpace:'pre-wrap' }}>{result.clinical_findings}</div>
              </details>
            </div>

            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'0.75rem' }}>
                <div className="card-title" style={{ margin:0 }}>
                  💬 Patient Summary <span className="badge badge-green">Patient</span>
                  {language!=='English' && <span className="badge badge-yellow" style={{marginLeft:'0.4rem'}}>🌐 {language}</span>}
                </div>
                {!sent && (
                  <button className="btn btn-secondary btn-sm" onClick={() => setIsEditing(!isEditing)} style={{ fontSize:'0.78rem' }}>
                    {isEditing ? '👁 Preview' : '✏️ Edit / Flag'}
                  </button>
                )}
              </div>
              {isEditing ? (
                <textarea className="input" value={editedSummary} onChange={e => setEditedSummary(e.target.value)} style={{ minHeight:180, fontSize:'0.875rem' }} />
              ) : (
                <div className="summary-box" style={{ whiteSpace:'pre-wrap' }}>{editedSummary}</div>
              )}
              {editedSummary !== result.patient_summary && !sent && (
                <div style={{ marginTop:'0.5rem', fontSize:'0.78rem', color:'var(--gold)' }}>⚠️ Modified by doctor</div>
              )}
            </div>
          </div>

          {!sent && (
            <button className="btn btn-success" style={{ marginTop:'1rem' }} onClick={approveAndSend}>
              ✓ Approve & Send to EHR + Patient Portal
            </button>
          )}

          {sent && (
            <div className="card" style={{ marginTop:'1rem', borderColor:'rgba(0,212,170,0.3)' }}>
              <div style={{ color:'var(--teal)', fontWeight:700, marginBottom:'0.5rem' }}>✓ EHR API Response</div>
              <div className="findings-box" style={{ fontSize:'0.8rem' }}>
{`HTTP 200 OK
{
  "status": "success",
  "record_updated": true,
  "notification_sent": true,
  "patient_id": "${selected}",
  "timestamp": "${new Date().toISOString()}"
}`}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
