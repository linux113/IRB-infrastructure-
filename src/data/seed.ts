// INDICATIVE placeholder content used to populate a fresh database.
// Every project is inserted with verified=0 and approximate coordinates; every news item / document is flagged is_sample=1.
// Replace via the admin CMS with company-approved data before launch — nothing here is an official statement.
type Mode = "BOT" | "TOT" | "HAM";
type Status = "Operational" | "Under Construction" | "Upcoming";
interface P { slug: string; name: string; state: string; mode: Mode; status: Status; summary: string; description: string; length_km?: number; lat: number; lng: number; start_lat: number | null; start_lng: number | null; end_lat: number | null; end_lng: number | null; image: string }

const NOTE = " Corridor details, chainage, concession terms and traffic figures are pending verification by the company.";

export const PROJECT_SEED: P[] = [
  { slug: "mumbai-pune-expressway", name: "Mumbai–Pune Expressway", state: "Maharashtra", mode: "BOT", status: "Operational", length_km: 94,
    summary: "India's first access-controlled six-lane expressway connecting Mumbai and Pune.", description: "A high-capacity, access-controlled corridor linking Mumbai and Pune through the Western Ghats." + NOTE,
    lat: 18.8, lng: 73.3, start_lat: 19.03, start_lng: 73.07, end_lat: 18.64, end_lng: 73.77, image: "/images/project-hills.jpg" },
  { slug: "ahmedabad-vadodara-expressway", name: "Ahmedabad–Vadodara Expressway", state: "Gujarat", mode: "BOT", status: "Operational", length_km: 93,
    summary: "A controlled-access expressway connecting Ahmedabad and Vadodara across Gujarat's industrial belt.", description: "Connects two of Gujarat's largest cities with a fast, safe, grade-separated carriageway." + NOTE,
    lat: 22.65, lng: 72.9, start_lat: 23.02, start_lng: 72.58, end_lat: 22.31, end_lng: 73.18, image: "/images/project-plains.jpg" },
  { slug: "hyderabad-outer-ring-road", name: "Hyderabad Outer Ring Road", state: "Telangana", mode: "TOT", status: "Operational",
    summary: "A ring expressway around Hyderabad that eases city traffic and links major radial highways.", description: "An orbital expressway serving Hyderabad and its growth corridors." + NOTE,
    lat: 17.38, lng: 78.45, start_lat: null, start_lng: null, end_lat: null, end_lng: null, image: "/images/project-city.jpg" },
  { slug: "amritsar-pathankot-highway", name: "Amritsar–Pathankot Highway", state: "Punjab", mode: "BOT", status: "Operational",
    summary: "A four-lane highway corridor in northern Punjab connecting Amritsar and Pathankot.", description: "A key north-south link in Punjab." + NOTE,
    lat: 31.9, lng: 75.3, start_lat: 31.63, start_lng: 74.87, end_lat: 32.27, end_lng: 75.65, image: "/images/project-plains.jpg" },
  { slug: "jaipur-deoli-highway", name: "Jaipur–Deoli Highway", state: "Rajasthan", mode: "BOT", status: "Operational",
    summary: "A highway corridor in eastern Rajasthan between Jaipur and Deoli.", description: "A regional connector supporting freight and passenger movement in Rajasthan." + NOTE,
    lat: 26.3, lng: 75.6, start_lat: 26.91, start_lng: 75.79, end_lat: 25.75, end_lng: 75.37, image: "/images/project-plains.jpg" },
  { slug: "surat-dahisar-highway", name: "Surat–Dahisar Highway", state: "Gujarat", mode: "BOT", status: "Operational",
    summary: "A western-corridor highway between Surat and the Mumbai suburbs.", description: "Part of the busy Mumbai–Gujarat trade route." + NOTE,
    lat: 20.4, lng: 72.95, start_lat: 21.17, start_lng: 72.83, end_lat: 19.99, end_lng: 72.86, image: "/images/project-city.jpg" },
  { slug: "talegaon-amravati-highway", name: "Talegaon–Amravati Highway", state: "Maharashtra", mode: "HAM", status: "Operational",
    summary: "A highway section in Vidarbha, Maharashtra, delivered under the Hybrid Annuity Model.", description: "A HAM corridor improving connectivity across eastern Maharashtra." + NOTE,
    lat: 20.85, lng: 78.15, start_lat: 20.75, start_lng: 78.58, end_lat: 20.93, end_lng: 77.75, image: "/images/project-hills.jpg" },
  { slug: "kundapur-surathkal-highway", name: "Kundapur–Surathkal Highway", state: "Karnataka", mode: "HAM", status: "Operational",
    summary: "A coastal-Karnataka highway section between Kundapur and Surathkal.", description: "Coastal corridor serving Udupi and Dakshina Kannada." + NOTE,
    lat: 13.3, lng: 74.75, start_lat: 13.63, start_lng: 74.69, end_lat: 12.99, end_lng: 74.8, image: "/images/project-hills.jpg" },
  { slug: "kaithal-rajasthan-border-highway", name: "Kaithal–Rajasthan Border Highway", state: "Haryana", mode: "TOT", status: "Operational",
    summary: "A Haryana highway section operated under the Toll-Operate-Transfer model.", description: "A TOT section of a long north-western corridor." + NOTE,
    lat: 29.6, lng: 76.0, start_lat: 29.8, start_lng: 76.4, end_lat: 29.2, end_lng: 75.4, image: "/images/project-plains.jpg" },
];

const d = (y: number, m: number, day: number) => Math.floor(Date.UTC(y, m - 1, day) / 1000);
export const NEWS_SEED = [
  { slug: "sample-corridor-milestone", title: "Sample: Corridor operations milestone announced", category: "News", summary: "Placeholder news item showing how a company announcement appears on the site.", body: "This is sample content shown for layout purposes. Replace it through the admin CMS with an approved announcement.", image: "/images/project-plains.jpg", published_at: d(2025, 4, 18) },
  { slug: "sample-press-release-results", title: "Sample: Press release for quarterly results", category: "Press Release", summary: "Placeholder press release demonstrating the Press Releases tab.", body: "This is sample content shown for layout purposes. It is not an official press release.", image: "/images/hq-building.jpg", published_at: d(2025, 5, 12) },
  { slug: "sample-sustainability-programme", title: "Sample: Community and sustainability programme update", category: "News", summary: "Placeholder story for the sustainability and community theme.", body: "This is sample content shown for layout purposes. Replace with approved material.", image: "/images/sustainability.jpg", published_at: d(2025, 3, 5) },
];

export const DOC_SEED = [
  { title: "Annual Report 2024-25 (sample)", category: "Annual Report", period: "FY 2024-25", original_name: "annual-report-2024-25-sample.pdf" },
  { title: "Quarterly Results Q4 FY25 (sample)", category: "Quarterly Results", period: "Q4 FY25", original_name: "quarterly-results-q4-fy25-sample.pdf" },
  { title: "Corporate Presentation (sample)", category: "Presentation", period: "2025", original_name: "corporate-presentation-sample.pdf" },
];
