import { useEffect, useState } from 'react';
import { Line, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, LineElement, PointElement, CategoryScale, LinearScale, ArcElement, Tooltip, Legend, Filler } from 'chart.js';
import { StatCard } from '../components/Shared';
import { getDashboardStats, getAttendanceTrend, getAttendanceBreakdown } from '../api/reports';

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, ArcElement, Tooltip, Legend, Filler);
const muted = '#9898b0', grid = 'rgba(255,255,255,0.06)';
const fmtMonth = ym => { const [y,m] = ym.split('-'); return new Date(+y,+m-1).toLocaleDateString('en-US',{month:'short',year:'2-digit'}); };

export default function Dashboard() {
  const [stats,  setStats]     = useState(null);
  const [trend,  setTrend]     = useState([]);
  const [brk,    setBrk]       = useState(null);
  const [loading,setLoading]   = useState(true);
  const [err,    setErr]       = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([getDashboardStats(), getAttendanceTrend(), getAttendanceBreakdown()])
      .then(([s,t,b]) => { if (!active) return; setStats(s); setTrend(t); setBrk(b); })
      .catch(e => setErr(e.message))
      .finally(() => setLoading(false));
    return () => { active = false; };
  }, []);

  const lineData = {
    labels: trend.map(t => fmtMonth(t.month)),
    datasets: [{ label: 'Attendance %', data: trend.map(t => t.pct), borderColor:'#e63946', backgroundColor:'rgba(200,16,46,0.18)', fill:true, tension:.35, pointBackgroundColor:'#e63946', pointRadius:4 }]
  };
  const donutData = brk && {
    labels: Object.keys(brk),
    datasets: [{ data: Object.values(brk), backgroundColor:['#4ade80','#facc15','#f87171','#94a3b8'], borderWidth:0 }]
  };

  return (
    <div>
      {err && <div className="app-card mb-3" style={{ color:'#fca5a5' }}>{err}</div>}

      {/* RMIS Banner */}
      <div className="rmis-banner">
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div className="rmis-icon"><i className="bi bi-compass-fill" /></div>
          <div>
            <div style={{ fontWeight:700, fontSize:14, color:'var(--gold2)' }}>Rotaract Management Information System — District 3220</div>
            <div style={{ color:'var(--muted)', fontSize:12, marginTop:2 }}>Access district calendar, events and club data on RMIS</div>
          </div>
        </div>
        <a href="https://rmis.rotaract3220.org/login?callbackUrl=%2Fcalendar" target="_blank" rel="noreferrer" className="btn-gold">
          <i className="bi bi-box-arrow-up-right" />Open RMIS
        </a>
      </div>

      <div className="stat-grid">
        {[
          { label:'Total Members',    value:stats?.totalMembers,          icon:'bi-people-fill' },
          { label:'Meetings Today',   value:stats?.attendanceToday,       icon:'bi-calendar-check-fill' },
          { label:'Upcoming Meetings',value:stats?.upcomingMeetings,      icon:'bi-calendar-event-fill' },
          { label:'Projects / Month', value:stats?.projectsThisMonth,     icon:'bi-kanban-fill' },
          { label:'Overall Attendance',value:stats?.overallAttendancePct, icon:'bi-graph-up-arrow', suffix:'%' },
          { label:'Late This Month',  value:stats?.lateMembersThisMonth,  icon:'bi-clock-history' },
        ].map(p => <StatCard key={p.label} {...p} loading={loading} />)}
      </div>

      <div className="chart-row">
        <div className="app-card">
          <div className="chart-title">Attendance Trend</div>
          <div className="chart-sub">Monthly meeting attendance, last 6 months</div>
          {loading ? <div className="skeleton" style={{ height:220 }} />
            : trend.length === 0 ? <Empty text="No attendance data yet." />
            : <Line data={lineData} options={{ responsive:true, plugins:{ legend:{display:false} }, scales:{ x:{ticks:{color:muted},grid:{color:grid}}, y:{ticks:{color:muted},grid:{color:grid},min:0,max:100} } }} />}
        </div>
        <div className="app-card">
          <div className="chart-title">Status Breakdown</div>
          <div className="chart-sub">All-time</div>
          {loading ? <div className="skeleton" style={{ height:220 }} />
            : !brk || Object.values(brk).every(v=>!v) ? <Empty text="No data yet." />
            : <Doughnut data={donutData} options={{ plugins:{ legend:{ position:'bottom', labels:{ color:muted, boxWidth:12 } } } }} />}
        </div>
      </div>
    </div>
  );
}

function Empty({ text }) {
  return <div style={{ textAlign:'center', padding:'40px 0', color:'var(--muted)' }}>
    <i className="bi bi-inbox" style={{ fontSize:28 }} />
    <div style={{ marginTop:8, fontSize:13 }}>{text}</div>
  </div>;
}
