// Without a back end the site runs as a demo on made-up data (src/demo).
const demo = !process.env.API_INTERNAL_URL;
const backend = process.env.API_INTERNAL_URL || "http://127.0.0.1:3001";
export default {async headers(){return [{source:'/story/:path*',headers:[{key:'Content-Security-Policy',value:"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'"},{key:'Cache-Control',value:'public, max-age=3600'}]},{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'same-origin'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}]}]}, env: { NEXT_PUBLIC_DEMO: demo ? "1" : "" }, poweredByHeader: false, reactStrictMode: true, experimental: { cpus: 1 },
  images: {
    localPatterns: ["/art/**", "/favicon.png", "/favicon.svg", "/srcpc-logo.png"].map(pathname => ({ pathname, search: "" })),
  },
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [{ source: "/:path((?!(?:api/)?admin(?:/|$)).+)/", destination: "/:path", permanent: true }];
  },
  async rewrites() {
    if (demo) return [];
    return [
      { source: "/api/admin/:path*/", destination: backend + "/api/admin/:path*/" },
      ...["/api/:path*", "/__admin/:path*", "/assets/:path*", "/django-static/:path*", "/problems.json", "/healthz"].map((source) => ({ source, destination: backend + source })),
    ];
} };
