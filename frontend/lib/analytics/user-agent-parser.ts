/**
 * Lightweight user-agent parser — no external dependency.
 * Extracts device type, browser name, and OS name.
 */
export type UserAgentInfo = {
  deviceType: string; // "desktop" | "mobile" | "tablet" | "bot" | "unknown"
  browser: string; // e.g. "Chrome", "Safari", "Firefox"
  os: string; // e.g. "Windows", "macOS", "iOS", "Android", "Linux"
};

const BOT_PATTERNS =
  /bot|crawler|spider|slurp|googlebot|bingbot|yandex|baidu|duckduckbot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot/i;

export function parseUserAgent(ua: string | null): UserAgentInfo {
  if (!ua) return { deviceType: "unknown", browser: "Unknown", os: "Unknown" };

  // Bot detection
  if (BOT_PATTERNS.test(ua)) {
    return { deviceType: "bot", browser: "Bot", os: "Bot" };
  }

  // Device type
  let deviceType = "desktop";
  if (/tablet|ipad/i.test(ua)) {
    deviceType = "tablet";
  } else if (/mobile|iphone|android.*mobile|wpdesktop/i.test(ua)) {
    deviceType = "mobile";
  }

  // Browser detection (order matters — more specific first)
  let browser = "Unknown";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\//i.test(ua) || /opera/i.test(ua)) browser = "Opera";
  else if (/samsungbrowser/i.test(ua)) browser = "Samsung Internet";
  else if (/ucbrowser/i.test(ua)) browser = "UC Browser";
  else if (/brave/i.test(ua)) browser = "Brave";
  else if (/vivaldi/i.test(ua)) browser = "Vivaldi";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/crios/i.test(ua)) browser = "Chrome";
  else if (/chrome|chromium/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = "Safari";
  else if (/msie|trident/i.test(ua)) browser = "Internet Explorer";

  // OS detection
  let os = "Unknown";
  if (/windows/i.test(ua)) os = "Windows";
  else if (/macintosh|mac os x/i.test(ua)) os = "macOS";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/linux/i.test(ua)) os = "Linux";
  else if (/cros/i.test(ua)) os = "Chrome OS";

  return { deviceType, browser, os };
}
