import { supabase } from './supabaseClient';

export const listProjects = async () => {
  const { data, error } = await supabase
    .from('projects')
    .select(`
      *,
      chairperson:chairperson_id ( full_name ),
      secretary:secretary_id     ( full_name ),
      treasurer:treasurer_id     ( full_name )
    `)
    .order('project_date', { ascending: false });
  if (error) throw error;
  return data;
};

export const createProject = async (payload, userId) => {
  const { data, error } = await supabase
    .from('projects')
    .insert({ ...payload, created_by: userId })
    .select().single();
  if (error) throw error;
  return data;
};

export const deleteProject = async (id) => {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw error;
};

export const getProjectRoster = async (projectId) => {
  const [mRes, aRes] = await Promise.all([
    supabase.from('members').select('id,member_code,full_name,photo_url').eq('status','Active').order('member_code'),
    supabase.from('project_attendance').select('*').eq('project_id', projectId)
  ]);
  if (mRes.error) throw mRes.error;
  const map = new Map((aRes.data||[]).map(r => [r.member_id, r]));
  return mRes.data.map(m => ({ member:m, attendanceId:map.get(m.id)?.id??null, status:map.get(m.id)?.status??null }));
};

export const markProjectAttendance = async (projectId, memberId, status, userId) => {
  const { data, error } = await supabase
    .from('project_attendance')
    .upsert(
      { project_id:projectId, member_id:memberId, status, marked_by:userId, marked_at:new Date().toISOString() },
      { onConflict:'project_id,member_id' }
    ).select().single();
  if (error) throw error;
  return data;
};

export const listProjectMinutes = async (projectId) => {
  const { data, error } = await supabase
    .from('project_minutes')
    .select('*,profiles(full_name)')
    .eq('project_id', projectId)
    .order('uploaded_at', { ascending:false });
  if (error) throw error;
  return data;
};

export const uploadProjectMinutes = async (projectId, file, userId) => {
  const path = `project-minutes/${projectId}/${Date.now()}_${file.name}`;
  const { error: upErr } = await supabase.storage.from('minutes').upload(path, file);
  if (upErr) throw upErr;
  const { data:{ publicUrl } } = supabase.storage.from('minutes').getPublicUrl(path);
  const { data, error } = await supabase.from('project_minutes').insert({
    project_id:projectId, file_name:file.name, file_url:publicUrl,
    file_size_kb:Math.round(file.size/1024), uploaded_by:userId
  }).select().single();
  if (error) throw error;
  return data;
};
