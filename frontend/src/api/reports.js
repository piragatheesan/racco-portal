import { supabase } from './supabaseClient';
const toDate = d => d.toISOString().slice(0, 10);

export const getDashboardStats = async () => {
  const today = toDate(new Date());
  const [total, active, todayM, upcoming, projMonth, allAtt, lateMonth] = await Promise.all([
    supabase.from('members').select('*', { count: 'exact', head: true }),
    supabase.from('members').select('*', { count: 'exact', head: true }).eq('status', 'Active'),
    supabase.from('meetings').select('*', { count: 'exact', head: true }).eq('meeting_date', today),
    supabase.from('meetings').select('*', { count: 'exact', head: true }).gte('meeting_date', today).eq('status', 'Scheduled'),
    supabase.from('projects').select('*', { count: 'exact', head: true }).gte('project_date', `${today.slice(0, 7)}-01`),
    supabase.from('meeting_attendance').select('status'),
    supabase.from('meeting_attendance').select('*', { count: 'exact', head: true }).eq('status', 'Late').gte('marked_at', `${today.slice(0, 7)}-01`)
  ]);
  const statuses = allAtt.data || [];
  const present = statuses.filter(s => s.status === 'Present' || s.status === 'Late').length;
  return {
    totalMembers: total.count ?? 0,
    activeMembers: active.count ?? 0,
    attendanceToday: todayM.count ?? 0,
    upcomingMeetings: upcoming.count ?? 0,
    projectsThisMonth: projMonth.count ?? 0,
    overallAttendancePct: statuses.length ? Math.round((present / statuses.length) * 100) : 0,
    lateMembersThisMonth: lateMonth.count ?? 0
  };
};

export const getAttendanceTrend = async () => {
  const { data, error } = await supabase.from('meeting_attendance').select('status,marked_at,meetings(meeting_date)');
  if (error) throw error;
  const buckets = new Map();
  for (const row of data) {
    const key = (row.meetings?.meeting_date || row.marked_at).slice(0, 7);
    if (!buckets.has(key)) buckets.set(key, { present: 0, total: 0 });
    const b = buckets.get(key); b.total++;
    if (row.status === 'Present' || row.status === 'Late') b.present++;
  }
  return [...buckets.keys()].sort().slice(-6).map(k => ({ month: k, pct: Math.round((buckets.get(k).present / buckets.get(k).total) * 100) }));
};

export const getAttendanceBreakdown = async () => {
  const [mRes, pRes] = await Promise.all([
    supabase.from('meeting_attendance').select('status'),
    supabase.from('project_attendance').select('status')
  ]);
  const counts = { Present: 0, Late: 0, Absent: 0, Excused: 0 };
  for (const r of [...(mRes.data || []), ...(pRes.data || [])]) counts[r.status] = (counts[r.status] ?? 0) + 1;
  return counts;
};

export const getTopAndInactiveMembers = async () => {
  const { data } = await supabase.from('v_member_attendance_summary').select('*');
  const withPct = (data || []).map(r => {
    const total = (r.meetings_total ?? 0) + (r.projects_total ?? 0);
    const attended = (r.meetings_attended ?? 0) + (r.projects_attended ?? 0);
    return { ...r, pct: total ? Math.round((attended / total) * 100) : 0, total };
  });
  const ranked = withPct.filter(r => r.total > 0).sort((a, b) => b.pct - a.pct);
  return { mostActive: ranked.slice(0, 5), inactive: [...ranked].sort((a, b) => a.pct - b.pct).slice(0, 5) };
};
