import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";
const requestedDistDir = process.env.KRAVIA_NEXT_DIST_DIR?.trim();
if (requestedDistDir && !/^\.next-[A-Za-z0-9_-]+$/.test(requestedDistDir)) {
  throw new Error("KRAVIA_NEXT_DIST_DIR must use an isolated .next-* directory name");
}
const contentSecurityPolicy = [
  "default-src 'self'",
  "img-src 'self' data: https:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co",
  "frame-src 'self' https://lottie.host",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(requestedDistDir ? { distDir: requestedDistDir } : {}),

  async redirects() {
    return [{ source: "/2027", destination: "/?celebrate=2027", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
        ],
      },
      {
        // Permit precise, user-consented browser geolocation ONLY inside
        // authenticated Office/Finance pages. Public pages remain disabled.
        source: "/office/:path*",
        headers: [
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
      {
        source: "/finance/:path*",
        headers: [
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
        ],
      },
      {
        // Do not let a prior login form survive release changes in browser/CDN.
        source: "/office/login",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
          { key: "X-KRAVIA-Office-Login-Release", value: "2026-11-12-login-refresh" },
        ],
      },
      {
        source: "/finance/login",
        headers: [
          { key: "Cache-Control", value: "private, no-store, max-age=0, must-revalidate" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
      {
        source: "/api/office-auth/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
    ];
  },
};

export default nextConfig;
