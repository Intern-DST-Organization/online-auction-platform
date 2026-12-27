import { createClient } from '@/lib/supabase/server';
import type { NotificationTemplateItem } from './types';

interface RawTemplateRow {
  id: string;
  code: string;
  name: string;
  template_type: NotificationTemplateItem['templateType'];
  trigger_event: string;
  variables_count: number;
  content: string;
  status: NotificationTemplateItem['status'];
  updated_by: string;
  updated_at: string;
}

export async function getAdminTemplates(): Promise<NotificationTemplateItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('notification_templates')
    .select(
      'id, code, name, template_type, trigger_event, variables_count, content, status, updated_by, updated_at',
    )
    .order('updated_at', { ascending: false });

  if (error || !data) {
    return [];
  }

  return (data as unknown as RawTemplateRow[]).map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    templateType: row.template_type,
    triggerEvent: row.trigger_event,
    variablesCount: row.variables_count,
    content: row.content,
    status: row.status,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  }));
}

export async function getAdminTemplateById(
  id: string,
): Promise<NotificationTemplateItem | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('notification_templates')
    .select(
      'id, code, name, template_type, trigger_event, variables_count, content, status, updated_by, updated_at',
    )
    .eq('id', id)
    .maybeSingle<RawTemplateRow>();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    code: data.code,
    name: data.name,
    templateType: data.template_type,
    triggerEvent: data.trigger_event,
    variablesCount: data.variables_count,
    content: data.content,
    status: data.status,
    updatedBy: data.updated_by,
    updatedAt: data.updated_at,
  };
}
