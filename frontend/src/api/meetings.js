import { supabase } from './supabaseClient';

export const listMeetings = async (type = null) => {
  let q = supabase.from('meetings').select('*').order('meeting_date', { ascending: false });
  if (type) q = q.eq('type', type);
  const { data, error } = await q;
  if (error) throw error;
  return data;
};
export const createMeeting = async (payload, userId) => {
  const { data, error } = await supabase.from('meetings').insert({ ...payload, created_by: userId }).select().single();
  if (error) throw error;
  return data;
};
export const deleteMeeting = async (id) => {
  const { error } = await supabase.from('meetings').delete().eq('id', id);
  if (error) throw error;
};
export const getMeetingRoster = async (meetingId) => {
  const [mRes, aRes] = await Promise.all([
    supabase.from('members').select('id,member_code,full_name,photo_url').eq('status', 'Active').order('member_code'),
    supabase.from('meeting_attendance').select('*').eq('meeting_id', meetingId)
  ]);
  if (mRes.error) throw mRes.error;
  const map = new Map((aRes.data || []).map(r => [r.member_id, r]));
  return mRes.data.map(m => ({ member: m, attendanceId: map.get(m.id)?.id ?? null, status: map.get(m.id)?.status ?? null }));
};
export const markMeetingAttendance = async (meetingId, memberId, status, userId) => {
  const { data, error } = await supabase.from('meeting_attendance')
    .upsert({ meeting_id: meetingId, member_id: memberId, status, marked_by: userId, marked_at: new Date().toISOString() }, { onConflict: 'meeting_id,member_id' })
    .select().single();
  if (error) throw error;
  return data;
};
export const listMeetingMinutes = async (meetingId) => {
  const { data, error } = await supabase.from('meeting_minutes').select('*,profiles(full_name)').eq('meeting_id', meetingId).order('uploaded_at', { ascending: false });
  if (error) throw error;
  return data;
};
export const uploadMeetingMinutes = async (meetingId, file, userId) => {
  const path = `meeting-minutes/${meetingId}/${Date.now()}_${file.name}`;
  const { error: upErr } = await supabase.storage.from('minutes').upload(path, file);
  if (upErr) throw upErr;
  const { data: { publicUrl } } = supabase.storage.from('minutes').getPublicUrl(path);
  const { data, error } = await supabase.from('meeting_minutes').insert({
    meeting_id: meetingId, file_name: file.name, file_url: publicUrl,
    file_size_kb: Math.round(file.size / 1024), uploaded_by: userId
  }).select().single();
  if (error) throw error;
  return data;
};
