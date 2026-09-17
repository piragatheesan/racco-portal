import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getMemberFullProfile } from '../api/members';
import { StatusBadge } from '../components/Shared';

export default function MemberProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMemberFullProfile(id).then(setData).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="skeleton" style={{ height: 200 }} />;
  if (!data) return null;

  const { member: m, meetingAttendance, projectAttendance } = data;
  const mAtt = meetingAttendance.filter(a => ['Present','Late'].includes(a.status)).length;
  const pAtt = projectAttendance.filter(a => ['Present','Late'].includes(a.status)).length;
  const total = meetingAttendance.length + projectAttendance.length;
  const pct   = total ? Math.round(((mAtt + pAtt) / total) * 100) : 0;
  const timeline = [
    ...meetingAttendance.map(a => ({ kind: a.meetings?.type === 'BOD' ? 'BOD Meeting' : 'General Meeting', name: a.meetings?.name, date: a.meetings?.meeting_date, status: a.status })),
    ...projectAttendance.map(a => ({ kind: 'Project', name: a.projects?.name, date: a.projects?.project_date, status: a.status })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div>
      <Link to="/members" style={{ color: 'var(--muted)', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14 }}>
        <i className="bi bi-arrow-left" /> Back to Members
      </Link>
      <div className="app-card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center' }}>
          <span className="avatar-circle lg">{m.full_name?.slice(0,1)}</span>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h4 style={{ fontWeight: 800, fontSize: 20, margin: 0 }}>{m.full_name}</h4>
              <StatusBadge status={m.status} />
            </div>
            <div style={{ color: 'var(--muted)', marginTop: 4 }}>{m.designation || 'Member'} · {m.member_code}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 8, fontSize: 13 }}>
              {m.email    && <span style={{ color: 'var(--muted)' }}><i className="bi bi-envelope me-1" />{m.email}</span>}
              {m.phone    && <span style={{ color: 'var(--muted)' }}><i className="bi bi-telephone me-1" />{m.phone}</span>}
              {m.rmis_id  && <span style={{ color: 'var(--gold)'  }}><i className="bi bi-compass me-1" />RMIS: {m.rmis_id}</span>}
              {m.ri_id    && <span style={{ color: 'var(--gold)'  }}><i className="bi bi-globe2 me-1" />RI: {m.ri_id}</span>}
              {m.colody_id && <span style={{ color: 'var(--muted)' }}><i className="bi bi-card-text me-1" />COLODY: {m.colody_id}</span>}
              {m.dob      && <span style={{ color: 'var(--muted)' }}><i className="bi bi-calendar3 me-1" />DOB: {m.dob}</span>}
            </div>
          </div>
          <Link to={`/id-cards?member=${m.id}`} className="btn-gold"><i className="bi bi-credit-card-2-front-fill" /> Generate ID Card</Link>
        </div>
      </div>
      <div className="mini-grid">
        {[['Overall Attendance',`${pct}%`],['Meetings',`${mAtt}/${meetingAttendance.length}`],['Projects',`${pAtt}/${projectAttendance.length}`],['Date Joined',m.date_joined?.slice(0,10)]].map(([l,v]) => (
          <div key={l} className="mini-stat"><div style={{ color:'var(--muted)',fontSize:10.5,fontWeight:600,textTransform:'uppercase',letterSpacing:'.04em' }}>{l}</div><div style={{ fontSize:20,fontWeight:800,marginTop:5 }}>{v}</div></div>
        ))}
      </div>
      <div className="app-card">
        <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Activity Timeline</div>
        {timeline.length === 0 ? <div style={{ textAlign:'center',color:'var(--muted)',padding:'30px 0' }}>No attendance recorded yet.</div>
        : timeline.map((t, i) => (
          <div key={i} className="timeline-item">
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.name}</div>
              <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2 }}>{t.kind} · {t.date}</div>
            </div>
            <StatusBadge status={t.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
