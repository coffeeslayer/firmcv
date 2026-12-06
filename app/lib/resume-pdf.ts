import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type {
  CoverLetterData,
  ResumeData,
  ResumeTemplateId,
} from "./resume-schema";

const PAGE_W = 612; // US Letter 8.5 in
const PAGE_H = 792; // US Letter 11 in

function cleanWinAnsi(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const cleaned = cleanWinAnsi(text);
  if (!cleaned) return [];
  const words = cleaned.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface Palette {
  accent: ReturnType<typeof rgb>;
  heading: ReturnType<typeof rgb>;
  body: ReturnType<typeof rgb>;
  muted: ReturnType<typeof rgb>;
  rule: ReturnType<typeof rgb>;
  marginX: number;
  bodySize: number;
  lineGap: number;
}

function getPalette(template: ResumeTemplateId): Palette {
  switch (template) {
    case "modern":
      return {
        accent: rgb(0.24, 0.27, 0.72), // Indigo
        heading: rgb(0.11, 0.14, 0.24),
        body: rgb(0.18, 0.22, 0.3),
        muted: rgb(0.4, 0.46, 0.54),
        rule: rgb(0.78, 0.81, 0.94),
        marginX: 48,
        bodySize: 10,
        lineGap: 14,
      };
    case "executive":
      return {
        accent: rgb(0.06, 0.24, 0.34), // Deep Slate Teal
        heading: rgb(0.06, 0.12, 0.19),
        body: rgb(0.17, 0.21, 0.27),
        muted: rgb(0.38, 0.44, 0.52),
        rule: rgb(0.72, 0.78, 0.84),
        marginX: 48,
        bodySize: 10,
        lineGap: 14,
      };
    case "compact":
      return {
        accent: rgb(0.06, 0.46, 0.43), // Teal
        heading: rgb(0.08, 0.12, 0.18),
        body: rgb(0.16, 0.2, 0.26),
        muted: rgb(0.4, 0.46, 0.54),
        rule: rgb(0.8, 0.85, 0.88),
        marginX: 38,
        bodySize: 9.2,
        lineGap: 12.5,
      };
    case "classic":
    default:
      return {
        accent: rgb(0.08, 0.11, 0.16),
        heading: rgb(0.06, 0.09, 0.14),
        body: rgb(0.15, 0.18, 0.22),
        muted: rgb(0.36, 0.4, 0.46),
        rule: rgb(0.75, 0.78, 0.82),
        marginX: 48,
        bodySize: 10,
        lineGap: 14,
      };
  }
}

/**
 * Generates a real selectable-text, ATS-parseable vector PDF in browser or Worker.
 * Zero watermarks, automatic multi-page flow.
 */
export async function generateResumePdfBytes(
  data: ResumeData,
  template: ResumeTemplateId = "classic",
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${cleanWinAnsi(data.fullName || "Resume")} - Resume`);
  pdfDoc.setCreator("FirmCV (firmcv.com)");

  const fontRegular = await pdfDoc.embedFont(
    template === "classic" ? StandardFonts.TimesRoman : StandardFonts.Helvetica,
  );
  const fontBold = await pdfDoc.embedFont(
    template === "classic"
      ? StandardFonts.TimesRomanBold
      : StandardFonts.HelveticaBold,
  );
  const fontItalic = await pdfDoc.embedFont(
    template === "classic"
      ? StandardFonts.TimesRomanItalic
      : StandardFonts.HelveticaOblique,
  );

  const pal = getPalette(template);
  const contentW = PAGE_W - pal.marginX * 2;
  let page: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - 46;

  const ensureSpace = (needed: number) => {
    if (y - needed < 44) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - 46;
    }
  };

  // Header
  const nameText = cleanWinAnsi(data.fullName || "Your Name");
  const headlineText = cleanWinAnsi(data.headline || "");
  const contactItems = [data.location, data.phone, data.email, data.website]
    .map(cleanWinAnsi)
    .filter(Boolean);
  const contactLine = contactItems.join("  |  ");

  if (template === "executive") {
    page.drawRectangle({
      x: 0,
      y: PAGE_H - 96,
      width: PAGE_W,
      height: 96,
      color: pal.accent,
    });
    page.drawText(nameText, {
      x: pal.marginX,
      y: PAGE_H - 42,
      size: 22,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    if (headlineText) {
      page.drawText(headlineText, {
        x: pal.marginX,
        y: PAGE_H - 61,
        size: 11,
        font: fontRegular,
        color: rgb(0.84, 0.91, 0.95),
      });
    }
    if (contactLine) {
      page.drawText(contactLine, {
        x: pal.marginX,
        y: PAGE_H - 80,
        size: 8.8,
        font: fontRegular,
        color: rgb(0.92, 0.96, 0.98),
      });
    }
    y = PAGE_H - 118;
  } else {
    page.drawText(nameText, {
      x: pal.marginX,
      y,
      size: template === "compact" ? 19 : 22,
      font: fontBold,
      color: pal.heading,
    });
    y -= template === "compact" ? 16 : 19;

    if (headlineText) {
      page.drawText(headlineText, {
        x: pal.marginX,
        y,
        size: 11,
        font: fontBold,
        color: pal.accent,
      });
      y -= 15;
    }

    if (contactLine) {
      const contactLines = wrapText(contactLine, fontRegular, 9, contentW);
      for (const cl of contactLines) {
        page.drawText(cl, {
          x: pal.marginX,
          y,
          size: 9,
          font: fontRegular,
          color: pal.muted,
        });
        y -= 13;
      }
    }
    y -= 6;
  }

  const drawSectionHeading = (title: string) => {
    ensureSpace(34);
    y -= 6;
    page.drawText(title.toUpperCase(), {
      x: pal.marginX,
      y,
      size: template === "compact" ? 9.5 : 10.5,
      font: fontBold,
      color: pal.accent,
    });
    y -= 5;
    page.drawLine({
      start: { x: pal.marginX, y },
      end: { x: PAGE_W - pal.marginX, y },
      thickness: template === "modern" ? 1.2 : 0.75,
      color: pal.rule,
    });
    y -= 14;
  };

  // Summary
  if (cleanWinAnsi(data.summary)) {
    drawSectionHeading("Professional Summary");
    for (const line of wrapText(data.summary, fontRegular, pal.bodySize, contentW)) {
      ensureSpace(pal.lineGap);
      page.drawText(line, {
        x: pal.marginX,
        y,
        size: pal.bodySize,
        font: fontRegular,
        color: pal.body,
      });
      y -= pal.lineGap;
    }
    y -= 4;
  }

  // Experience
  const validExp = data.experience.filter(
    (e) => cleanWinAnsi(e.company) || cleanWinAnsi(e.role) || cleanWinAnsi(e.bullets),
  );
  if (validExp.length > 0) {
    drawSectionHeading("Experience");
    for (const exp of validExp) {
      ensureSpace(34);
      const roleText = cleanWinAnsi(exp.role || "Role");
      const dateText = cleanWinAnsi(exp.dates || "");
      const dateW = dateText ? fontRegular.widthOfTextAtSize(dateText, 9) : 0;

      page.drawText(roleText, {
        x: pal.marginX,
        y,
        size: pal.bodySize + 0.5,
        font: fontBold,
        color: pal.heading,
      });
      if (dateText) {
        page.drawText(dateText, {
          x: PAGE_W - pal.marginX - dateW,
          y,
          size: 9,
          font: fontRegular,
          color: pal.muted,
        });
      }
      y -= 13;

      const subLeft = [cleanWinAnsi(exp.company), cleanWinAnsi(exp.location)]
        .filter(Boolean)
        .join(" - ");
      if (subLeft) {
        page.drawText(subLeft, {
          x: pal.marginX,
          y,
          size: 9.2,
          font: fontItalic,
          color: pal.muted,
        });
        y -= 13;
      }

      const rawBullets = exp.bullets
        .split(/\r?\n/)
        .map((b) => b.replace(/^[-*•]\s*/, "").trim())
        .filter(Boolean);

      for (const bullet of rawBullets) {
        const wrapped = wrapText(bullet, fontRegular, pal.bodySize, contentW - 14);
        for (let i = 0; i < wrapped.length; i++) {
          ensureSpace(pal.lineGap);
          if (i === 0) {
            page.drawText("-", {
              x: pal.marginX + 3,
              y,
              size: pal.bodySize,
              font: fontBold,
              color: pal.accent,
            });
          }
          page.drawText(wrapped[i], {
            x: pal.marginX + 14,
            y,
            size: pal.bodySize,
            font: fontRegular,
            color: pal.body,
          });
          y -= pal.lineGap;
        }
      }
      y -= 5;
    }
  }

  // Projects
  const validProjects = data.projects.filter(
    (p) => cleanWinAnsi(p.name) || cleanWinAnsi(p.summary),
  );
  if (validProjects.length > 0) {
    drawSectionHeading("Projects");
    for (const proj of validProjects) {
      ensureSpace(26);
      const header = [cleanWinAnsi(proj.name), cleanWinAnsi(proj.link)]
        .filter(Boolean)
        .join("  |  ");
      page.drawText(header, {
        x: pal.marginX,
        y,
        size: pal.bodySize,
        font: fontBold,
        color: pal.heading,
      });
      y -= 13;
      for (const line of wrapText(proj.summary, fontRegular, pal.bodySize, contentW)) {
        ensureSpace(pal.lineGap);
        page.drawText(line, {
          x: pal.marginX,
          y,
          size: pal.bodySize,
          font: fontRegular,
          color: pal.body,
        });
        y -= pal.lineGap;
      }
      y -= 4;
    }
  }

  // Education
  const validEdu = data.education.filter(
    (e) => cleanWinAnsi(e.school) || cleanWinAnsi(e.degree),
  );
  if (validEdu.length > 0) {
    drawSectionHeading("Education");
    for (const edu of validEdu) {
      ensureSpace(28);
      const school = cleanWinAnsi(edu.school);
      const dates = cleanWinAnsi(edu.dates);
      const dateW = dates ? fontRegular.widthOfTextAtSize(dates, 9) : 0;
      page.drawText(school, {
        x: pal.marginX,
        y,
        size: pal.bodySize,
        font: fontBold,
        color: pal.heading,
      });
      if (dates) {
        page.drawText(dates, {
          x: PAGE_W - pal.marginX - dateW,
          y,
          size: 9,
          font: fontRegular,
          color: pal.muted,
        });
      }
      y -= 13;
      const degLine = [cleanWinAnsi(edu.degree), cleanWinAnsi(edu.details)]
        .filter(Boolean)
        .join(" - ");
      if (degLine) {
        page.drawText(degLine, {
          x: pal.marginX,
          y,
          size: 9.5,
          font: fontRegular,
          color: pal.body,
        });
        y -= 14;
      }
    }
  }

  // Skills
  const skillsList = data.skills
    .split(",")
    .map(cleanWinAnsi)
    .filter(Boolean);
  if (skillsList.length > 0) {
    drawSectionHeading("Skills");
    const joined = skillsList.join("  •  ");
    for (const line of wrapText(joined.replace(/•/g, "|"), fontRegular, pal.bodySize, contentW)) {
      ensureSpace(pal.lineGap);
      page.drawText(line, {
        x: pal.marginX,
        y,
        size: pal.bodySize,
        font: fontRegular,
        color: pal.body,
      });
      y -= pal.lineGap;
    }
  }

  return pdfDoc.save();
}

/**
 * Generates a matching ATS-clean Cover Letter PDF aligned to the user's resume header.
 */
export async function generateCoverLetterPdfBytes(
  resume: ResumeData,
  letter: CoverLetterData,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${cleanWinAnsi(resume.fullName || "Applicant")} - Cover Letter`);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  const marginX = 54;
  const maxW = PAGE_W - marginX * 2;
  let y = PAGE_H - 56;

  page.drawText(cleanWinAnsi(resume.fullName || "Your Name"), {
    x: marginX,
    y,
    size: 20,
    font: fontBold,
    color: rgb(0.08, 0.12, 0.2),
  });
  y -= 18;

  const contact = [resume.location, resume.phone, resume.email, resume.website]
    .map(cleanWinAnsi)
    .filter(Boolean)
    .join("  |  ");
  if (contact) {
    page.drawText(contact, {
      x: marginX,
      y,
      size: 9,
      font: fontRegular,
      color: rgb(0.38, 0.44, 0.52),
    });
    y -= 14;
  }

  page.drawLine({
    start: { x: marginX, y },
    end: { x: PAGE_W - marginX, y },
    thickness: 1,
    color: rgb(0.76, 0.8, 0.88),
  });
  y -= 28;

  const today = new Date().toISOString().slice(0, 10);
  page.drawText(today, {
    x: marginX,
    y,
    size: 10,
    font: fontRegular,
    color: rgb(0.3, 0.36, 0.44),
  });
  y -= 22;

  const greeting = `Dear ${cleanWinAnsi(letter.recipientName || "Hiring Team")},`;
  page.drawText(greeting, {
    x: marginX,
    y,
    size: 10.5,
    font: fontBold,
    color: rgb(0.1, 0.14, 0.2),
  });
  y -= 20;

  const paragraphs = [
    letter.openingHook ||
      `I am writing to express my interest in the ${cleanWinAnsi(letter.roleTitle || "open")} role at ${cleanWinAnsi(letter.companyName || "your organization")}.`,
    letter.bodyParagraph || resume.summary,
    letter.closingNote ||
      "Thank you for your time and consideration. I would welcome the opportunity to discuss how my experience can contribute to your team.",
  ].filter(Boolean);

  for (const para of paragraphs) {
    for (const line of wrapText(para, fontRegular, 10.5, maxW)) {
      if (y < 70) break;
      page.drawText(line, {
        x: marginX,
        y,
        size: 10.5,
        font: fontRegular,
        color: rgb(0.16, 0.2, 0.26),
      });
      y -= 15.5;
    }
    y -= 12;
  }

  y -= 6;
  page.drawText("Sincerely,", {
    x: marginX,
    y,
    size: 10.5,
    font: fontRegular,
    color: rgb(0.16, 0.2, 0.26),
  });
  y -= 20;
  page.drawText(cleanWinAnsi(resume.fullName || "Your Name"), {
    x: marginX,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.08, 0.12, 0.2),
  });

  return pdfDoc.save();
}
