import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Images are pre-compressed WebP in public/images; Vercel's optimiser quota
    // is exhausted (402 on uncached sizes), so serve them as static files.
    unoptimized: true,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // long-lived caching for files whose names change with their content; a day for the rest of /dist
      { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/dist/:dir(fonts|products|icons)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/dist/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
  // The website is the static site in public/ (built by site-build/); "/" serves its home page.
  async rewrites() {
    return [{ source: "/", destination: "/en.html" }];
  },
  // Old addresses from the previous site go to the matching new page.
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/en", destination: "/", permanent: true },
      { source: "/about", destination: "/en/about-us.html", permanent: true },
      { source: "/about.html", destination: "/en/about-us.html", permanent: true },
      { source: "/company", destination: "/en/about-us.html", permanent: true },
      { source: "/company/directors", destination: "/en/about-us/our-directors.html", permanent: true },
      { source: "/company/directors/:slug(oliver-alinaitwe|micah-bamutura)", destination: "/en/about-us/our-directors/:slug.html", permanent: true },
      { source: "/company/:path*", destination: "/en/about-us.html", permanent: true },
      { source: "/contact", destination: "/en/contact.html", permanent: true },
      { source: "/contact.html", destination: "/en/contact.html", permanent: true },
      { source: "/get-a-quote", destination: "/en/contact.html", permanent: true },
      { source: "/quote", destination: "/en/contact.html", permanent: true },
      { source: "/buyers/request-a-quote", destination: "/en/contact.html", permanent: true },
      { source: "/privacy", destination: "/en/privacy.html", permanent: true },
      { source: "/cookies", destination: "/en/privacy.html", permanent: true },
      { source: "/terms", destination: "/en/privacy.html", permanent: true },
      { source: "/sourcing", destination: "/en/sourcing.html", permanent: true },
      { source: "/sourcing.html", destination: "/en/sourcing.html", permanent: true },
      { source: "/sourcing/:path*", destination: "/en/sourcing/sourcing-in-uganda.html", permanent: true },
      { source: "/origins", destination: "/en/sourcing/sourcing-in-uganda.html", permanent: true },
      { source: "/quality", destination: "/en/sourcing/quality-and-inspection.html", permanent: true },
      { source: "/quality/:path*", destination: "/en/sourcing/quality-and-inspection.html", permanent: true },
      { source: "/services", destination: "/en/import-and-export.html", permanent: true },
      { source: "/export-import", destination: "/en/import-and-export.html", permanent: true },
      { source: "/export-import.html", destination: "/en/import-and-export.html", permanent: true },
      { source: "/logistics", destination: "/en/import-and-export/logistics-and-freight.html", permanent: true },
      { source: "/logistics/:path*", destination: "/en/import-and-export/logistics-and-freight.html", permanent: true },
      { source: "/buyers", destination: "/en/import-and-export/who-we-supply.html", permanent: true },
      { source: "/buyers/:path*", destination: "/en/import-and-export/who-we-supply.html", permanent: true },
      { source: "/industries", destination: "/en/import-and-export/who-we-supply.html", permanent: true },
      { source: "/sustainability", destination: "/en/why-choose-us/growers-and-partners.html", permanent: true },
      { source: "/insights", destination: "/", permanent: true },
      { source: "/insights/:path*", destination: "/", permanent: true },
      { source: "/resources", destination: "/", permanent: true },
      { source: "/resources/:path*", destination: "/", permanent: true },
      { source: "/products", destination: "/en/range.html", permanent: true },
      { source: "/products/fruits", destination: "/en/range/fresh-fruits.html", permanent: true },
      { source: "/products/fruits/:path*", destination: "/en/range/fresh-fruits.html", permanent: true },
      { source: "/products/vegetables", destination: "/en/range/fresh-vegetables.html", permanent: true },
      { source: "/products/vegetables/:path*", destination: "/en/range/fresh-vegetables.html", permanent: true },
      { source: "/products/roots-tubers", destination: "/en/range/roots-and-tubers.html", permanent: true },
      { source: "/products/roots-tubers/:path*", destination: "/en/range/roots-and-tubers.html", permanent: true },
      { source: "/products/herbs-spices", destination: "/en/range/herbs-and-spices.html", permanent: true },
      { source: "/products/herbs-spices/:path*", destination: "/en/range/herbs-and-spices.html", permanent: true },
      { source: "/products/coffee", destination: "/en/range/coffee.html", permanent: true },
      { source: "/products/coffee/:path*", destination: "/en/range/coffee.html", permanent: true },
      { source: "/products/cocoa", destination: "/en/range/cocoa.html", permanent: true },
      { source: "/products/cocoa/:path*", destination: "/en/range/cocoa.html", permanent: true },
      { source: "/products/oilseeds", destination: "/en/range/oilseeds.html", permanent: true },
      { source: "/products/oilseeds/:path*", destination: "/en/range/oilseeds.html", permanent: true },
      { source: "/products/grains-pulses", destination: "/en/range/grains-and-cereals.html", permanent: true },
      { source: "/products/grains-pulses/:path*", destination: "/en/range/grains-and-cereals.html", permanent: true },
      { source: "/products/nuts", destination: "/en/range/nuts.html", permanent: true },
      { source: "/products/nuts/:path*", destination: "/en/range/nuts.html", permanent: true },
      { source: "/products/dried-products", destination: "/en/range/dried-fruits.html", permanent: true },
      { source: "/products/dried-products/:path*", destination: "/en/range/dried-fruits.html", permanent: true },
      { source: "/products/avocados", destination: "/en/range/fresh-fruits.html", permanent: true },
      { source: "/products/fresh-fruits", destination: "/en/range/fresh-fruits.html", permanent: true },
      { source: "/products/vegetables-roots", destination: "/en/range/roots-and-tubers.html", permanent: true },
      { source: "/products/oilseeds-nuts", destination: "/en/range/oilseeds.html", permanent: true },
      { source: "/products/dried-processed", destination: "/en/range/dried-fruits.html", permanent: true },
      { source: "/products/grains", destination: "/en/range/grains-and-cereals.html", permanent: true },
      { source: "/products/other-produce", destination: "/en/range/herbs-and-spices.html", permanent: true },
      { source: "/products/:slug.html", destination: "/en/range.html", permanent: true },
      { source: "/products/:path*", destination: "/en/range.html", permanent: true },
    ];
  },
};

export default nextConfig;
