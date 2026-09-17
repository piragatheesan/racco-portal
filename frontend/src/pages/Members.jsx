import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { Link } from 'react-router-dom';
import { listMembers, createMember, updateMember, deleteMember, getMemberAttendanceSummary } from '../api/members';
import { StatusBadge, Modal, Field, SelectField } from '../components/Shared';
import { useAuth } from '../context/AuthContext';

const PAGE = 8;
const EMPTY = { member_code:'', colody_id:'', rmis_id:'', ri_id:'', full_name:'', dob:'', address:'', phone:'', email:'', designation:'', status:'Active', date_joined:new Date().toISOString().slice(0,10) };

export default function Members() {
  const { role } = useAuth();
  const canEdit   = ['admin','secretary'].includes(role);
  const canDelete = role === 'admin';
  const [members, setMembers] = useState([]);
  const [summary, setSummary] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState('');
  const [filter,  setFilter]  = useState('All');
  const [page,    setPage]    = useState(1);
  const [modal,   setModal]   = useState(false);
  const [editId,  setEditId]  = useState(null);
  const [form,    setForm]    = useState(EMPTY);
  const [saving,  setSaving]  = useState(false);
  const f = k => v => setForm(p=>({...p,[k]:v}));

  async function refresh() {
    setLoading(true);
    try {
      const [m,s] = await Promise.all([listMembers(), getMemberAttendanceSummary()]);
      setMembers(m);
      setSummary(new Map(s.map(r=>[r.member_id,r])));
    } catch(e) {
      Swal.fire({icon:'error',title:'Failed to load',text:e.message,background:'#1e1e20',color:'#fff'});
    } finally { setLoading(false); }
  }
  useEffect(()=>{ refresh(); },[]);

  const filtered = useMemo(()=>members.filter(m=>{
    const ok = !search || [m.full_name,m.member_code,m.email,m.rmis_id,m.ri_id,m.colody_id,m.designation,m.phone]
      .some(v=>v?.toLowerCase().includes(search.toLowerCase()));
    return ok && (filter==='All'||m.status===filter);
  }),[members,search,filter]);

  const pages    = Math.max(1,Math.ceil(filtered.length/PAGE));
  const pageRows = filtered.slice((page-1)*PAGE, page*PAGE);

  const pct = id => {
    const r=summary.get(id); if(!r) return 0;
    const t=(r.meetings_total??0)+(r.projects_total??0);
    const a=(r.meetings_attended??0)+(r.projects_attended??0);
    return t?Math.round((a/t)*100):0;
  };

  function openAdd()   { setEditId(null); setForm(EMPTY); setModal(true); }
  function openEdit(m) { setEditId(m.id); setForm({...EMPTY,...m,dob:m.dob?.slice(0,10),date_joined:m.date_joined?.slice(0,10)}); setModal(true); }

  async function save(e) {
    e.preventDefault(); setSaving(true);
    try {
      editId ? await updateMember(editId,form) : await createMember(form);
      setModal(false); await refresh();
      Swal.fire({icon:'success',title:editId?'Updated':'Added',timer:1400,showConfirmButton:false,background:'#1e1e20',color:'#fff'});
    } catch(err) {
      Swal.fire({icon:'error',title:'Save failed',text:err.message,background:'#1e1e20',color:'#fff'});
    } finally { setSaving(false); }
  }

  async function del(m) {
    const r=await Swal.fire({icon:'warning',title:`Remove ${m.full_name}?`,text:'Permanently deletes all attendance data.',showCancelButton:true,confirmButtonColor:'#c8102e',confirmButtonText:'Delete',background:'#16161f',color:'#fff'});
    if(!r.isConfirmed) return;
    await deleteMember(m.id); await refresh();
  }

  function exportCsv() {
    const hdrs=['Member ID','Full Name','COLODY ID','RMIS ID','RI ID','DOB','Designation','Phone','Email','Status','Attendance%'];
    const rows=filtered.map(m=>[m.member_code,m.full_name,m.colody_id||'',m.rmis_id||'',m.ri_id||'',m.dob||'',m.designation||'',m.phone||'',m.email||'',m.status,`${pct(m.id)}%`]);
    const csv=[hdrs,...rows].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download='racco_members.csv'; a.click();
  }

  return (
    <div>
      <div className="ph">
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <div
            style={{display:'flex',alignItems:'center',gap:8,background:'rgba(255,255,255,.04)',border:'1px solid var(--border)',borderRadius:9,padding:'7px 14px',cursor:'text'}}
            onClick={e=>e.currentTarget.querySelector('input').focus()}
          >
            <i className="bi bi-search" style={{color:'var(--muted)',fontSize:13}}/>
            <input
              style={{background:'none',border:'none',outline:'none',color:'var(--text)',width:200,fontSize:13,fontFamily:'var(--font)'}}
              placeholder="Search name, email, ID..."
              value={search}
              onChange={e=>{setSearch(e.target.value);setPage(1);}}
            />
            {search && <i className="bi bi-x" style={{color:'var(--muted)',cursor:'pointer',fontSize:15}} onClick={e=>{e.stopPropagation();setSearch('');setPage(1);}}/>}
          </div>
          <select className="form-select-racco" style={{width:130}} value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}>
            <option>All</option><option>Active</option><option>Inactive</option><option>Alumni</option>
          </select>
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button className="btn-ghost" onClick={exportCsv}><i className="bi bi-download"/>Export</button>
          {canEdit && <button className="btn-racalbs" onClick={openAdd}><i className="bi bi-plus-lg"/>Add Member</button>}
        </div>
      </div>

      <div style={{background:'var(--card)',border:'1px solid var(--border)',borderRadius:'var(--radius)',overflow:'hidden'}}>
        <div style={{overflowX:'auto'}}>
          <table className="table-racalbs">
            <thead>
              <tr>
                <th>Member</th><th>Member ID</th><th>COLODY ID</th><th>RMIS ID</th><th>RI ID</th>
                <th>DOB</th><th>Designation</th><th>Attendance</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({length:4}).map((_,i)=><tr key={i}><td colSpan={10}><div className="skeleton" style={{height:20}}/></td></tr>)
                : pageRows.length===0
                  ? <tr><td colSpan={10} style={{textAlign:'center',padding:'40px 0',color:'var(--muted)'}}>
                      {search?`No results for "${search}"` : 'No members found.'}
                    </td></tr>
                  : pageRows.map(m=>(
                    <tr key={m.id}>
                      <td>
                        <Link to={`/members/${m.id}`} style={{display:'flex',alignItems:'center',gap:10,color:'var(--text)',textDecoration:'none'}}>
                          <span className="avatar-circle sm initials">{m.full_name?.slice(0,1)}</span>
                          <div>
                            <div style={{fontWeight:600}}>{m.full_name}</div>
                            <div style={{color:'var(--muted)',fontSize:11.5}}>{m.email}</div>
                          </div>
                        </Link>
                      </td>
                      <td style={{color:'var(--muted)'}}>{m.member_code}</td>
                      <td style={{color:'var(--muted)'}}>{m.colody_id||'—'}</td>
                      <td style={{color:'var(--gold)'}}>{m.rmis_id||'—'}</td>
                      <td style={{color:'var(--gold)'}}>{m.ri_id||'—'}</td>
                      <td style={{color:'var(--muted)'}}>{m.dob||'—'}</td>
                      <td>{m.designation||'—'}</td>
                      <td>
                        <div style={{fontWeight:700,color:pct(m.id)>=75?'#4ade80':pct(m.id)>=50?'#facc15':'#f87171'}}>{pct(m.id)}%</div>
                        <div className="pct-bar"><div className="pct-fill" style={{width:`${pct(m.id)}%`,background:pct(m.id)>=75?'#4ade80':pct(m.id)>=50?'#facc15':'#f87171'}}/></div>
                      </td>
                      <td><StatusBadge status={m.status}/></td>
                      <td>
                        <div style={{display:'flex',gap:8}}>
                          <Link to={`/id-cards?member=${m.id}`} style={{color:'var(--gold)'}}><i className="bi bi-credit-card-2-front"/></Link>
                          {canEdit   && <i className="bi bi-pencil" style={{cursor:'pointer',color:'var(--muted)'}} onClick={()=>openEdit(m)}/>}
                          {canDelete && <i className="bi bi-trash"  style={{cursor:'pointer',color:'var(--muted)'}} onClick={()=>del(m)}/>}
                        </div>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
        {!loading && filtered.length>0 && (
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 16px',borderTop:'1px solid var(--border)'}}>
            <span style={{color:'var(--muted)',fontSize:12.5}}>Showing {(page-1)*PAGE+1}–{Math.min(page*PAGE,filtered.length)} of {filtered.length}</span>
            <div style={{display:'flex',gap:8}}>
              <button className="btn-ghost" style={{padding:'5px 14px',fontSize:12.5}} disabled={page===1}     onClick={()=>setPage(p=>p-1)}>Previous</button>
              <button className="btn-ghost" style={{padding:'5px 14px',fontSize:12.5}} disabled={page===pages} onClick={()=>setPage(p=>p+1)}>Next</button>
            </div>
          </div>
        )}
      </div>

      <Modal open={modal} onClose={()=>setModal(false)} title={editId?'Edit Member':'Add Member'} width={600}>
        <form onSubmit={save}>
          <div className="row g-3">
            <Field label="Full Name"     value={form.full_name}   onChange={f('full_name')}   required/>
            <Field label="Member ID"     value={form.member_code} onChange={f('member_code')} required half placeholder="RACCO-001"/>
            <Field label="COLODY ID"     value={form.colody_id}   onChange={f('colody_id')}   half placeholder="COLODY-1001"/>
            <Field label="RMIS ID"       value={form.rmis_id}     onChange={f('rmis_id')}     half placeholder="RMIS-2241"/>
            <Field label="RI ID"         value={form.ri_id}       onChange={f('ri_id')}       half placeholder="RI-9988"/>
            <Field label="Date of Birth" value={form.dob}         onChange={f('dob')}         half type="date"/>
            <Field label="Designation"   value={form.designation} onChange={f('designation')} half placeholder="e.g. Secretary"/>
            <Field label="Phone"         value={form.phone}       onChange={f('phone')}       half/>
            <Field label="Email"         value={form.email}       onChange={f('email')}       half type="email"/>
            <Field label="Date Joined"   value={form.date_joined} onChange={f('date_joined')} half type="date"/>
            <SelectField label="Status"  value={form.status}      onChange={f('status')}      half options={['Active','Inactive','Alumni']}/>
            <Field label="Address"       value={form.address}     onChange={f('address')}/>
          </div>
          <div style={{display:'flex',justifyContent:'flex-end',gap:10,marginTop:18}}>
            <button type="button" className="btn-ghost" onClick={()=>setModal(false)}>Cancel</button>
            <button type="submit" className="btn-racalbs" disabled={saving}>{saving?'Saving...':'Save Member'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
