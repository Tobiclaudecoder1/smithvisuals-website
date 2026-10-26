// Icons des Chat-Assistenten — eigene SVGs, eine Strichstärke (1.5), 24er-Raster.
type IconProps = { className?: string };

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
  "aria-hidden": true,
};

export function ChatIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 5h16v11H10l-4 3.5V16H4z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function SendIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function PhoneIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8.5 4H5v3c0 7 5 12 12 12h3v-3.5l-4-1.5-2 2c-2.5-1-4.5-3-5.5-5.5l2-2z" />
    </svg>
  );
}

export function WhatsappIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 19l1-3.6A7.5 7.5 0 1 1 9 18.3z" />
      <path d="M9.5 9c.3 2.3 2.2 4.3 4.5 4.8l1-1.3" />
    </svg>
  );
}

export function MailIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 6h16v12H4z" />
      <path d="M4 7l8 6 8-6" />
    </svg>
  );
}

export function ArrowIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 12h13M13 7l5 5-5 5" />
    </svg>
  );
}
