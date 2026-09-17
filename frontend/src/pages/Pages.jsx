// ── Attendance.jsx ────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { listMeetings, getMeetingRoster, markMeetingAttendance } from '../api/meetings';
import { listProjects, getProjectRoster, markProjectAttendance } from '../api/projects';
import { StatusBadge } from '../components/Shared';
import { useAuth } from '../context/AuthContext';

export function Attendance() {
  const { user } = useAuth();
  const [tab, setTab] = useState('BOD');
  const [items, setItems] = useState([]);
  const [selId, setSelId] = useState('');
  const [roster, setRoster] = useState([]);
  const [loadingItems, setLI] = useState(true);
  const [loadingRoster, setLR] = useState(false);
  const TABS = [{ k:'BOD',label:'BOD' },{ k:'General',label:'General Meeting' },{ k:'Projects',label:'Projects' }];

  useEffect(() => {
    setSelId(''); setRoster([]); setLI(true);
    (tab === 'Projects' ? listProjects() : listMeetings(tab)).then(setItems).finally(() => setLI(false));
  }, [tab]);

  useEffect(() => {
    if (!selId) return;
    setLR(true);
    (tab === 'Projects' ? getProjectRoster(selId) : getMeetingRoster(selId)).then(setRoster).finally(() => setLR(false));
  }, [selId, tab]);

  async function mark(memberId, status) {
    setRoster(p => p.map(r => r.member.id === memberId ? { ...r, status } : r));
    try {
      tab === 'Projects'
        ? await markProjectAttendance(selId, memberId, status, user.id)
        : await markMeetingAttendance(selId, memberId, status, user.id);
    } catch (e) { Swal.fire({ icon:'error', title:'Save failed', text:e.message, background:'#16161f', color:'#fff' }); }
  }

  return (
    <div>
      <div className="tab-pill-group">
        {TABS.map(t => <div key={t.k} className={`tab-pill ${tab===t.k?'active':''}`} onClick={()=>setTab(t.k)}>{t.label}</div>)}
      </div>
      <div className="app-card" style={{ marginBottom:12 }}>
        <label className="form-label-racco">Select {tab==='Projects'?'a project':`a ${tab} meeting`}</label>
        {loadingItems ? <div className="skeleton" style={{ height:38 }} />
        : items.length === 0 ? <div style={{ color:'var(--muted)',fontSize:13.5 }}>None yet — create one first.</div>
        : <select className="form-select-racco" style={{ maxWidth:400 }} value={selId} onChange={e=>setSelId(e.target.value)}>
            <option value="">Choose...</option>
            {items.map(i => <option key={i.id} value={i.id}>{i.name} · {(i.meeting_date||i.project_date)?.slice(0,10)}</option>)}
          </select>}
        {tab === 'Projects' && <div style={{ marginTop:8,fontSize:12,color:'var(--gold)' }}><i className="bi bi-people-fill me-1" />All active members are auto-enrolled in every project.</div>}
      </div>
      {selId && (
        <div style={{ background:'var(--card)',border:'1px solid var(--border)',borderRadius:'var(--radius)',overflow:'hidden' }}>
          <div style={{ overflowX:'auto' }}>
            <table className="table-racalbs">
              <thead><tr><th>Member</th><th>Status</th><th>Mark As</th></tr></thead>
              <tbody>
                {loadingRoster ? Array.from({length:4}).map((_,i)=><tr key={i}><td colSpan={3}><div className="skeleton" style={{ height:20 }} /></td></tr>)
                : roster.map(r => (
                  <tr key={r.member.id}>
                    <td><div style={{ display:'flex',alignItems:'center',gap:10 }}>
                      <span className="avatar-circle sm initials">{r.member.full_name?.slice(0,1)}</span>
                      <div><div style={{ fontWeight:600 }}>{r.member.full_name}</div><div style={{ color:'var(--muted)',fontSize:11.5 }}>{r.member.member_code}</div></div>
                    </div></td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><div className="att-set">{['Present','Late','Absent','Excused'].map(s=>(
                      <button key={s} className={`att-btn ${r.status===s?`sel-${s}`:''}`} onClick={()=>mark(r.member.id,s)}>{s}</button>
                    ))}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

import { listMeetingMinutes, uploadMeetingMinutes } from '../api/meetings';
import { MinutesItem, Modal, UploadZone } from '../components/Shared';

export function Meetings({ type }) {
  const { user, role } = useAuth();
  const canCreate = ['admin','president','secretary'].includes(role);
  const [meetings, setMeetings] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [form,     setForm]     = useState({ name:'', venue:'', meeting_date: new Date().toISOString().slice(0,10) });
  const [saving,   setSaving]   = useState(false);
  const [minsFor,  setMinsFor]  = useState(null); // meeting id whose minutes panel is open
  const [minutes,  setMinutes]  = useState([]);
  const [uploading,setUploading]= useState(false);

  const refresh = async () => { setLoading(true); setMeetings(await listMeetings(type)).finally?.(); setLoading(false); };
  // simplified refresh
  useEffect(() => {
    setLoading(true);
    listMeetings(type).then(setMeetings).finally(() => setLoading(false));
    setForm({ name:'', venue:'', meeting_date: new Date().toISOString().slice(0,10) });
  }, [type]);

  const openMinutes = async (m) => {
    setMinsFor(m);
    setMinutes(await listMeetingMinutes(m.id));
  };

  const handleUpload = async (file) => {
    if (!file || !minsFor) return;
    setUploading(true);
    try { const r = await uploadMeetingMinutes(minsFor.id, file, user.id); setMinutes(p => [r,...p]); }
    catch (e) { Swal.fire({ icon:'error', title:'Upload failed', text:e.message, background:'#16161f', color:'#fff' }); }
    finally { setUploading(false); }
  };

  const create = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await (await import('../api/meetings')).createMeeting({ ...form, type }, user.id); setModal(false); listMeetings(type).then(setMeetings); }
    catch (err) { Swal.fire({ icon:'error', title:'Failed', text:err.message, background:'#16161f', color:'#fff' }); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <div className="ph">
        <span style={{ color:'var(--muted)',fontSize:13 }}>{meetings.length} meetings</span>
        {canCreate && <button className="btn-racalbs" onClick={()=>setModal(true)}><i className="bi bi-plus-lg" />Create Meeting</button>}
      </div>
      {loading ? <div className="skeleton" style={{ height:120 }} /> : meetings.length === 0
        ? <div className="app-card" style={{ textAlign:'center',color:'var(--muted)',padding:'40px 0' }}><i className="bi bi-calendar-x" style={{ fontSize:28 }} /><div style={{ marginTop:8 }}>No {type} meetings yet.</div></div>
        : <div className="card-grid">{meetings.map(m => (
          <div key={m.id} className="meet-card">
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10,gap:8 }}>
              <div style={{ fontWeight:700,fontSize:14 }}>{m.name}</div>
              <StatusBadge status={m.status} />
            </div>
            <div className="meet-meta"><i className="bi bi-geo-alt" />{m.venue||'TBD'}</div>
            <div className="meet-meta"><i className="bi bi-calendar3" />{m.meeting_date}</div>
            <div className="meet-actions">
              <button className="btn-ghost"  style={{ fontSize:12,padding:'6px 12px' }} onClick={()=>openMinutes(m)}><i className="bi bi-file-earmark-text" /> Minutes</button>
              <button className="btn-teal"   style={{ fontSize:12,padding:'6px 12px' }} onClick={()=>{ openMinutes(m); }}><i className="bi bi-upload" /> Upload</button>
            </div>
          </div>
        ))}</div>}

      <Modal open={modal} onClose={()=>setModal(false)} title={`Create ${type} Meeting`}>
        <form onSubmit={create}>
          <label className="form-label-racco">Meeting Name</label>
          <input className="form-control-racco" value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} required />
          <label className="form-label-racco">Venue</label>
          <input className="form-control-racco" value={form.venue} onChange={e=>setForm(p=>({...p,venue:e.target.value}))} />
          <label className="form-label-racco">Date</label>
          <input type="date" className="form-control-racco" value={form.meeting_date} onChange={e=>setForm(p=>({...p,meeting_date:e.target.value}))} required style={{ marginBottom:18 }} />
          <div style={{ display:'flex',justifyContent:'flex-end',gap:8 }}>
            <button type="button" className="btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
            <button type="submit" className="btn-racalbs" disabled={saving}>{saving?'Creating...':'Create'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!minsFor} onClose={()=>setMinsFor(null)} title={`${minsFor?.name} — Minutes`} width={580}>
        <UploadZone onFile={handleUpload} label={uploading?'Uploading...':'Drop minutes file or click to upload'} />
        <div style={{ marginTop:16 }}>
          {minutes.length === 0
            ? <div style={{ color:'var(--muted)',fontSize:13,textAlign:'center',padding:'20px 0' }}>No minutes uploaded yet.</div>
            : minutes.map(item => <MinutesItem key={item.id} item={item} />)}
        </div>
      </Modal>
    </div>
  );
}

// ── Projects.jsx ──────────────────────────────────────────────────────────
import { listProjects as _lp, createProject, deleteProject, listProjectMinutes, uploadProjectMinutes } from '../api/projects';
import { listMembers } from '../api/members';

export function Projects() {
  const { user, role } = useAuth();
  const canCreate = ['admin','president','secretary'].includes(role);
  const canDelete  = role === 'admin';
  const [projects, setProjects] = useState([]);
  const [members,  setMembers]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [minsFor,  setMinsFor]  = useState(null);
  const [minutes,  setMinutes]  = useState([]);
  const [uploading,setUploading]= useState(false);
  const EMPTY_FORM = { name:'', project_date: new Date().toISOString().slice(0,10), committee:'', venue:'', chairperson_id:'', secretary_id:'', treasurer_id:'' };
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const f = k => v => setForm(p => ({ ...p, [k]: v }));

  useEffect(() => {
    setLoading(true);
    listMembers()
      .then(m => setMembers(m.filter(m => m.status === 'Active')))
      .catch(e => Swal.fire({ icon:'error', title:'Failed to load members', text:e.message, background:'#16161f', color:'#fff' }));
    _lp()
      .then(setProjects)
      .catch(e => Swal.fire({ icon:'error', title:'Failed to load projects', text:e.message, background:'#16161f', color:'#fff' }))
      .finally(() => setLoading(false));
  }, []);

  const openMinutes = async (p) => { setMinsFor(p); setMinutes(await listProjectMinutes(p.id)); };
  const handleUpload = async (file) => {
    if (!file||!minsFor) return; setUploading(true);
    try { const r = await uploadProjectMinutes(minsFor.id,file,user.id); setMinutes(p=>[r,...p]); }
    catch(e){ Swal.fire({icon:'error',title:'Upload failed',text:e.message,background:'#16161f',color:'#fff'}); }
    finally { setUploading(false); }
  };

  const create = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await createProject(form, user.id); setModal(false); setForm(EMPTY_FORM); _lp().then(setProjects); }
    catch(err){ Swal.fire({icon:'error',title:'Failed',text:err.message,background:'#16161f',color:'#fff'}); }
    finally{ setSaving(false); }
  };

  const del = async (p) => {
    const r = await Swal.fire({icon:'warning',title:`Delete "${p.name}"?`,showCancelButton:true,confirmButtonColor:'#c8102e',confirmButtonText:'Delete',background:'#16161f',color:'#fff'});
    if(!r.isConfirmed) return;
    await deleteProject(p.id); _lp().then(setProjects);
  };

  const memberOpts = [{ value:'', label:'— Select —' }, ...members.map(m => ({ value:m.id, label:`${m.full_name} (${m.member_code})` }))];

  return (
    <div>
      <div className="ph">
        <div>
          <div style={{ fontWeight:700,fontSize:15 }}>Projects</div>
          <div style={{ color:'var(--gold)',fontSize:12,marginTop:3 }}><i className="bi bi-people-fill me-1" />All active members are automatically enrolled in every project</div>
        </div>
        {canCreate && <button className="btn-racalbs" onClick={()=>setModal(true)}><i className="bi bi-plus-lg" />New Project</button>}
      </div>

      {loading ? <div className="skeleton" style={{ height:150 }} /> : projects.length === 0
        ? <div className="app-card" style={{ textAlign:'center',color:'var(--muted)',padding:'40px 0' }}><i className="bi bi-kanban" style={{ fontSize:28 }} /><div style={{ marginTop:8 }}>No projects yet.</div></div>
        : <div className="card-grid">{projects.map(p=>(
          <div key={p.id} className="meet-card">
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8,gap:8 }}>
              <div style={{ fontWeight:700,fontSize:14 }}>{p.name}</div>
              <span className="badge-status badge-gold">Project</span>
            </div>
            <div className="meet-meta"><i className="bi bi-calendar3" />{p.project_date}</div>
            <div className="meet-meta"><i className="bi bi-geo-alt" />{p.venue||'TBD'}</div>
            {p.committee && <div className="meet-meta"><i className="bi bi-diagram-3" />{p.committee}</div>}
            {p.chairperson && <div className="meet-meta"><i className="bi bi-person-badge" style={{ color:'var(--gold)' }} /><strong>Chair:</strong>&nbsp;{p.chairperson.full_name}</div>}
            {p.secretary   && <div className="meet-meta"><i className="bi bi-person-lines-fill" style={{ color:'var(--gold)' }} /><strong>Sec:</strong>&nbsp;{p.secretary.full_name}</div>}
            {p.treasurer   && <div className="meet-meta"><i className="bi bi-coin" style={{ color:'var(--gold)' }} /><strong>Treas:</strong>&nbsp;{p.treasurer.full_name}</div>}
            <div className="meet-actions">
              <button className="btn-ghost" style={{ fontSize:12,padding:'6px 12px' }} onClick={()=>openMinutes(p)}><i className="bi bi-file-earmark-text" /> Minutes</button>
              <button className="btn-teal"  style={{ fontSize:12,padding:'6px 12px' }} onClick={()=>openMinutes(p)}><i className="bi bi-upload" /> Upload</button>
              {canDelete && <button className="btn-ghost" style={{ fontSize:12,padding:'6px 12px' }} onClick={()=>del(p)}><i className="bi bi-trash" /></button>}
            </div>
          </div>
        ))}</div>}

      {/* Create Modal */}
      <Modal open={modal} onClose={()=>setModal(false)} title="New Project" width={560}>
        <form onSubmit={create}>
          <label className="form-label-racco">Project Name <span style={{ color:'var(--red)' }}>*</span></label>
          <input className="form-control-racco" value={form.name} onChange={e=>f('name')(e.target.value)} required />
          <div className="row g-3" style={{ marginBottom:14 }}>
            <div className="col-6"><label className="form-label-racco">Date <span style={{ color:'var(--red)' }}>*</span></label><input type="date" className="form-control-racco" value={form.project_date} onChange={e=>f('project_date')(e.target.value)} required /></div>
            <div className="col-6"><label className="form-label-racco">Committee</label><input className="form-control-racco" value={form.committee} onChange={e=>f('committee')(e.target.value)} placeholder="e.g. Service Committee" /></div>
          </div>
          <label className="form-label-racco">Venue</label>
          <input className="form-control-racco" value={form.venue} onChange={e=>f('venue')(e.target.value)} />
          <div className="odyssey-divider"><span>Project Leadership</span></div>
          <label className="form-label-racco">Chairperson <span style={{ color:'var(--red)' }}>*</span></label>
          <select className="form-select-racco" style={{ marginBottom:14 }} value={form.chairperson_id} onChange={e=>f('chairperson_id')(e.target.value)} required>
            {memberOpts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <label className="form-label-racco">Project Secretary <span style={{ color:'var(--red)' }}>*</span></label>
          <select className="form-select-racco" style={{ marginBottom:14 }} value={form.secretary_id} onChange={e=>f('secretary_id')(e.target.value)} required>
            {memberOpts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <label className="form-label-racco">Project Treasurer <span style={{ color:'var(--muted)',fontWeight:400 }}>(Optional)</span></label>
          <select className="form-select-racco" style={{ marginBottom:16 }} value={form.treasurer_id} onChange={e=>f('treasurer_id')(e.target.value)}>
            {memberOpts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div style={{ background:'rgba(201,168,76,.07)',border:'1px solid rgba(201,168,76,.2)',borderRadius:10,padding:'11px 14px',marginBottom:16,fontSize:12.5,color:'var(--muted)' }}>
            <i className="bi bi-people-fill me-1" style={{ color:'var(--gold)' }} /><strong style={{ color:'var(--gold2)' }}>Auto-enrollment:</strong> All active members will be enrolled automatically.
          </div>
          <div style={{ display:'flex',justifyContent:'flex-end',gap:8 }}>
            <button type="button" className="btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
            <button type="submit" className="btn-racalbs" disabled={saving}>{saving?'Creating...':'Create Project'}</button>
          </div>
        </form>
      </Modal>

      {/* Minutes Modal */}
      <Modal open={!!minsFor} onClose={()=>setMinsFor(null)} title={`${minsFor?.name} — Minutes`} width={580}>
        <UploadZone onFile={handleUpload} label={uploading?'Uploading...':'Drop project minutes or click to upload'} />
        <div style={{ marginTop:16 }}>
          {minutes.length === 0
            ? <div style={{ color:'var(--muted)',fontSize:13,textAlign:'center',padding:'20px 0' }}>No minutes uploaded yet.</div>
            : minutes.map(item=><MinutesItem key={item.id} item={item} />)}
        </div>
      </Modal>
    </div>
  );
}

// ── Reports.jsx ───────────────────────────────────────────────────────────
import { Bar, Pie } from 'react-chartjs-2';
import { Chart as _CJS, BarElement, ArcElement as _AE, CategoryScale as _CS, LinearScale as _LS, Tooltip as _TT, Legend as _LG } from 'chart.js';
import { getDashboardStats, getAttendanceTrend, getAttendanceBreakdown, getTopAndInactiveMembers } from '../api/reports';
_CJS.register(BarElement,_AE,_CS,_LS,_TT,_LG);
const _m='#9898b0', _g='rgba(255,255,255,0.06)';

export function Reports() {
  const [trend,setTrend]=useState([]);const[brk,setBrk]=useState(null);const[ranked,setRanked]=useState({mostActive:[],inactive:[]});const[stats,setStats]=useState(null);const[loading,setLoading]=useState(true);
  useEffect(()=>{ Promise.all([getAttendanceTrend(),getAttendanceBreakdown(),getTopAndInactiveMembers(),getDashboardStats()]).then(([t,b,r,s])=>{ setTrend(t);setBrk(b);setRanked(r);setStats(s); }).finally(()=>setLoading(false)); },[]);
  const fmtM=ym=>{const[y,m]=ym.split('-');return new Date(+y,+m-1).toLocaleDateString('en-US',{month:'short',year:'2-digit'});};
  const barD={ labels:trend.map(t=>fmtM(t.month)), datasets:[{label:'Attendance %',data:trend.map(t=>t.pct),backgroundColor:'#c8102e',borderRadius:6}] };
  const pieD=brk&&{ labels:Object.keys(brk), datasets:[{data:Object.values(brk),backgroundColor:['#4ade80','#facc15','#f87171','#94a3b8'],borderWidth:0}] };
  const exportCsv=()=>{ const rows=[['Metric','Value'],['Attendance%',`${stats?.overallAttendancePct??0}%`],['Members',stats?.totalMembers??0],...ranked.mostActive.map(m=>['Top: '+m.full_name,`${m.pct}%`]),...ranked.inactive.map(m=>['Low: '+m.full_name,`${m.pct}%`])]; const csv=rows.map(r=>r.map(v=>`"${v}"`).join(',')).join('\n'); const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='racco_report.csv';a.click(); };
  return (<div>
    <div className="ph"><span style={{fontWeight:700,fontSize:15}}>Analytics Overview</span><button className="btn-ghost" onClick={exportCsv}><i className="bi bi-download"/>Export</button></div>
    <div className="rep-grid">{[['Attendance %',`${stats?.overallAttendancePct??0}%`],['Total Members',stats?.totalMembers??0],['Active Members',stats?.activeMembers??0],['Projects/Month',stats?.projectsThisMonth??0]].map(([l,v])=><div key={l} className="app-card"><div style={{color:'var(--muted)',fontSize:10.5,fontWeight:600,textTransform:'uppercase',letterSpacing:'.04em'}}>{l}</div>{loading?<div className="skeleton mt-2" style={{height:26,width:60}}/>:<div style={{fontSize:24,fontWeight:800,marginTop:5}}>{v}</div>}</div>)}</div>
    <div className="chart-row">
      <div className="app-card"><div className="chart-title">Monthly Trend</div><div className="chart-sub">Attendance % per month</div>{loading?<div className="skeleton" style={{height:220}}/>:trend.length===0?<div style={{textAlign:'center',color:'var(--muted)',padding:'30px 0'}}>No data</div>:<Bar data={barD} options={{plugins:{legend:{display:false}},scales:{x:{ticks:{color:_m},grid:{color:_g}},y:{ticks:{color:_m},grid:{color:_g},min:0,max:100}}}}/>}</div>
      <div className="app-card"><div className="chart-title">Most Active Members</div><div className="chart-sub">Top 5 by attendance</div>{loading?<div className="skeleton" style={{height:220}}/>:ranked.mostActive.length===0?<div style={{textAlign:'center',color:'var(--muted)',padding:'30px 0'}}>No data</div>:<div style={{display:'flex',flexDirection:'column',gap:10,marginTop:4}}>{ranked.mostActive.map(m=><div key={m.member_id} style={{display:'flex',justifyContent:'space-between',fontSize:13.5}}><span>{m.full_name}</span><span style={{color:m.pct>=75?'#4ade80':'#facc15',fontWeight:700}}>{m.pct}%</span></div>)}</div>}</div>
    </div>
  </div>);
}

// ── Profile.jsx ───────────────────────────────────────────────────────────
import { supabase as _sb } from '../api/supabaseClient';

export function Profile() {
  const { profile, user } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name||'');
  const [pw, setPw] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await _sb.from('profiles').update({ full_name: fullName }).eq('id', user.id);
      if (pw) await _sb.auth.updateUser({ password: pw });
      Swal.fire({ icon:'success', title:'Profile updated', timer:1400, showConfirmButton:false, background:'#16161f', color:'#fff' });
      setPw('');
    } catch(err){ Swal.fire({ icon:'error', title:'Update failed', text:err.message, background:'#16161f', color:'#fff' }); }
    finally{ setSaving(false); }
  };
  return (<div style={{maxWidth:480}}><div className="app-card">
    <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:22}}>
      <span className="avatar-circle lg">{(profile?.full_name||'?').slice(0,1)}</span>
      <div><div style={{fontWeight:700,fontSize:18}}>{profile?.full_name}</div><div style={{color:'var(--muted)',fontSize:13,marginTop:2}} className="text-capitalize">{profile?.role} · @{profile?.username}</div></div>
    </div>
    <form onSubmit={save}>
      <label className="form-label-racco">Full Name</label>
      <input className="form-control-racco" value={fullName} onChange={e=>setFullName(e.target.value)} />
      <label className="form-label-racco">New Password</label>
      <input type="password" className="form-control-racco" placeholder="Leave blank to keep current" value={pw} onChange={e=>setPw(e.target.value)} style={{marginBottom:18}} />
      <button type="submit" className="btn-racalbs" disabled={saving}>{saving?'Saving...':'Save Changes'}</button>
    </form>
  </div></div>);
}

// ── Settings.jsx ──────────────────────────────────────────────────────────
export function Settings() {
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { _sb.from('profiles').select('*').order('username').then(({data})=>setProfiles(data||[])).finally(()=>setLoading(false)); }, []);
  const changeRole = async (id, role) => {
    await _sb.from('profiles').update({ role }).eq('id', id);
    setProfiles(p => p.map(x => x.id===id ? {...x,role} : x));
  };
  return (<div>
    <div className="app-card" style={{marginBottom:14}}>
      <div style={{fontWeight:700,fontSize:15,marginBottom:4}}>Officer Accounts</div>
      <div style={{color:'var(--muted)',fontSize:13,marginBottom:14}}>Promote or demote roles. New sign-ups default to Secretary.</div>
      <table className="table-racalbs"><thead><tr><th>Username</th><th>Full Name</th><th>Role</th></tr></thead><tbody>
        {loading?<tr><td colSpan={3}><div className="skeleton" style={{height:20}}/></td></tr>:profiles.map(p=>(
          <tr key={p.id}><td style={{color:'var(--muted)'}}>{p.username}</td><td>{p.full_name}</td>
          <td><select className="form-select-racco" style={{width:140,padding:'6px 10px'}} value={p.role} onChange={e=>changeRole(p.id,e.target.value)}>
            <option value="admin">admin</option><option value="president">president</option><option value="secretary">secretary</option>
          </select></td></tr>
        ))}
      </tbody></table>
    </div>
    <div className="app-card gold-border" style={{marginBottom:14}}>
      <div style={{fontWeight:700,fontSize:15,marginBottom:6}}><i className="bi bi-compass-fill me-2" style={{color:'var(--gold)'}}/>RMIS Integration</div>
      <div style={{color:'var(--muted)',fontSize:13.5,marginBottom:12}}>Access Rotaract District 3220 RMIS for synced events and club data.</div>
      <a href="https://rmis.rotaract3220.org/login?callbackUrl=%2Fcalendar" target="_blank" rel="noreferrer" className="btn-gold"><i className="bi bi-box-arrow-up-right"/>Open RMIS Portal</a>
    </div>
    <div className="app-card">
      <div style={{fontWeight:700,fontSize:15,marginBottom:6}}>About</div>
      <div style={{color:'var(--muted)',fontSize:13.5}}>Rotaract Club of Colombo Odyssey — Attendance Management Portal</div>
      <div style={{color:'var(--muted)',fontSize:13.5,marginTop:4}}>React + Vite + Supabase · Rotaract District 3220</div>
    </div>
  </div>);
}