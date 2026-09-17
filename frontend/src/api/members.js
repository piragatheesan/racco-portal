import { supabase } from './supabaseClient';

export const listMembers = async () => {
  const { data, error } = await supabase.from('members').select('*').order('member_code');
  if (error) throw error;
  return data;
};
export const getMember = async (id) => {
  const { data, error } = await supabase.from('members').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
};
export const createMember = async (payload) => {
  const { data, error } = await supabase.from('members').insert(payload).select().single();
  if (error) throw error;
  return data;
};
export const updateMember = async (id, payload) => {
  const { data, error } = await supabase.from('members').update(payload).eq('id', id).select().single();
  if (error) throw error;
  return data;
};
export const deleteMember = async (id) => {
  const { error } = await supabase.from('members').delete().eq('id', id);
  if (error) throw error;
};
export const getMemberAttendanceSummary = async () => {
  const { data, error } = await supabase.from('v_member_attendance_summary').select('*');
  if (error) throw error;
  return data;
};
export const getMemberFullProfile = async (memberId) => {
  const [mRes, maRes, paRes] = await Promise.all([
    supabase.from('members').select('*').eq('id', memberId).single(),
    supabase.from('meeting_attendance').select('id,status,marked_at,meetings(id,type,name,meeting_date,venue)').eq('member_id', memberId).order('marked_at', { ascending: false }),
    supabase.from('project_attendance').select('id,status,marked_at,projects(id,name,project_date,venue,committee)').eq('member_id', memberId).order('marked_at', { ascending: false })
  ]);
  if (mRes.error) throw mRes.error;
  return { member: mRes.data, meetingAttendance: maRes.data || [], projectAttendance: paRes.data || [] };
};
