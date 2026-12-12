// Strich-Icons des Kontaktbereichs (Lucide-Geometrie aus dem Entwurf).

type P = { size?: number };
const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function WhatsappIcon({ size = 18 }: P) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export function PhoneIcon({ size = 18 }: P) {
  return (
    <svg {...base} width={size} height={size}>
      <path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384" />
    </svg>
  );
}

export function MailSmallIcon({ size = 18 }: P) {
  return (
    <svg {...base} width={size} height={size}>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

/** Icons der Themen-Kacheln, Schlüssel siehe TOPIC_ICONS. */
export function TopicIcon({ name }: { name: string }) {
  const p = { ...base, width: 22, height: 22 };
  switch (name) {
    case "calendar":
      return (
        <svg {...p}>
          <path d="M8 2v4M16 2v4" />
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
          <path d="m9 16 2 2 4-4" />
        </svg>
      );
    case "mic":
      return (
        <svg {...p}>
          <rect width="6" height="11" x="9" y="2" rx="3" />
          <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
          <path d="M12 18v4" />
        </svg>
      );
    case "camera":
      return (
        <svg {...p}>
          <path d="m16 13 5.2 3.1a.5.5 0 0 0 .8-.4V8.3a.5.5 0 0 0-.8-.4L16 11" />
          <rect width="14" height="12" x="2" y="6" rx="2" />
        </svg>
      );
    case "graduation":
      return (
        <svg {...p}>
          <path d="M22 10 12 5 2 10l10 5 10-5Z" />
          <path d="M6 12v5c3 2 9 2 12 0v-5" />
        </svg>
      );
    case "dots":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="10" />
          <path d="M8 12h.01M12 12h.01M16 12h.01" />
        </svg>
      );
    default:
      return (
        <svg {...p}>
          <path d="M3 21h18" />
          <path d="M5 21V7l8-4v18" />
          <path d="M19 21V11l-6-4" />
          <path d="M9 9h.01M9 13h.01M9 17h.01" />
        </svg>
      );
  }
}
