import type {
  ContactFieldDefinition,
  ContactMessageAttachment,
  ContactRequestStatus,
  FormEmailSettings,
} from "./types";

const ALLOWED_FIELD_TYPES = new Set([
  "text", "email", "phone", "number", "textarea",
  "select", "radio", "checkbox", "range", "date", "image", "label", "step_break",
]);
const ALLOWED_STATUSES = new Set(["open", "in_progress", "answered", "closed"]);

export function normalizeContactFormKey(input: string) {
  return input.trim().toLowerCase().replace(/\s+/g, "-");
}

/**
 * The only email address a session may use to claim guest tickets
 * (`contact_requests.customer_email` match), or null.
 *
 * An *unverified* session email proves nothing — sign-up neither requires nor
 * can enforce verification here (`requireEmailVerification:false`, SMTP
 * optional), so registering victim@example.com would otherwise hand over their
 * whole ticket history. Hence: verified addresses only.
 *
 * THIS IS NOT THE PATH A GUEST USES TO GET THEIR TICKET BACK.
 * With the shipped `ENABLE_SMTP=false` nobody can ever become verified, so this
 * function correctly returns null for every user and would strand every guest
 * ticket. The usable path is ownership by `user_id`, established either at
 * submission time (submitter was signed in) or afterwards by presenting the
 * capability token from lib/contact/claim.ts — read that file for the full
 * reasoning. What remains here is the bonus path for deployments that DO run
 * SMTP: a verified owner sees guest tickets addressed to them without needing
 * the link. It must never be widened to unverified addresses to "fix" anything.
 */
export function ticketClaimEmail(
  user: { email?: string | null; emailVerified?: boolean | null } | null | undefined,
): string | null {
  if (!user?.emailVerified) return null;
  const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
  return email || null;
}

export function normalizeFields(input: unknown): ContactFieldDefinition[] {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((entry): ContactFieldDefinition | null => {
      if (!entry || typeof entry !== "object") {
        return null;
      }

      const raw = entry as Record<string, unknown>;
      const key =
        typeof raw.key === "string"
          ? raw.key.trim().toLowerCase().replace(/\s+/g, "_")
          : "";
      const label = typeof raw.label === "string" ? raw.label.trim() : "";
      const type = typeof raw.type === "string" ? raw.type.trim() : "text";

      if (!key || !label || !ALLOWED_FIELD_TYPES.has(type)) {
        return null;
      }

      const options = Array.isArray(raw.options)
        ? raw.options
            .filter((option): option is string => typeof option === "string")
            .map((option) => option.trim())
            .filter(Boolean)
        : undefined;

      return {
        key,
        label,
        type: type as ContactFieldDefinition["type"],
        required: Boolean(raw.required),
        placeholder:
          typeof raw.placeholder === "string" && raw.placeholder.trim()
            ? raw.placeholder.trim()
            : undefined,
        helpText:
          typeof raw.helpText === "string" && raw.helpText.trim()
            ? raw.helpText.trim()
            : undefined,
        options: options && options.length > 0 ? options : undefined,
      };
    })
    .filter((field): field is ContactFieldDefinition => Boolean(field));
}

export function normalizeStatus(input: unknown): ContactRequestStatus | null {
  if (typeof input !== "string") {
    return null;
  }

  const status = input.trim().toLowerCase();
  if (!ALLOWED_STATUSES.has(status)) {
    return null;
  }

  return status as ContactRequestStatus;
}

export function normalizeMessageAttachments(input: unknown): ContactMessageAttachment[] {
  if (!Array.isArray(input)) {
    return [];
  }

  return input
    .map((entry) => {
      if (!entry || typeof entry !== "object") {
        return null;
      }

      const raw = entry as Record<string, unknown>;
      const bucket = typeof raw.bucket === "string" ? raw.bucket.trim() : "";
      const path = typeof raw.path === "string" ? raw.path.trim() : "";
      const publicUrl = typeof raw.publicUrl === "string" ? raw.publicUrl.trim() : "";
      const fileName = typeof raw.fileName === "string" ? raw.fileName.trim() : "";
      const mimeType = typeof raw.mimeType === "string" ? raw.mimeType.trim() : "";
      const size = typeof raw.size === "number" ? raw.size : Number(raw.size ?? 0);

      if (
        !bucket ||
        !path ||
        !publicUrl ||
        !fileName ||
        !mimeType ||
        !Number.isFinite(size) ||
        size <= 0
      ) {
        return null;
      }

      return {
        bucket,
        path,
        publicUrl,
        fileName,
        mimeType,
        size,
      } satisfies ContactMessageAttachment;
    })
    .filter((attachment): attachment is ContactMessageAttachment => Boolean(attachment));
}

/** Parse a raw email_settings JSONB value into a typed object */
export function parseEmailSettings(raw: unknown): FormEmailSettings | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const v = raw as Record<string, unknown>;
  return {
    sendCustomerConfirmation: v.sendCustomerConfirmation !== false,
    customerEmailField: typeof v.customerEmailField === "string" ? v.customerEmailField : "email",
    useAuthEmail: v.useAuthEmail !== false,
    sendAdminNotification: v.sendAdminNotification !== false,
    adminSubjectPrefix: typeof v.adminSubjectPrefix === "string" ? v.adminSubjectPrefix : "NEUE NACHRICHT",
    adminCc: typeof v.adminCc === "string" ? v.adminCc : "",
    adminBcc: typeof v.adminBcc === "string" ? v.adminBcc : "",
    sendReplyToCustomer: v.sendReplyToCustomer !== false,
    sendReplyCopyToAdmin: v.sendReplyCopyToAdmin !== false,
  };
}

/** Split comma-separated email string into trimmed, non-empty addresses */
export function splitEmails(value: string): string[] {
  return value
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 0 && e.includes("@"));
}
