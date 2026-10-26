export type QrErrorCorrection = "L" | "M" | "Q" | "H";

export const QR_ERROR_CORRECTION_LEVELS: QrErrorCorrection[] = ["L", "M", "Q", "H"];

export const QR_ERROR_CORRECTION_LABELS: Record<QrErrorCorrection, string> = {
  L: "Niedrig (~7 %)",
  M: "Mittel (~15 %)",
  Q: "Hoch (~25 %)",
  H: "Maximal (~30 %)",
};

export type QrCodeRow = {
  id: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  slug: string;
  title: string;
  description: string | null;
  campaign: string | null;
  target_url: string;
  is_active: boolean;
  fg_color: string;
  bg_color: string;
  margin: number;
  error_correction: QrErrorCorrection;
};

/** A qr_codes row augmented with its aggregated scan count. */
export type QrCodeWithStats = QrCodeRow & {
  scan_count: number;
  last_scanned_at: string | null;
};

export type QrScanRow = {
  id: string;
  qr_code_id: string;
  scanned_at: string;
  user_agent: string | null;
  referrer_url: string | null;
  referrer_host: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
};

/** Fields a user may set when creating a QR code. */
export type QrCodeCreateInput = {
  title: string;
  target_url: string;
  slug?: string;
  description?: string | null;
  campaign?: string | null;
  is_active?: boolean;
  fg_color?: string;
  bg_color?: string;
  margin?: number;
  error_correction?: QrErrorCorrection;
};

/** Fields a user may edit on an existing QR code. */
export type QrCodeUpdateInput = Partial<QrCodeCreateInput>;
