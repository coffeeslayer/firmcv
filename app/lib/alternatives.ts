export interface ResumeAlternative {
  slug: string;
  competitorName: string;
  headline: string;
  description: string;
  trapSummary: string;
  competitorCost: string;
  firmcvCost: string;
  rows: Array<{ label: string; competitor: string; firmcv: string }>;
}

export const RESUME_ALTERNATIVES: ResumeAlternative[] = [
  {
    slug: "zety",
    competitorName: "Zety",
    headline: "Honest Zety Alternative — Free ATS PDF Export, Zero 4-Week Billing Trap",
    description:
      "Tired of spending an hour building a resume on Zety only to hit a $2.95 trial that auto-renews at $24.95 every 4 weeks? Build and export ATS PDFs free on FirmCV.",
    trapSummary:
      "Zety lets you spend 45 minutes writing your entire resume before revealing that PDF download requires a paid trial—one that automatically converts into ~$24.95 billed every 4 weeks (13 times a year).",
    competitorCost: "$2.95 trial -> ~$24.95 every 4 weeks (~$324/year)",
    firmcvCost: "$0 free forever ATS PDF, or $12 one-time 30-Day Job Search Pass (never auto-renews)",
    rows: [
      {
        label: "Download clean ATS PDF",
        competitor: "Locked behind credit card trial wall",
        firmcv: "100% free, zero signup, zero watermark",
      },
      {
        label: "Recurring billing",
        competitor: "Auto-renews every 4 weeks unless canceled",
        firmcv: "Zero subscriptions — passes never auto-renew",
      },
      {
        label: "Data ownership",
        competitor: "Locked in cloud editor behind account",
        firmcv: "Saved locally in your browser + 1-click JSON backup",
      },
      {
        label: "ATS Keyword Checker",
        competitor: "Upsold inside paid subscription",
        firmcv: "Free 100% local Job Description keyword matcher",
      },
    ],
  },
  {
    slug: "resume-io",
    competitorName: "Resume.io",
    headline: "Honest Resume.io Alternative — No Surprise Renewal Charges",
    description:
      "Build an ATS-friendly resume and download a selectable-text PDF for free with zero credit card required. Optional $12 one-time pass never auto-renews.",
    trapSummary:
      "Many job seekers sign up for Resume.io's 7-day $2.95 trial thinking it is a one-time export fee, only to discover $24.95 recurring charges weeks after they already landed an interview.",
    competitorCost: "$2.95 7-day trial -> $24.95 every 4 weeks",
    firmcvCost: "$0 free PDF export, or $12 one-time 30-Day Pass",
    rows: [
      {
        label: "PDF download",
        competitor: "TXT only on free tier; PDF requires trial card",
        firmcv: "Real vector selectable-text PDF free forever",
      },
      {
        label: "Cancel friction",
        competitor: "Multi-step retention flow",
        firmcv: "Nothing to cancel — one-time passes expire automatically",
      },
      {
        label: "Shareable web resume",
        competitor: "Tied to active subscription",
        firmcv: "Included in $12 one-time 30-Day Job Search Pass",
      },
    ],
  },
  {
    slug: "myperfectresume",
    competitorName: "MyPerfectResume",
    headline: "Honest MyPerfectResume Alternative — Zero Paywall at Download",
    description:
      "Never waste an hour typing your work history only to get paywalled at checkout. FirmCV exports clean ATS PDFs locally in your browser for $0.",
    trapSummary:
      "MyPerfectResume walks job seekers through a long wizard before locking standard PDF downloads behind a recurring trial subscription.",
    competitorCost: "$2.95 trial -> $23.95+ every 4 weeks",
    firmcvCost: "$0 free local studio + $12 optional one-time pass",
    rows: [
      {
        label: "Credit card required to export?",
        competitor: "Yes, even for 14-day trial",
        firmcv: "No — download instantly without even creating an account",
      },
      {
        label: "Cover letter export",
        competitor: "Requires active subscription",
        firmcv: "Included with $12 one-time Job Search Pass",
      },
      {
        label: "Privacy",
        competitor: "Stored on cloud servers before download",
        firmcv: "0 bytes uploaded in the free Studio & ATS Checker",
      },
    ],
  },
];

export function findResumeAlternative(slug: string | undefined) {
  return RESUME_ALTERNATIVES.find((item) => item.slug === slug) ?? null;
}
