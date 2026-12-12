// Single source of truth for site-wide public details.
// NOTE: contact details below are taken from the supplied storyboard — confirm with the company.
export const SITE = {
  name: "IRB Infrastructure Developers Limited",
  short: "IRB",
  tagline: "Engineering India's Tomorrow",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@irb.co.in",
  phone: "+91 22 2657 5000",
  address: ["Plot No. C-4, G Block,", "Bandra Kurla Complex,", "Mumbai – 400051, India"],
  officialSite: "https://www.irb.co.in/",
  officeLatLng: { lat: 19.0669, lng: 72.8691 }, // BKC, Mumbai (approximate)
  nse: "IRB", bse: "532947",
  social: [
    { label: "LinkedIn", href: "https://www.linkedin.com/search/results/companies/?keywords=IRB%20Infrastructure%20Developers" },
    { label: "YouTube", href: "https://www.youtube.com/results?search_query=IRB+Infrastructure+Developers" },
    { label: "X", href: "https://x.com/search?q=IRB%20Infrastructure" },
    { label: "Facebook", href: "https://www.facebook.com/search/pages?q=IRB%20Infrastructure%20Developers" },
    { label: "Instagram", href: "https://www.instagram.com/explore/tags/irbinfrastructure/" },
  ],
};

export const NAV = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Projects", href: "/projects" },
  { label: "Investors", href: "/investors" },
  { label: "Sustainability", href: "/sustainability" },
  { label: "Media", href: "/media" },
  { label: "Careers", href: "/careers" },
  { label: "Contact", href: "/contact" },
];

export const PAGES = [
  ...NAV.map((n) => ({ ...n, keywords: n.label.toLowerCase() })),
  { label: "Interactive India Map", href: "/map", keywords: "map presence states india" },
  { label: "Corporate Governance", href: "/investors?tab=governance", keywords: "governance policies board" },
  { label: "Annual Reports", href: "/investors", keywords: "annual report results quarterly presentation shareholding" },
];
