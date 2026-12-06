import { Link, useLocation } from "react-router";
import {
  FileText,
  ScanSearch,
  LayoutDashboard,
  Tag,
  ShieldCheck,
} from "lucide-react";

interface SiteLayoutProps {
  children: React.ReactNode;
  userEmail?: string | null;
}

const NAV_LINKS = [
  { to: "/", label: "Free ATS Builder", icon: FileText },
  { to: "/checker", label: "ATS Keyword Checker", icon: ScanSearch },
  { to: "/dashboard", label: "My Resumes & Cover Letters", icon: LayoutDashboard },
  { to: "/pricing", label: "One-Time Pass", icon: Tag },
];

export function SiteLayout({ children, userEmail }: SiteLayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-sm shadow-indigo-700/20 group-hover:bg-indigo-800 transition-colors">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-slate-900">
                FirmCV
              </span>
              <span className="block text-[11px] font-medium text-indigo-700">
                Zero-Subscription Resumes
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(({ to, label, icon: Icon }) => {
              const active =
                to === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-indigo-50 text-indigo-800"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {userEmail ? (
              <Link
                to="/dashboard"
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {userEmail}
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        <nav className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2">
          {NAV_LINKS.map(({ to, label }) => {
            const active =
              to === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${
                  active
                    ? "bg-indigo-50 text-indigo-800"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white mt-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-700 text-white">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="text-base font-bold text-slate-900">FirmCV</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              Built to end resume-builder download traps. Build and export
              selectable-text ATS PDFs{" "}
              <strong className="text-slate-900">100% free in your browser</strong>{" "}
              with zero credit card required. Optional Job Search Passes{" "}
              <strong className="text-slate-900">never auto-renew</strong>.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Support:{" "}
              <a
                href="mailto:support@firmcv.com"
                className="font-semibold text-indigo-700 hover:underline"
              >
                support@firmcv.com
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Free Tools
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/" className="hover:text-indigo-700">
                  ATS Resume Builder (Free PDF)
                </Link>
              </li>
              <li>
                <Link to="/checker" className="hover:text-indigo-700">
                  ATS Keyword &amp; Trap Checker
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-indigo-700">
                  One-Time Job Search Pass
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-700">
                  Cloud Resumes &amp; Cover Letters
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Honest Comparisons
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/alternatives/zety" className="hover:text-indigo-700">
                  vs Zety (No 4-Week Trap)
                </Link>
              </li>
              <li>
                <Link to="/alternatives/resume-io" className="hover:text-indigo-700">
                  vs Resume.io
                </Link>
              </li>
              <li>
                <Link
                  to="/alternatives/myperfectresume"
                  className="hover:text-indigo-700"
                >
                  vs MyPerfectResume
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-100 py-5 px-4 text-center text-xs text-slate-500 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>
            © {new Date().getFullYear()} FirmCV. Zero recurring subscriptions. Zero watermarks.
          </span>
          <Link to="/terms" className="hover:text-indigo-700 underline-offset-2 hover:underline">
            Terms &amp; Refunds
          </Link>
          <Link to="/privacy" className="hover:text-indigo-700 underline-offset-2 hover:underline">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  );
}
