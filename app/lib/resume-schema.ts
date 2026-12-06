export type ResumeTemplateId = "classic" | "modern" | "executive" | "compact";

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  dates: string;
  bullets: string; // newline-separated impact bullets
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  dates: string;
  details: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  link: string;
  summary: string;
}

export interface ResumeData {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  skills: string; // comma-separated
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
}

export interface CoverLetterData {
  recipientName: string;
  companyName: string;
  roleTitle: string;
  openingHook: string;
  bodyParagraph: string;
  closingNote: string;
}

export interface TemplateMeta {
  id: ResumeTemplateId;
  name: string;
  tagline: string;
  isPremium: boolean;
}

export const RESUME_TEMPLATES: TemplateMeta[] = [
  {
    id: "classic",
    name: "Classic ATS",
    tagline: "Recruiter-standard single column — 100% ATS-safe",
    isPremium: false,
  },
  {
    id: "modern",
    name: "Modern Minimal",
    tagline: "Refined indigo headers with crisp spacing",
    isPremium: false,
  },
  {
    id: "executive",
    name: "Executive Slate",
    tagline: "Bold dark header band for senior & leadership roles",
    isPremium: true,
  },
  {
    id: "compact",
    name: "Compact Tech",
    tagline: "High-density 1-page layout for engineering & product",
    isPremium: true,
  },
];

export const EMPTY_RESUME: ResumeData = {
  fullName: "",
  headline: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  summary: "",
  skills: "",
  experience: [
    {
      id: "exp-1",
      company: "",
      role: "",
      location: "",
      dates: "",
      bullets: "",
    },
  ],
  education: [
    {
      id: "edu-1",
      school: "",
      degree: "",
      dates: "",
      details: "",
    },
  ],
  projects: [],
};

export const SAMPLE_RESUME: ResumeData = {
  fullName: "Alex Rivera",
  headline: "Senior Operations & Product Manager",
  email: "alex.rivera@example.com",
  phone: "(512) 555-0194",
  location: "Austin, TX",
  website: "linkedin.com/in/alexrivera",
  summary:
    "Operations and product leader with 7+ years scaling B2B SaaS onboarding, revenue workflows, and cross-functional launches. Known for simplifying complex processes, improving retention by 18%, and delivering measurable ROI without headcount bloat.",
  skills:
    "Product Strategy, SQL, Roadmap Planning, CRM Automation, Stripe Billing, Stakeholder Alignment, A/B Testing, SQL Analytics, Agile Delivery, Customer Retention",
  experience: [
    {
      id: "exp-sample-1",
      company: "Northstar Logistics Software",
      role: "Senior Product Manager",
      location: "Austin, TX",
      dates: "Mar 2023 - Present",
      bullets:
        "Led self-serve onboarding redesign across 1,400 SMB accounts, increasing 30-day activation from 41% to 64%.\nLaunched transparent usage-based billing tiers that expanded net dollar retention by 18% and reduced billing support tickets by 42%.\nPartnered with Engineering and Sales to ship automated dispatch alerts, saving customers an estimated 6 hours/week.",
    },
    {
      id: "exp-sample-2",
      company: "Harborline Analytics",
      role: "Operations & Growth Lead",
      location: "Denver, CO",
      dates: "Jun 2019 - Feb 2023",
      bullets:
        "Built automated SQL and Looker revenue dashboards tracking funnel conversion, churn drivers, and payback periods across 3 product lines.\nManaged vendor consolidation across 14 SaaS contracts, cutting annual tooling spend by $84,000 while maintaining 99.9% uptime.\nTrained and mentored a 5-person customer implementation team, cutting average deployment time from 21 days to 8 days.",
    },
  ],
  education: [
    {
      id: "edu-sample-1",
      school: "University of Texas at Austin",
      degree: "B.B.A. in Management Information Systems",
      dates: "2015 - 2019",
      details: "Graduated with Honors (GPA 3.8)",
    },
  ],
  projects: [
    {
      id: "proj-sample-1",
      name: "SaaS Churn Playbook",
      link: "github.com/alexrivera/churn-playbook",
      summary:
        "Open-source SQL cohort analysis templates adopted by 300+ bootstrapped founders to identify early onboarding drop-off.",
    },
  ],
};

export function resumeToPlainText(data: ResumeData): string {
  const parts: string[] = [
    data.fullName,
    data.headline,
    data.summary,
    data.skills,
    ...data.experience.flatMap((e) => [e.role, e.company, e.location, e.bullets]),
    ...data.education.flatMap((e) => [e.school, e.degree, e.details]),
    ...data.projects.flatMap((p) => [p.name, p.summary]),
  ];
  return parts.filter(Boolean).join("\n");
}

export function sanitizeResumeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
