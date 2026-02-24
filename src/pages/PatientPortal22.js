import React, { useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function PatientPortal() {
  const [loginType, setLoginType] = useState('mobile'); // 'mobile' or 'ehr'
  const [mobile, setMobile] = useState('');
  const [ehrId, setEhrId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(0);

  async function login() {
    setLoading(true); setError('');
    try {
      if (loginType === 'mobile') {
        if (!mobile.trim()) { setError('Please enter your mobile number.'); setLoading(false); return; }
        const res = await axios.post(`${API}/patient-portal/login`, { mobile });
        setData({ ...res.data, source: 'portal' });
      } else {
        if (!ehrId.trim()) { setError('Please enter your EHR ID.'); setLoading(false); return; }
        const res = await axios.post(`${API}/patient-portal/login-ehr`, { ehr_id: ehrId });
        setData({ ...res.data, source: 'ehr' });
      }
    } catch (e) {
      setError(loginType === 'mobile'
        ? 'No account found with this mobile number. Please check with hospital reception.'
        : 'No EHR record found. Please check your EHR ID with the hospital.'
      );
    }
    setLoading(false);
  }

  if (!data) return (
    <div className="patient-bg" style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'calc(100vh - 64px)',padding:'2rem'}}>
      <div style={{width:'100%',maxWidth:440}}>
        <div style={{textAlign:'center',marginBottom:'2rem'}}>
          <div style={{fontSize:'3rem',marginBottom:'1rem'}}>🏥</div>
          <div style={{fontFamily:'var(--font-head)',fontSize:'1.75rem',fontWeight:800,marginBottom:'0.5rem'}}>Patient Portal</div>
          <div style={{color:'var(--muted)',fontSize:'0.9rem'}}>View your medical summaries in simple, easy-to-understand language</div>
        </div>

        <div className="card">
          {/* Toggle */}
          <div style={{display:'flex',gap:'0.5rem',marginBottom:'1.5rem',background:'rgba(0,0,0,0.2)',borderRadius:10,padding:'0.25rem'}}>
            <button
              onClick={() => { setLoginType('mobile'); setError(''); }}
              style={{flex:1,padding:'0.6rem',borderRadius:8,border:'none',cursor:'pointer',fontFamily:'var(--font-body)',fontWeight:600,fontSize:'0.85rem',transition:'all 0.2s',
                background: loginType==='mobile' ? 'var(--teal)' : 'transparent',
                color: loginType==='mobile' ? 'var(--navy)' : 'var(--muted)'
              }}>
              📱 Mobile Number
            </button>
            <button
              onClick={() => { setLoginType('ehr'); setError(''); }}
              style={{flex:1,padding:'0.6rem',borderRadius:8,border:'none',cursor:'pointer',fontFamily:'var(--font-body)',fontWeight:600,fontSize:'0.85rem',transition:'all 0.2s',
                background: loginType==='ehr' ? 'var(--gold)' : 'transparent',
                color: loginType==='ehr' ? 'var(--navy)' : 'var(--muted)'
              }}>
              🏥 EHR ID
            </button>
          </div>

          <div className="card-title">
            {loginType === 'mobile' ? 'Login with Mobile Number' : 'Login with EHR Patient ID'}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loginType === 'mobile' ? (
            <div className="field">
              <label>Your Registered Mobile Number</label>
              <input className="input" type="tel" value={mobile} onChange={e=>setMobile(e.target.value)}
                placeholder="e.g. 9876543210" onKeyDown={e=>e.key==='Enter'&&login()} />
            </div>
          ) : (
            <div className="field">
              <label>Your EHR Patient ID</label>
              <input className="input" value={ehrId} onChange={e=>setEhrId(e.target.value)}
                placeholder="e.g. EHR-101" onKeyDown={e=>e.key==='Enter'&&login()} />
            </div>
          )}

          <button className="btn btn-primary" style={{width:'100%',justifyContent:'center',background: loginType==='ehr' ? 'var(--gold)' : 'var(--teal)',color:'var(--navy)'}}
            onClick={login} disabled={loading}>
            {loading ? <><span className="spinner" style={{width:16,height:16}}></span>Loading...</> : '→ View My Summaries'}
          </button>

          <div style={{marginTop:'1rem',padding:'0.75rem',background:'rgba(0,0,0,0.2)',borderRadius:8,fontSize:'0.8rem',color:'var(--muted)',lineHeight:1.7}}>
            💡 <b style={{color:'var(--white)'}}>Demo — Mobile:</b> Try <b style={{color:'var(--teal)'}}>9876543210</b><br/>
            💡 <b style={{color:'var(--white)'}}>Demo — EHR ID:</b> Try <b style={{color:'var(--gold)'}}>EHR-101</b>, <b style={{color:'var(--gold)'}}>EHR-102</b>, or <b style={{color:'var(--gold)'}}>EHR-103</b>
          </div>
        </div>
      </div>
    </div>
  );

  const { patient, summaries, source } = data;

  return (
    <div className="page">
      <div className="card" style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'1rem',marginBottom:'2rem',
        background: source==='ehr' ? 'rgba(255,211,42,0.06)' : 'rgba(0,212,170,0.06)',
        borderColor: source==='ehr' ? 'rgba(255,211,42,0.25)' : 'rgba(0,212,170,0.25)'}}>
        <div style={{display:'flex',alignItems:'center',gap:'1rem'}}>
          <div style={{width:52,height:52,borderRadius:'50%',background:'rgba(0,212,170,0.15)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.4rem'}}>
            {patient.gender === 'Female' ? '👩' : '👨'}
          </div>
          <div>
            <div style={{fontFamily:'var(--font-head)',fontSize:'1.3rem',fontWeight:700}}>Welcome, {patient.name}</div>
            <div style={{color:'var(--muted)',fontSize:'0.85rem'}}>
              {patient.age} yrs · {patient.gender}
              {source === 'ehr'
                ? <span className="badge badge-yellow" style={{marginLeft:'0.5rem'}}>🏥 EHR Patient · {patient.id}</span>
                : <span className="badge badge-green" style={{marginLeft:'0.5rem'}}>Portal Patient · {patient.id}</span>
              }
            </div>
          </div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setData(null)}>Logout</button>
      </div>

      <div style={{fontFamily:'var(--font-head)',fontSize:'1.1rem',fontWeight:700,marginBottom:'1rem'}}>
        Your Medical Summaries
        <span className="badge badge-green" style={{marginLeft:'0.75rem'}}>{summaries.length} report{summaries.length!==1?'s':''}</span>
      </div>

      {summaries.length === 0 && (
        <div className="card" style={{textAlign:'center',padding:'3rem',color:'var(--muted)'}}>
          <div style={{fontSize:'2rem',marginBottom:'1rem'}}>📭</div>
          <div>No summaries yet. Your doctor will send one after your next visit.</div>
        </div>
      )}

      {summaries.map((s, i) => (
        <div key={s.id || i} className="card" style={i===expanded ? {borderColor:'rgba(0,212,170,0.35)'} : {}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',cursor:'pointer'}} onClick={() => setExpanded(expanded===i?-1:i)}>
            <div>
              <div style={{fontWeight:600,marginBottom:'0.25rem'}}>Medical Summary #{summaries.length - i}</div>
              <div className="summary-date">🕐 {s.created_at || s.date || 'Recent'}</div>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:'0.75rem'}}>
              <span className="badge badge-green">✓ Approved by Doctor</span>
              <span style={{color:'var(--muted)',fontSize:'0.9rem'}}>{expanded===i?'▲':'▼'}</span>
            </div>
          </div>
          {expanded===i && (
            <>
              <hr className="divider" />
              <div style={{fontWeight:600,marginBottom:'0.5rem',color:'var(--teal)',fontSize:'0.9rem'}}>📋 What your doctor found:</div>
              <div className="summary-box">{s.patient_summary}</div>
              <div style={{marginTop:'1rem',padding:'0.75rem',background:'rgba(0,0,0,0.2)',borderRadius:8,fontSize:'0.8rem',color:'var(--muted)'}}>
                ℹ️ This summary was approved by your doctor. If you have questions, contact the hospital.
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
