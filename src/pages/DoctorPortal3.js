import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const LANGUAGES = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam'];

// ── DOCTOR CREDENTIALS (change these as needed) ───────────
const DOCTOR_ACCOUNTS = [
  { username: 'dr.smith',   password: 'clinic@123', name: 'Dr. Emily Smith',   role: 'General Physician' },
  { username: 'dr.kumar',   password: 'doctor@456', name: 'Dr. Rajan Kumar',   role: 'Cardiologist' },
  { username: 'dr.priya',   password: 'medic@789',  name: 'Dr. Priya Nair',    role: 'Endocrinologist' },
  { username: 'admin',      password: 'admin@123',  name: 'Admin User',        role: 'Hospital Admin' },
];

// ── DOCTOR LOGIN SCREEN ───────────────────────────────────
function DoctorLogin({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleLogin() {
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password.');
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const match = DOCTOR_ACCOUNTS.find(
        a => a.username === username.trim().toLowerCase() && a.password === password
      );
      if (match) {
        onLogin(match);
      } else {
        setError('Invalid username or password. Please try again.');
        setLoading(false);
      }
    }, 600);
  }

  return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'calc(100vh - 64px)',padding:'2rem'}}>
      <div style={{width:'100%',maxWidth:420}}>

        {/* Header */}
        <div style={{textAlign:'center',marginBottom:'2rem'}}>
          <div style={{fontSize:'3rem',marginBottom:'0.75rem'}}>🩺</div>
          <div style={{fontFamily:'var(--font-head)',fontSize:'1.75rem',fontWeight:800,marginBottom:'0.4rem'}}>Doctor Portal</div>
          <div style={{color:'var(--muted)',fontSize:'0.875rem'}}>Restricted access — authorized medical staff only</div>
        </div>

        <div className="card">
          <div className="card-title" style={{marginBottom:'0.25rem'}}>Staff Login</div>
          <div style={{fontSize:'0.8rem',color:'var(--muted)',marginBottom:'1.25rem'}}>
            Contact hospital admin if you don't have credentials
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="field">
            <label>Username</label>
            <input className="input" value={username}
              onChange={e => { setUsername(e.target.value); setError(''); }}
              placeholder="e.g. dr.smith"
              onKeyDown={e => e.key === 'Enter' && handleLogin()} />
          </div>

          <div className="field">
            <label>Password</label>
            <div style={{position:'relative'}}>
              <input className="input"
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                placeholder="Enter your password"
                style={{paddingRight:'3rem'}}
                onKeyDown={e => e.key === 'Enter' && handleLogin()} />
              <button
                onClick={() => setShowPwd(!showPwd)}
                style={{position:'absolute',right:'0.75rem',top:'50%',transform:'translateY(-50%)',
                  background:'none',border:'none',cursor:'pointer',fontSize:'1rem',color:'var(--muted)'}}>
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <button className="btn btn-primary" style={{width:'100%',justifyContent:'center',marginTop:'0.5rem'}}
            onClick={handleLogin} disabled={loading}>
            {loading
              ? <><span className="spinner" style={{width:16,height:16}}></span>Signing in...</>
              : '→ Sign In to Doctor Portal'}
          </button>

          {/* Demo credentials hint */}
          <div style={{marginTop:'1rem',padding:'0.75rem',background:'rgba(0,119,182,0.04)',borderRadius:8,fontSize:'0.78rem',color:'var(--muted)',lineHeight:1.8}}>
            <b style={{color:'var(--white)'}}>Demo Credentials:</b><br/>
            👨‍⚕️ Username: <b style={{color:'var(--teal)'}}>dr.smith</b> &nbsp;|&nbsp; Password: <b style={{color:'var(--teal)'}}>clinic@123</b><br/>
            👩‍⚕️ Username: <b style={{color:'var(--teal)'}}>dr.kumar</b> &nbsp;|&nbsp; Password: <b style={{color:'var(--teal)'}}>doctor@456</b>
          </div>
        </div>

        <div style={{textAlign:'center',marginTop:'1rem',fontSize:'0.78rem',color:'var(--muted)'}}>
          🔒 This portal is for authorized medical staff only.<br/>
          Patients should use the <b>Patient Portal</b> tab.
        </div>
      </div>
    </div>
  );
}

// ── MAIN DOCTOR PORTAL ────────────────────────────────────
export default function DoctorPortal() {
  const [doctor, setDoctor] = useState(null);
  const [view, setView] = useState('list');
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [alert, setAlert] = useState(null);
  const [reportText, setReportText] = useState('');
  const [fileName, setFileName] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [imageBase64, setImageBase64] = useState('');
  const [imageMime, setImageMime] = useState('image/jpeg');
  const [isHandwriting, setIsHandwriting] = useState(false);
  const [editedSummary, setEditedSummary] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [language, setLanguage] = useState('English');
  const [form, setForm] = useState({ name: '', age: '', gender: 'Male', mobile: '' });

  // Show login screen if not authenticated
  if (!doctor) return <DoctorLogin onLogin={setDoctor} />;

  useEffect(() => { fetchPatients(); }, [search]);

  async function fetchPatients() {
    const res = await axios.get(`${API}/patients?search=${search}`);
    setPatients(res.data);
  }

  async function selectPatient(id) {
    setLoading(true);
    const res = await axios.get(`${API}/patients/${id}`);
    setSelected(res.data);
    setResult(null); setReportText(''); setFileName('');
    setPdfBase64(''); setImageBase64(''); setAlert(null); setIsHandwriting(false);
    setView('patient');
    setLoading(false);
  }

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setPdfBase64(''); setImageBase64(''); setReportText(''); setIsHandwriting(false);
    const name = file.name.toLowerCase();
    if (name.endsWith('.pdf')) {
      const reader = new FileReader();
      reader.onload = ev => { setPdfBase64(ev.target.result.split(',')[1]); setReportText('PDF ready to analyze'); };
      reader.readAsDataURL(file);
    } else if (name.match(/\.(jpg|jpeg|png|webp)$/)) {
      const reader = new FileReader();
      reader.onload = ev => {
        setImageMime(file.type || 'image/jpeg');
        setImageBase64(ev.target.result.split(',')[1]);
        setIsHandwriting(true);
        setReportText('Image ready — handwriting will be analyzed');
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = ev => setReportText(ev.target.result);
      reader.readAsText(file);
    }
  }

  async function analyze() {
    if (!reportText.trim() && !pdfBase64 && !imageBase64) {
      setAlert({ type: 'error', msg: 'Please upload a file or enter report text.' }); return;
    }
    setAnalyzing(true); setAlert(null); setResult(null); setIsEditing(false);
    try {
      const res = await axios.post(`${API}/analyze`, {
        patient_id: selected.patient.id,
        report_text: reportText, filename: fileName, language,
        pdf_base64: pdfBase64, image_base64: imageBase64,
        image_mime: imageMime, use_handwriting: isHandwriting
      });
      setResult(res.data);
      setEditedSummary(res.data.patient_summary);
    } catch (e) {
      setAlert({ type: 'error', msg: 'Analysis failed. Check your API key or quota.' });
    }
    setAnalyzing(false);
  }

  async function approve() {
    try {
      await axios.post(`${API}/approve/${result.summary_id}`, { edited_summary: editedSummary });
      setAlert({ type: 'success', msg: `✓ Summary approved and sent to ${selected.patient.name}'s portal!` });
      const res = await axios.get(`${API}/patients/${selected.patient.id}`);
      setSelected(res.data); setResult(null);
    } catch (e) {
      setAlert({ type: 'error', msg: 'Approval failed.' });
    }
  }

  async function register() {
    if (!form.name || !form.age || !form.mobile) { setAlert({ type: 'error', msg: 'Fill all fields.' }); return; }
    const res = await axios.post(`${API}/patients`, form);
    setAlert({ type: 'success', msg: `Patient registered! ID: ${res.data.patient_id}` });
    setForm({ name: '', age: '', gender: 'Male', mobile: '' });
    fetchPatients();
  }

  function getQuickSummary(findings) {
    if (!findings) return '';
    return findings.split('\n').filter(l => l.trim()).slice(0, 5).join('\n');
  }

  // ── REGISTER VIEW ─────────────────────────────────────
  if (view === 'register') return (
    <div className="page">
      <button className="btn btn-secondary btn-sm" style={{marginBottom:'1.5rem'}}
        onClick={() => { setView('list'); setAlert(null); }}>← Back</button>
      <div className="page-title">Register New Patient</div>
      <div className="page-sub">Receptionist creates patient account</div>
      <div className="card" style={{maxWidth:500}}>
        <div className="card-title">Patient Details</div>
        {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}
        <div className="field"><label>Full Name</label>
          <input className="input" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Priya Menon" />
        </div>
        <div className="two-col">
          <div className="field"><label>Age</label>
            <input className="input" type="number" value={form.age} onChange={e=>setForm({...form,age:e.target.value})} placeholder="35" />
          </div>
          <div className="field"><label>Gender</label>
            <select className="input" value={form.gender} onChange={e=>setForm({...form,gender:e.target.value})}>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
        </div>
        <div className="field"><label>Mobile Number</label>
          <input className="input" value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})} placeholder="9876543210" />
        </div>
        <button className="btn btn-primary" onClick={register}>Register Patient</button>
      </div>
    </div>
  );

  // ── PATIENT DETAIL VIEW ───────────────────────────────
  if (view === 'patient' && selected) return (
    <div className="page">
      <button className="btn btn-secondary btn-sm" style={{marginBottom:'1.5rem'}}
        onClick={() => { setView('list'); setResult(null); setAlert(null); }}>← Back to Patients</button>

      {/* Patient card */}
      <div className="card" style={{display:'flex',alignItems:'center',gap:'1.5rem',flexWrap:'wrap'}}>
        <div style={{width:56,height:56,borderRadius:'50%',background:'rgba(0,119,182,0.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.5rem'}}>
          {selected.patient.gender==='Female'?'👩':'👨'}
        </div>
        <div>
          <div style={{fontFamily:'var(--font-head)',fontSize:'1.3rem',fontWeight:700}}>{selected.patient.name}</div>
          <div className="patient-meta">{selected.patient.age} yrs · {selected.patient.gender} · 📞 {selected.patient.mobile}</div>
        </div>
        <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:'1rem'}}>
          <span className="patient-id">{selected.patient.id}</span>
          <span style={{fontSize:'0.78rem',color:'var(--muted)'}}>👨‍⚕️ {doctor.name}</span>
        </div>
      </div>

      {alert && <div className={`alert alert-${alert.type}`}>{alert.msg}</div>}

      {/* Upload section */}
      <div className="card">
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1rem',flexWrap:'wrap',gap:'0.75rem'}}>
          <div className="card-title" style={{margin:0}}>📋 Upload Report / Prescription</div>
          <div style={{display:'flex',alignItems:'center',gap:'0.5rem'}}>
            <span style={{fontSize:'0.8rem',color:'var(--muted)'}}>🌐 Summary Language:</span>
            <select className="input" style={{width:'auto',padding:'0.4rem 0.8rem',fontSize:'0.82rem'}}
              value={language} onChange={e => setLanguage(e.target.value)}>
              {LANGUAGES.map(l => <option key={l}>{l}</option>)}
            </select>
          </div>
        </div>

        <div style={{marginBottom:'1rem'}}>
          <label style={{display:'inline-flex',alignItems:'center',gap:'0.6rem',padding:'0.8rem 1.5rem',
            background:'rgba(0,119,182,0.06)',border:'2px dashed rgba(0,119,182,0.3)',
            borderRadius:10,cursor:'pointer',color:'var(--teal)',fontWeight:600,fontSize:'0.9rem'}}>
            📁 {fileName ? `✓ ${fileName}` : 'Upload PDF / Image / TXT'}
            <input type="file" accept=".txt,.csv,.pdf,.jpg,.jpeg,.png,.webp" onChange={handleFile} style={{display:'none'}} />
          </label>
          {fileName && (
            <div style={{marginTop:'0.5rem',fontSize:'0.82rem',color:'var(--muted)'}}>
              {imageBase64 && <span style={{color:'var(--teal)',fontWeight:600}}>🤖 AI Handwriting Analysis will be used</span>}
              {pdfBase64 && <span>✓ PDF loaded</span>}
              {!imageBase64 && !pdfBase64 && <span>✓ Text file loaded</span>}
            </div>
          )}
        </div>

        <div style={{textAlign:'center',color:'var(--muted)',fontSize:'0.8rem',margin:'0.75rem 0'}}>— or paste text directly below —</div>

        <div className="field">
          <textarea className="input" value={reportText}
            onChange={e => { setReportText(e.target.value); if(e.target.value){setPdfBase64('');setImageBase64('');} }}
            placeholder="Paste lab values, prescription, or clinical notes here..." />
        </div>

        <button className="btn btn-primary" onClick={analyze} disabled={analyzing}>
          {analyzing
            ? <><span className="spinner" style={{width:16,height:16}}></span>Analyzing, please wait...</>
            : '⚡ Analyze with AI'}
        </button>
      </div>

      {analyzing && (
        <div className="loading">
          <div className="spinner"></div>
          {isHandwriting ? 'Reading handwriting with AI...' : 'Running multi-agent AI analysis...'}
        </div>
      )}

      {result && (
        <>
          <div className="two-col">
            <div className="card">
              <div className="card-title">🔬 Clinical Findings <span className="badge badge-yellow">For Doctor</span></div>
              <div style={{background:'rgba(255,211,42,0.06)',border:'1px solid rgba(255,211,42,0.2)',borderRadius:8,padding:'0.75rem 1rem',marginBottom:'0.75rem'}}>
                <div style={{fontSize:'0.72rem',color:'var(--gold)',fontWeight:700,textTransform:'uppercase',letterSpacing:1,marginBottom:'0.5rem'}}>⚡ Quick Snapshot</div>
                <div style={{fontSize:'0.85rem',lineHeight:1.8,whiteSpace:'pre-wrap'}}>{getQuickSummary(result.clinical_findings)}</div>
              </div>
              <details>
                <summary style={{cursor:'pointer',fontSize:'0.82rem',color:'var(--muted)',marginBottom:'0.5rem'}}>▼ View Full Clinical Report</summary>
                <div className="findings-box" style={{marginTop:'0.5rem',whiteSpace:'pre-wrap'}}>{result.clinical_findings}</div>
              </details>
            </div>

            <div className="card">
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'0.75rem'}}>
                <div className="card-title" style={{margin:0}}>
                  💬 Patient Summary <span className="badge badge-green">For Patient</span>
                  {language!=='English' && <span className="badge badge-yellow" style={{marginLeft:'0.4rem'}}>🌐 {language}</span>}
                </div>
                <button className="btn btn-secondary btn-sm" onClick={()=>setIsEditing(!isEditing)} style={{fontSize:'0.78rem'}}>
                  {isEditing?'👁 Preview':'✏️ Edit / Flag'}
                </button>
              </div>
              {isEditing ? (
                <>
                  <div style={{fontSize:'0.78rem',color:'var(--gold)',marginBottom:'0.5rem'}}>✏️ Editing before sending to patient</div>
                  <textarea className="input" value={editedSummary} onChange={e=>setEditedSummary(e.target.value)} style={{minHeight:180,fontSize:'0.875rem'}} />
                </>
              ) : (
                <div className="summary-box" style={{whiteSpace:'pre-wrap'}}>{editedSummary}</div>
              )}
              {editedSummary !== result.patient_summary && (
                <div style={{marginTop:'0.5rem',fontSize:'0.78rem',color:'var(--gold)'}}>⚠️ Summary modified by doctor</div>
              )}
            </div>
          </div>

          <div style={{display:'flex',gap:'1rem',flexWrap:'wrap'}}>
            <button className="btn btn-success" onClick={approve}>✓ Approve & Send to Patient Portal</button>
            <button className="btn btn-secondary" onClick={()=>{setResult(null);setReportText('');setFileName('');setPdfBase64('');setImageBase64('');}}>↺ Re-analyze</button>
          </div>
        </>
      )}

      {selected.summaries?.length > 0 && (
        <>
          <hr className="divider"/>
          <div className="card-title" style={{marginBottom:'1rem'}}>📁 Past Summaries</div>
          {selected.summaries.map(s => (
            <div className="summary-item" key={s.id}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'0.5rem'}}>
                <div className="summary-date">🕐 {s.created_at}</div>
                {s.approved?<span className="badge badge-green">✓ Sent</span>:<span className="badge badge-yellow">⏳ Pending</span>}
              </div>
              <div style={{fontSize:'0.85rem',color:'var(--muted)',lineHeight:1.6}}>{s.patient_summary?.slice(0,200)}...</div>
            </div>
          ))}
        </>
      )}
    </div>
  );

  // ── PATIENT LIST VIEW ─────────────────────────────────
  return (
    <div className="page">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:'1rem',marginBottom:'1.5rem'}}>
        <div>
          <div className="page-title">Doctor Portal</div>
          <div className="page-sub">
            Logged in as <b style={{color:'var(--teal)'}}>{doctor.name}</b> — {doctor.role}
          </div>
        </div>
        <div style={{display:'flex',gap:'0.75rem'}}>
          <button className="btn btn-primary" onClick={()=>{setView('register');setAlert(null);}}>+ Register Patient</button>
          <button className="btn btn-secondary btn-sm" onClick={()=>setDoctor(null)} title="Logout">🚪 Logout</button>
        </div>
      </div>

      <div className="search-wrap">
        <span className="search-icon">🔍</span>
        <input className="input" placeholder="Search by Patient ID or Name..." value={search} onChange={e=>setSearch(e.target.value)} />
      </div>

      {patients.map(p => (
        <div className="patient-row" key={p.id} onClick={()=>selectPatient(p.id)}>
          <div>
            <div className="patient-id">{p.id}</div>
            <div className="patient-name">{p.name}</div>
            <div className="patient-meta">{p.age} yrs · {p.gender}</div>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:'1rem'}}>
            <div className="patient-meta">📞 {p.mobile}</div>
            <span style={{color:'var(--teal)'}}>→</span>
          </div>
        </div>
      ))}
      {patients.length===0 && (
        <div style={{textAlign:'center',padding:'3rem',color:'var(--muted)'}}>No patients found.</div>
      )}
    </div>
  );
}
