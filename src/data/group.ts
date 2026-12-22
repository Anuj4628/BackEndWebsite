/**
 * Single source of truth for Modi Group heritage, Our Story copy, verified badges,
 * timeline entities, leadership perspectives, and consistent facility/group metadata.
 *
 * Used by /about, /contact, Footer, /vendor-registration, Organization JSON-LD (__root.tsx), and llms.txt.
 */

/**
 * Configurable founding year for Trishul Metals & Alloys on the Group Heritage timeline.
 * Keep as "Today" until Govind Modi confirms the founding year in writing.
 */
export const TRISHUL_FOUNDING_YEAR = "Today";

export interface GroupCompanyItem {
  id: string;
  year: string;
  name: string;
  tagline?: string;
  description: string;
  contactDescription: string;
  email: string;
  logo: string;
  logoAlt: string;
  isCurrent?: boolean;
  currentTag?: string;
  href?: string;
  linkLabel?: string;
}

export interface LeadershipPerspectiveItem {
  id: string;
  name: string;
  title: string;
  initials: string;
  /** Only populate with an approved client portrait image once provided in writing. */
  portraitSrc?: string | undefined;
  portraitAlt: string;
  quote: string;
}

export interface StoryCertificationBadge {
  label: string;
  to: "/quality";
  hash: string;
}

export const modiGroupParent = {
  name: "Modi Group of Industries",
  tagline: "Manufacturing • Sourcing • Procurement Solutions",
  excellenceLine:
    "3 Decades of Metallurgy Industrial Excellence in Global Sourcing & Manufacturing.",
  warehouseName: "Kalamboli Warehouse Complex (KWC)",
  portName: "JNPA (Nhava Sheva)",
  founder: {
    name: "Ramesh Modi",
    jobTitle: "Group Founder & Principal",
    fullTitle: "Group Founder & Principal, Modi Group of Industries",
    phone: "+91 98333 58382",
    phoneHref: "tel:+919833358382",
    email: "alloyaageproduct@gmail.com",
  },
  trishulFounder: {
    name: "Govind Modi",
    jobTitle: "Founder & Head of Sales & Business Development",
    fullTitle: "Founder & Head of Sales & Business Development, Trishul Metals & Alloys",
  },
  vendorPackLabels: {
    groupFounderLabel: "Group Founder & Principal (Modi Group)",
    trishulFounderLabel: "Founder",
  },
} as const;

export const ourStoryCopy = {
  eyebrow: "OUR STORY",
  title: "Three decades of metallurgy, built for global digital procurement",
  lead: "Connecting 35+ years of Modi Group manufacturing and alloy expertise with the speed of a modern digital supply chain.",
  paragraphs: [
    'The story of Trishul Metals & Alloys begins in Mumbai in 1990, when Group Founder & Principal Ramesh Modi established Alloyaage Products, "The Art of Alloying Metals", with one aim: to be a reliable raw-material and manufacturing backbone for India\'s industrial growth. Over the next three decades the Modi Group of Industries earned the trust of Indian manufacturers through strict metallurgical standards, hands-on sourcing and long-term partnerships, and grew alongside India\'s infrastructure and manufacturing ambitions.',
    "Trishul Metals & Alloys was founded by Govind Modi to take that heritage to the global stage. While studying Global Business Management in Toronto and qualifying as a CIFFA-certified freight forwarder, Govind saw a clear gap: EPC contractors and OEMs around the world need certified specialty alloys from India, but traditional metal trading often lacks digital transparency, audit-ready documents and precise export logistics.",
    "Today Trishul works from its corporate office on Durgadevi Street, Mumbai, and its ready-stock warehouse in Kalamboli, Navi Mumbai, close to the Mumbai–Pune Expressway and JNPA (Nhava Sheva) port. Buyers in India and overseas source nickel alloys, duplex, stainless and carbon steel from us with confidence, with every supply backed by EN 10204 3.1 mill test certificates.",
  ],
  warehousePhotoAlt:
    "Kalamboli Warehouse Complex (KWC), Navi Mumbai — racked pipe and tube inventory held ready for global export despatch",
  warehouseCaption:
    "Ready-stock warehouse at Kalamboli Warehouse Complex (KWC), Navi Mumbai — strategically near the Mumbai–Pune Expressway and JNPA (Nhava Sheva).",
} as const;

/**
 * Only verified credentials with proof on /quality and public/certificates/ appear here.
 * ISO 14001:2015 and D-U-N-S® remain omitted until certificates / numbers are supplied in writing.
 * CIFFA badge keeps existing verified website wording ("CIFFA-trained export desk") until the
 * original certificate wording is confirmed against client proof.
 */
export const ourStoryBadges: readonly StoryCertificationBadge[] = [
  { label: "ISO 9001:2015", to: "/quality", hash: "iso-9001" },
  { label: "D-U-N-S® 772199552", to: "/quality", hash: "duns-certificate" },
  { label: "MSME (Udyam)", to: "/quality", hash: "udyam-registration" },
  { label: "DPIIT Startup India", to: "/quality", hash: "dpiit-recognition" },
  { label: "IEC (DGFT)", to: "/quality", hash: "iec-code" },
  { label: "GST registered", to: "/quality", hash: "gst-certificate" },
  { label: "CIFFA freight forwarding certificate (Govind Modi)", to: "/quality", hash: "ciffa-certificate" },
];

export const groupTimelineHeader = {
  eyebrow: "GROUP HERITAGE",
  title: "Four companies, one metallurgical lineage",
} as const;

export const groupCompaniesTimeline: readonly GroupCompanyItem[] = [
  {
    id: "alloyaage-products",
    year: "1990",
    name: "Alloyaage Products",
    tagline: "The Art of Alloying Metals",
    description:
      "Founded to supply high-grade alloy and metal solutions to India's core industries.",
    contactDescription: "The Art of Alloying Metals · Core Industry Supply",
    email: "alloyaageproduct@gmail.com",
    logo: "/brand/modi-group/logo-alloyaage-transparent.png",
    logoAlt: "Alloyaage Products logo",
  },
  {
    id: "metalloys-inc",
    year: "2020",
    name: "Metalloys Inc",
    description:
      "A specialised division serving critical infrastructure: railways, wastewater treatment plants and the automotive industry.",
    contactDescription: "Railways, Wastewater Treatment & Automotive Alloys",
    email: "metalloysinc@gmail.com",
    logo: "/brand/modi-group/logo-metalloys-inc-transparent.png",
    logoAlt: "Metalloys Inc logo",
  },
  {
    id: "apex-polymer-engineering",
    year: "2023",
    name: "Apex Polymer & Engineering",
    tagline: "Connect With Flow",
    description:
      "Manufactures high-performance plastic piping systems for residential, agricultural and industrial use, supporting Make in India.",
    contactDescription: "Connect With Flow · UPVC, CPVC & SWR Piping Systems",
    email: "apexpolymereng@gmail.com",
    logo: "/brand/modi-group/logo-apex-polymer-transparent.png",
    logoAlt: "Apex Polymer & Engineering logo",
    href: "/products#pvc-piping",
    linkLabel: "View PVC piping →",
  },
  {
    id: "trishul-metals-alloys",
    year: TRISHUL_FOUNDING_YEAR,
    name: "Trishul Metals & Alloys",
    tagline: "Sourcing & Procurement Solutions",
    description:
      "Global digital procurement and export desk supplying nickel alloys, duplex, stainless and carbon steel with EN 10204 3.1 certificates to EPC contractors and OEMs worldwide.",
    contactDescription:
      "Global Digital Procurement & CRA Piping Export Desk",
    email: "export@trishulmetal.com",
    logo: "/trishul-logo-transparent.png",
    logoAlt: "Trishul Metals & Alloys logo",
    isCurrent: true,
    currentTag: "You are here",
    href: "/products",
    linkLabel: "Explore products →",
  },
];

export const leadershipPerspectivesHeader = {
  eyebrow: "LEADERSHIP PERSPECTIVES",
  title: "In their words",
} as const;

export const leadershipPerspectives: readonly LeadershipPerspectiveItem[] = [
  {
    id: "ramesh-modi",
    name: "Ramesh Modi",
    title: "Group Founder & Principal, Modi Group of Industries",
    initials: "RM",
    portraitSrc: undefined,
    portraitAlt: "Portrait of Ramesh Modi, Group Founder & Principal, Modi Group of Industries",
    quote:
      "Our Group has served Indian industry since 1990: first through Alloyaage Products, then Metalloys Inc for railways, wastewater and automotive, and Apex Polymer & Engineering for plastic piping under Make in India. Trishul carries that metallurgical heritage forward for a new generation of buyers who demand certified materials and digital speed. We are proud to help Indian and international manufacturers win more global business.",
  },
  {
    id: "govind-modi",
    name: "Govind Modi",
    title: "Founder & Head of Sales & Business Development, Trishul Metals & Alloys",
    initials: "GM",
    portraitSrc: undefined,
    portraitAlt:
      "Portrait of Govind Modi, Founder & Head of Sales & Business Development, Trishul Metals & Alloys",
    quote:
      "While studying Global Business Management in Toronto and qualifying as a CIFFA-certified freight forwarder, I saw how heavily global infrastructure depends on specialty raw materials that India can supply reliably. I founded Trishul to make India a trusted pillar of global engineering procurement: certified metallurgy, audit-ready documentation and on-time dispatch, with the ease of a modern digital platform. We look forward to collaborating with manufacturers, EPC firms, importers and exporters worldwide.",
  },
];
