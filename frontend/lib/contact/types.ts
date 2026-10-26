export type ContactFieldType =
  | "text"
  | "email"
  | "textarea"
  | "select"
  | "radio"
  | "checkbox"
  | "range"
  | "date"
  | "phone"
  | "number"
  | "image"
  | "label"
  | "step_break";

export type ContactFieldDefinition = {
  key: string;
  label: string;
  type: ContactFieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  helpText?: string;
  /** For range / number fields */
  min?: number;
  max?: number;
  step?: number;
};

/** Per-form email notification settings. Global fallback stored in system_settings key "email_notifications". */
export type FormEmailSettings = {
  /** Send confirmation email to the customer after form submit. Default: true */
  sendCustomerConfirmation: boolean;
  /** Form field key that contains the customer email (must be type "email"). Default: "email" */
  customerEmailField: string;
  /** Also use the logged-in user's email if no email field value? Default: true */
  useAuthEmail: boolean;
  /** Send admin notification on new submission. Default: true */
  sendAdminNotification: boolean;
  /** Subject prefix for admin notification emails. Default: "NEUE NACHRICHT" */
  adminSubjectPrefix: string;
  /** Extra CC addresses for admin notification (comma-separated). Default: "" */
  adminCc: string;
  /** Extra BCC addresses for admin notification (comma-separated). Default: "" */
  adminBcc: string;
  /** Send email to customer when admin replies. Default: true */
  sendReplyToCustomer: boolean;
  /** Send copy to admin SMTP email when reply is sent. Default: true */
  sendReplyCopyToAdmin: boolean;
};

export const DEFAULT_EMAIL_SETTINGS: FormEmailSettings = {
  sendCustomerConfirmation: true,
  customerEmailField: "email",
  useAuthEmail: true,
  sendAdminNotification: true,
  adminSubjectPrefix: "NEUE NACHRICHT",
  adminCc: "",
  adminBcc: "",
  sendReplyToCustomer: true,
  sendReplyCopyToAdmin: true,
};

export type ContactFormTemplate = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  submit_label: string;
  success_message: string;
  fields: ContactFieldDefinition[];
  is_active: boolean;
  sort_order: number;
  email_settings: FormEmailSettings | null;
};

export type ContactRequestStatus =
  | "open"
  | "in_progress"
  | "answered"
  | "closed";

export type ContactMessageAttachment = {
  bucket: string;
  path: string;
  publicUrl: string;
  fileName: string;
  mimeType: string;
  size: number;
};

export type ContactRequestRow = {
  id: number;
  request_id: string;
  form_template_id: number | null;
  form_key: string;
  user_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  subject: string | null;
  status: ContactRequestStatus;
  payload: Record<string, unknown>;
  last_message_at: string;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
};

export type ContactRequestMessageRow = {
  id: number;
  request_row_id: number;
  sender_type: "user" | "admin" | "system";
  sender_user_id: string | null;
  message: string;
  is_internal: boolean;
  meta: Record<string, unknown>;
  created_at: string;
};

export const CONTACT_STATUS_LABELS: Record<ContactRequestStatus, string> = {
  open: "Open",
  in_progress: "In Bearbeitung",
  answered: "Beantwortet",
  closed: "Geschlossen",
};
