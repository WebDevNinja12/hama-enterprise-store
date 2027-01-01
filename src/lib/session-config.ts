/** Central session / cookie policy for HAMA store */

export const SESSION = {
  /** Admin idle — 5 minutes of inactivity */
  ADMIN_IDLE_MS: 5 * 60 * 1000,
  /** Customer idle timeout — 15 minutes */
  CUSTOMER_IDLE_MS: 15 * 60 * 1000,
  /** First-time / anonymous visitor cookie */
  VISITOR_MAX_AGE_SEC: 60 * 60,
  /**
   * Absolute max JWT lifetime (cookie maxAge).
   * Idle timeout still ends the session earlier.
   * 8 hours absolute matches security baseline; idle is the real protection.
   */
  JWT_MAX_AGE_SEC: 8 * 60 * 60,
  /** Update lastActive at most this often */
  ACTIVITY_TOUCH_MS: 30 * 1000,
  /**
   * Max concurrent admin devices.
   * Unlimited in practice (no lockout). Kept for display only.
   */
  MAX_ADMIN_DEVICES: 999999,
} as const;

export const COOKIE_NAMES = {
  CUSTOMER_SESSION: "__Secure-hama.customer",
  ADMIN_SESSION: "__Secure-hama.admin",
  CUSTOMER_SESSION_DEV: "hama.customer",
  ADMIN_SESSION_DEV: "hama.admin",
  VISITOR: "__Secure-hama.visitor",
  VISITOR_DEV: "hama.visitor",
  CSRF: "__Host-hama.csrf",
  CSRF_DEV: "hama.csrf",
  CART_ID: "__Secure-hama.cart",
  CART_ID_DEV: "hama.cart",
} as const;

export const COOKIE_BASE = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

export const ALLOWED_BOTS =
  /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|applebot|facebookexternalhit|twitterbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest|redditbot|applebot|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot/i;

export const BAD_BOTS =
  /scrapy|curl\/|wget|python-requests|libwww|httpclient|java\/|go-http|php\/|nikto|sqlmap|nmap|masscan|zgrab/i;

export const OPAY_PATH = /^\/api\/(webhooks?\/)?opay/i;
export const PAYSTACK_PATH = /^\/api\/(webhooks?\/)?paystack/i;

export function isProduction() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
}

export function customerCookieName() {
  return isProduction()
    ? COOKIE_NAMES.CUSTOMER_SESSION
    : COOKIE_NAMES.CUSTOMER_SESSION_DEV;
}

export function adminCookieName() {
  return isProduction()
    ? COOKIE_NAMES.ADMIN_SESSION
    : COOKIE_NAMES.ADMIN_SESSION_DEV;
}

export function visitorCookieName() {
  return isProduction() ? COOKIE_NAMES.VISITOR : COOKIE_NAMES.VISITOR_DEV;
}

export function csrfCookieName() {
  return isProduction() ? COOKIE_NAMES.CSRF : COOKIE_NAMES.CSRF_DEV;
}

export function cartCookieName() {
  return isProduction() ? COOKIE_NAMES.CART_ID : COOKIE_NAMES.CART_ID_DEV;
}
