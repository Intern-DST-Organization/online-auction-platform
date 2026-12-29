export type TemplateType = 'email' | 'invoice_pdf' | 'in_app' | 'legal_doc';

export type TemplateStatus = 'active' | 'draft' | 'inactive';

export interface NotificationTemplateItem {
  id: string;
  code: string;
  name: string;
  templateType: TemplateType;
  triggerEvent: string;
  variablesCount: number;
  content: string;
  status: TemplateStatus;
  updatedBy: string;
  updatedAt: string;
}
