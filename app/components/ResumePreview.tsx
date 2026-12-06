import type { ResumeData, ResumeTemplateId } from "../lib/resume-schema";

interface ResumePreviewProps {
  data: ResumeData;
  template: ResumeTemplateId;
}

export function ResumePreview({ data, template }: ResumePreviewProps) {
  const contactItems = [data.location, data.phone, data.email, data.website]
    .map((s) => s.trim())
    .filter(Boolean);

  const validExp = data.experience.filter(
    (e) => e.company.trim() || e.role.trim() || e.bullets.trim(),
  );
  const validProjects = data.projects.filter(
    (p) => p.name.trim() || p.summary.trim(),
  );
  const validEdu = data.education.filter(
    (e) => e.school.trim() || e.degree.trim(),
  );
  const skills = data.skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const isClassic = template === "classic";
  const isModern = template === "modern";
  const isExecutive = template === "executive";
  const isCompact = template === "compact";

  const accentText = isModern
    ? "text-indigo-700"
    : isExecutive
      ? "text-slate-800"
      : isCompact
        ? "text-teal-700"
        : "text-slate-900";

  const borderRule = isModern
    ? "border-indigo-200"
    : isCompact
      ? "border-teal-200"
      : "border-slate-300";

  return (
    <div
      className={`bg-white shadow-md border border-slate-200 rounded-lg overflow-hidden ${
        isClassic ? "font-serif" : "font-sans"
      }`}
    >
      {/* Header */}
      {isExecutive ? (
        <div className="bg-slate-900 text-white px-7 py-6">
          <h1 className="text-2xl font-bold tracking-tight">
            {data.fullName.trim() || "Your Full Name"}
          </h1>
          {data.headline.trim() && (
            <p className="mt-1 text-sm font-medium text-slate-300">
              {data.headline}
            </p>
          )}
          {contactItems.length > 0 && (
            <p className="mt-2.5 text-xs text-slate-300">
              {contactItems.join("  |  ")}
            </p>
          )}
        </div>
      ) : (
        <div className={`${isCompact ? "px-6 pt-5 pb-3" : "px-7 pt-7 pb-4"}`}>
          <h1
            className={`${
              isCompact ? "text-xl" : "text-2xl"
            } font-bold tracking-tight text-slate-950`}
          >
            {data.fullName.trim() || "Your Full Name"}
          </h1>
          {data.headline.trim() && (
            <p className={`mt-0.5 text-sm font-semibold ${accentText}`}>
              {data.headline}
            </p>
          )}
          {contactItems.length > 0 && (
            <p className="mt-1.5 text-xs text-slate-500">
              {contactItems.join("  |  ")}
            </p>
          )}
        </div>
      )}

      {/* Body */}
      <div
        className={`${
          isCompact ? "px-6 pb-6 space-y-3.5 text-[12px]" : "px-7 pb-8 space-y-5 text-[13px]"
        } leading-relaxed text-slate-800`}
      >
        {data.summary.trim() && (
          <section>
            <h2
              className={`text-[11px] font-bold uppercase tracking-wider pb-1 border-b ${borderRule} ${accentText}`}
            >
              Professional Summary
            </h2>
            <p className="mt-2 whitespace-pre-line">{data.summary}</p>
          </section>
        )}

        {validExp.length > 0 && (
          <section>
            <h2
              className={`text-[11px] font-bold uppercase tracking-wider pb-1 border-b ${borderRule} ${accentText}`}
            >
              Experience
            </h2>
            <div className="mt-2.5 space-y-3.5">
              {validExp.map((exp) => {
                const bullets = exp.bullets
                  .split(/\r?\n/)
                  .map((b) => b.replace(/^[-*•]\s*/, "").trim())
                  .filter(Boolean);
                return (
                  <div key={exp.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-bold text-slate-950">
                        {exp.role || "Role Title"}
                      </h3>
                      {exp.dates && (
                        <span className="text-xs text-slate-500">{exp.dates}</span>
                      )}
                    </div>
                    {(exp.company || exp.location) && (
                      <p className="text-xs italic text-slate-600">
                        {[exp.company, exp.location].filter(Boolean).join(" — ")}
                      </p>
                    )}
                    {bullets.length > 0 && (
                      <ul className="mt-1.5 list-disc pl-4 space-y-1">
                        {bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {validProjects.length > 0 && (
          <section>
            <h2
              className={`text-[11px] font-bold uppercase tracking-wider pb-1 border-b ${borderRule} ${accentText}`}
            >
              Projects
            </h2>
            <div className="mt-2 space-y-2.5">
              {validProjects.map((proj) => (
                <div key={proj.id}>
                  <p className="font-bold text-slate-950">
                    {proj.name}
                    {proj.link && (
                      <span className="ml-2 font-normal text-xs text-slate-500">
                        {proj.link}
                      </span>
                    )}
                  </p>
                  {proj.summary && <p className="mt-0.5">{proj.summary}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {validEdu.length > 0 && (
          <section>
            <h2
              className={`text-[11px] font-bold uppercase tracking-wider pb-1 border-b ${borderRule} ${accentText}`}
            >
              Education
            </h2>
            <div className="mt-2 space-y-2">
              {validEdu.map((edu) => (
                <div key={edu.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-bold text-slate-950">{edu.school}</span>
                    {edu.dates && (
                      <span className="text-xs text-slate-500">{edu.dates}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700">
                    {[edu.degree, edu.details].filter(Boolean).join(" — ")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {skills.length > 0 && (
          <section>
            <h2
              className={`text-[11px] font-bold uppercase tracking-wider pb-1 border-b ${borderRule} ${accentText}`}
            >
              Skills
            </h2>
            <p className="mt-2">{skills.join("  •  ")}</p>
          </section>
        )}
      </div>
    </div>
  );
}
