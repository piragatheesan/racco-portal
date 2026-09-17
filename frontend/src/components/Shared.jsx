import { useEffect, useState } from 'react';

// ── StatCard with count-up ─────────────────────────────────────────────────
export function StatCard({ label, value, icon, suffix = '', loading = false }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (loading || typeof value !== 'number') return;
    let frame;
    const dur = 600, start = performance.now();
    const tick = now => {
      const p = Math.min((now - start) / dur, 1);
      setDisplay(Math.round(value * p));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, loading]);

  return (
    <div className="stat-card fade-in">
      <div className="stat-icon"><i className={`bi ${icon}`} /></div>
      <div className="stat-label">{label}</div>
      {loading
        ? <div className="skeleton" style={{ height: 30, width: 60, marginTop: 8 }} />
        : <div className="stat-value">{display}{suffix}</div>
      }
    </div>
  );
}

// ── StatusBadge ───────────────────────────────────────────────────────────
const CLASS_MAP = {
  Present:'badge-present', Late:'badge-late', Absent:'badge-absent', Excused:'badge-excused',
  Active:'badge-active', Inactive:'badge-inactive', Alumni:'badge-alumni',
  Completed:'badge-completed', Scheduled:'badge-scheduled', Cancelled:'badge-cancelled',
};
export function StatusBadge({ status }) {
  if (!status) return <span className="badge-status badge-excused">Unmarked</span>;
  return <span className={`badge-status ${CLASS_MAP[status] || 'badge-excused'}`}>{status}</span>;
}

// ── Modal ────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, width = 520 }) {
  if (!open) return null;
  return (
    <div
      style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.65)',backdropFilter:'blur(3px)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:16 }}
      onClick={onClose}
    >
      <div
        className="app-card fade-in"
        style={{ width:'100%',maxWidth:width,maxHeight:'90vh',overflowY:'auto' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18 }}>
          <div className="section-title">{title}</div>
          <button className="btn-ghost" style={{ width:32,height:32,padding:0 }} onClick={onClose}>
            <i className="bi bi-x-lg" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── UploadZone ───────────────────────────────────────────────────────────
export function UploadZone({ onFile, label = 'Drop file here or click to upload', hint = 'PDF, DOCX · Max 20MB' }) {
  return (
    <div className="upload-zone" onClick={() => document.getElementById('_upinput').click()}>
      <input id="_upinput" type="file" accept=".pdf,.docx,.doc" style={{ display: 'none' }} onChange={e => onFile && onFile(e.target.files[0])} />
      <i className="bi bi-file-earmark-text-fill" style={{ fontSize: 28, color: 'var(--teal2)', display: 'block', marginBottom: 8 }} />
      <p style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</p>
      <small style={{ fontSize: 11, color: 'var(--muted)' }}>{hint}</small>
    </div>
  );
}

// ── MinutesItem ──────────────────────────────────────────────────────────
export function MinutesItem({ item }) {
  const isPdf = item.file_name?.toLowerCase().endsWith('.pdf');
  return (
    <div className="minutes-item">
      <div>
        <div style={{ fontWeight: 600, fontSize: 13 }}>
          <i className={`bi ${isPdf ? 'bi-file-earmark-pdf' : 'bi-file-earmark-word'} me-2`}
            style={{ color: isPdf ? '#f87171' : '#93c5fd' }} />
          {item.file_name}
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>
          {item.profiles?.full_name || 'Unknown'} · {new Date(item.uploaded_at).toLocaleDateString()} · {item.file_size_kb ? `${item.file_size_kb} KB` : ''}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 7 }}>
        <a href={item.file_url} target="_blank" rel="noreferrer" className="btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }}>
          <i className="bi bi-eye" />
        </a>
        <a href={item.file_url} download className="btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }}>
          <i className="bi bi-download" />
        </a>
      </div>
    </div>
  );
}

// ── FormField ────────────────────────────────────────────────────────────
export function Field({ label, value, onChange, type='text', required=false, half=false, placeholder='' }) {
  return (
    <div className={half ? 'col-6' : 'col-12'}>
      <label className="form-label-racco">{label}{required && <span style={{color:'var(--red)'}}> *</span>}</label>
      <input type={type} className="form-control-racco" value={value||''} onChange={e=>onChange(e.target.value)} required={required} placeholder={placeholder} />
    </div>
  );
}
export function SelectField({ label, value, onChange, options, half=false, required=false }) {
  return (
    <div className={half ? 'col-6' : 'col-12'}>
      <label className="form-label-racco">{label}{required && <span style={{color:'var(--red)'}}> *</span>}</label>
      <select className="form-select-racco" value={value||''} onChange={e=>onChange(e.target.value)} required={required}>
        {options.map(o => <option key={o.value??o} value={o.value??o}>{o.label??o}</option>)}
      </select>
    </div>
  );
}
