import { jsPDF } from 'jspdf';
import {
  sanitizePdfFilename,
  wrapTextByWidth,
  type ScholarshipPackageData,
} from './scholarshipPackage';

const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN_X = 76;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_START_Y = 76;
const CONTINUATION_TOP_Y = 98;
const FOOTER_Y = PAGE_H - 64;
const MAX_CONTENT_Y = FOOTER_Y - 34;

const FONT_SANS = '"Poppins", system-ui, -apple-system, "Segoe UI", sans-serif';
const FONT_SERIF = '"Fraunces", Georgia, serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

const COLORS = {
  paper: '#FFFFFF',
  ink: '#1F140E',
  inkMuted: '#5B3E31',
  inkSubtle: '#846557',
  accent: '#C2410C',
  accentPink: '#BE185D',
  accentAmber: '#B45309',
  softSurface: '#FFF7F2',
  softBorder: '#F2D7C7',
  success: '#047857',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
  danger: '#BE185D',
  dangerBg: '#FDF2F8',
  dangerBorder: '#FBCFE8',
  divider: '#EEDFD6',
};

interface CanvasPage {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

function createCanvasPage(): CanvasPage {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas for PDF export.');
  }
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);
  ctx.textBaseline = 'top';
  return { canvas, ctx };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string,
  lineWidth = 2
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCheckmarkIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  checked: boolean
) {
  if (checked) {
    drawRoundedRect(ctx, x, y, size, size, 6, COLORS.success, COLORS.success, 2);
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + size * 0.24, y + size * 0.52);
    ctx.lineTo(x + size * 0.43, y + size * 0.72);
    ctx.lineTo(x + size * 0.78, y + size * 0.30);
    ctx.stroke();
    ctx.restore();
  } else {
    drawRoundedRect(ctx, x, y, size, size, 6, '#FFFFFF', '#D1B8AA', 2.2);
  }
}

export async function exportScholarshipPackagePdf(
  pkg: ScholarshipPackageData
): Promise<{ filename: string; pageCount: number }> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 400)),
    ]);
  }

  const pages: CanvasPage[] = [];
  let page = createCanvasPage();
  pages.push(page);
  let y = TOP_START_Y;

  const measure = (font: string, text: string): number => {
    page.ctx.save();
    page.ctx.font = font;
    const width = page.ctx.measureText(text).width;
    page.ctx.restore();
    return width;
  };

  const wrap = (text: string, font: string, maxWidth: number): string[] =>
    wrapTextByWidth(text, maxWidth, (candidate) => measure(font, candidate));

  const startNewPage = () => {
    page = createCanvasPage();
    pages.push(page);
    const { ctx } = page;
    // Running header on continuation pages
    const grad = ctx.createLinearGradient(0, 0, PAGE_W, 0);
    grad.addColorStop(0, COLORS.accentAmber);
    grad.addColorStop(0.55, COLORS.accent);
    grad.addColorStop(1, COLORS.accentPink);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, PAGE_W, 10);

    ctx.fillStyle = COLORS.inkSubtle;
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText('ScholarSaathi · Scholarship Package', MARGIN_X, 38);

    const shortTitle =
      pkg.name.length > 52 ? `${pkg.name.slice(0, 50).trimEnd()}…` : pkg.name;
    const titleW = measure(`600 18px ${FONT_SANS}`, shortTitle);
    ctx.fillText(shortTitle, PAGE_W - MARGIN_X - titleW, 38);

    ctx.strokeStyle = COLORS.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, 72);
    ctx.lineTo(PAGE_W - MARGIN_X, 72);
    ctx.stroke();

    y = CONTINUATION_TOP_Y;
  };

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > MAX_CONTENT_Y) {
      startNewPage();
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    const needed = subtitle ? 74 : 48;
    ensureSpace(needed + 40);

    const { ctx } = page;
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(MARGIN_X, y + 4, 6, 26);

    ctx.fillStyle = COLORS.ink;
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.fillText(title, MARGIN_X + 18, y);
    y += 34;

    if (subtitle) {
      ctx.fillStyle = COLORS.inkSubtle;
      ctx.font = `400 18px ${FONT_SANS}`;
      ctx.fillText(subtitle, MARGIN_X + 18, y);
      y += 28;
    } else {
      y += 6;
    }
  };

  // =========================================================================
  // 1. Page 1 Header Banner
  // =========================================================================
  {
    const { ctx } = page;
    const grad = ctx.createLinearGradient(0, 0, PAGE_W, 130);
    grad.addColorStop(0, COLORS.accentAmber);
    grad.addColorStop(0.55, COLORS.accent);
    grad.addColorStop(1, COLORS.accentPink);
    drawRoundedRect(ctx, MARGIN_X, y - 24, CONTENT_W, 108, 20, undefined);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(MARGIN_X, y - 24, CONTENT_W, 108, 20);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 32px ${FONT_SERIF}`;
    ctx.fillText('ScholarSaathi', MARGIN_X + 28, y - 2);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = `500 19px ${FONT_SANS}`;
    ctx.fillText('Complete Scholarship Application Package', MARGIN_X + 28, y + 40);

    const dateText = `Prepared ${pkg.generatedAtLabel}`;
    const dateFont = `600 18px ${FONT_SANS}`;
    const dateW = measure(dateFont, dateText);
    ctx.font = dateFont;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(dateText, MARGIN_X + CONTENT_W - 28 - dateW, y + 18);

    y += 108;
  }

  // =========================================================================
  // 2. Scholarship Overview Card
  // =========================================================================
  {
    const titleFont = `700 30px ${FONT_SANS}`;
    const titleLines = wrap(pkg.name, titleFont, CONTENT_W - 56);
    const descFont = `400 19px ${FONT_SANS}`;
    const descLines = wrap(pkg.benefitDescription, descFont, CONTENT_W - 56);
    const urlFont = `500 17px ${FONT_MONO}`;
    const urlLines = pkg.officialUrl
      ? wrap(`Portal: ${pkg.officialUrl}`, urlFont, CONTENT_W - 56)
      : [];

    const cardH =
      40 +
      titleLines.length * 38 +
      32 +
      descLines.length * 27 +
      104 +
      (urlLines.length > 0 ? urlLines.length * 24 + 14 : 0) +
      26;

    ensureSpace(cardH);
    const { ctx } = page;
    drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, cardH, 20, COLORS.softSurface, COLORS.softBorder, 2);

    let cy = y + 26;
    ctx.fillStyle = COLORS.ink;
    ctx.font = titleFont;
    for (const line of titleLines) {
      ctx.fillText(line, MARGIN_X + 28, cy);
      cy += 38;
    }

    ctx.fillStyle = COLORS.inkMuted;
    ctx.font = `600 19px ${FONT_SANS}`;
    ctx.fillText(`${pkg.provider}  ·  ${pkg.providerTypeLabel}`, MARGIN_X + 28, cy + 2);
    cy += 36;

    ctx.fillStyle = COLORS.ink;
    ctx.font = descFont;
    for (const line of descLines) {
      ctx.fillText(line, MARGIN_X + 28, cy);
      cy += 27;
    }
    cy += 14;

    // 3 Metric Boxes
    const boxGap = 16;
    const boxW = (CONTENT_W - 56 - boxGap * 2) / 3;
    const boxH = 82;
    const metrics = [
      { label: 'MAXIMUM BENEFIT', value: pkg.benefitAmountLabel, color: COLORS.success },
      {
        label: 'DEADLINE',
        value: pkg.deadlineLabel.length > 24 ? `${pkg.deadlineLabel.slice(0, 22)}…` : pkg.deadlineLabel,
        color: COLORS.ink,
      },
      {
        label: 'READINESS',
        value:
          pkg.totalDocumentsCount > 0
            ? `${pkg.checkedCount}/${pkg.totalDocumentsCount} Docs Ready`
            : pkg.requiresSop
              ? 'Essay Required'
              : 'No Essay Needed',
        color: COLORS.accent,
      },
    ];

    metrics.forEach((m, idx) => {
      const bx = MARGIN_X + 28 + idx * (boxW + boxGap);
      drawRoundedRect(ctx, bx, cy, boxW, boxH, 12, '#FFFFFF', COLORS.softBorder, 1.5);
      ctx.fillStyle = COLORS.inkSubtle;
      ctx.font = `700 14px ${FONT_SANS}`;
      ctx.fillText(m.label, bx + 16, cy + 14);
      ctx.fillStyle = m.color;
      ctx.font = `700 20px ${FONT_SANS}`;
      ctx.fillText(m.value, bx + 16, cy + 40);
    });
    cy += boxH + 18;

    if (urlLines.length > 0) {
      ctx.fillStyle = COLORS.accent;
      ctx.font = urlFont;
      for (const line of urlLines) {
        ctx.fillText(line, MARGIN_X + 28, cy);
        cy += 24;
      }
    }

    y += cardH + 28;
  }

  // =========================================================================
  // 3. Student Profile & Match Fit (if matched)
  // =========================================================================
  if (pkg.profileSummary.length > 0 || pkg.matchSection) {
    drawSectionHeading(
      'Eligibility & Profile Summary',
      pkg.matchSection ? `Match Rating: ${pkg.matchSection.strengthLabel}` : undefined
    );

    if (pkg.profileSummary.length > 0) {
      const rows = Math.ceil(pkg.profileSummary.length / 2);
      const gridH = rows * 44 + 26;
      ensureSpace(gridH);
      const { ctx } = page;
      drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, gridH, 16, '#FAF8F6', COLORS.divider, 1.5);

      const colW = (CONTENT_W - 48) / 2;
      pkg.profileSummary.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const ix = MARGIN_X + 24 + col * colW;
        const iy = y + 18 + row * 44;

        ctx.fillStyle = COLORS.inkSubtle;
        ctx.font = `600 15px ${FONT_SANS}`;
        ctx.fillText(`${item.label}:`, ix, iy);
        const lw = measure(`600 15px ${FONT_SANS}`, `${item.label}: `);
        ctx.fillStyle = COLORS.ink;
        ctx.font = `600 16px ${FONT_SANS}`;
        ctx.fillText(item.value, ix + lw + 4, iy - 1);
      });
      y += gridH + 18;
    }

    if (pkg.matchSection) {
      const itemFont = `400 18px ${FONT_SANS}`;
      for (const reason of pkg.matchSection.reasons) {
        const lines = wrap(`✓  ${reason}`, itemFont, CONTENT_W - 24);
        ensureSpace(lines.length * 25 + 6);
        page.ctx.fillStyle = COLORS.success;
        page.ctx.font = itemFont;
        for (const l of lines) {
          page.ctx.fillText(l, MARGIN_X + 12, y);
          y += 25;
        }
      }
      if (pkg.matchSection.conditionsToVerify.length > 0) {
        y += 6;
        for (const cond of pkg.matchSection.conditionsToVerify) {
          const lines = wrap(`•  Verify: ${cond}`, itemFont, CONTENT_W - 24);
          ensureSpace(lines.length * 25 + 6);
          page.ctx.fillStyle = COLORS.inkMuted;
          page.ctx.font = itemFont;
          for (const l of lines) {
            page.ctx.fillText(l, MARGIN_X + 12, y);
            y += 25;
          }
        }
      }
      y += 18;
    }
  }

  // =========================================================================
  // 4. Document Checklist
  // =========================================================================
  if (pkg.documents.length > 0) {
    drawSectionHeading(
      'Document Checklist',
      `${pkg.checkedCount} of ${pkg.totalDocumentsCount} documents marked ready`
    );

    const docTitleFont = `700 20px ${FONT_SANS}`;
    const docMetaFont = `400 17px ${FONT_SANS}`;

    for (const doc of pkg.documents) {
      const nameLines = wrap(doc.documentName, docTitleFont, CONTENT_W - 72);
      const whereLines = wrap(`Where to get: ${doc.whereToGet}`, docMetaFont, CONTENT_W - 72);
      const noteLines = doc.notes
        ? wrap(`Note: ${doc.notes}`, docMetaFont, CONTENT_W - 72)
        : [];
      const rowH =
        24 +
        nameLines.length * 26 +
        whereLines.length * 23 +
        noteLines.length * 23 +
        14;

      ensureSpace(rowH);
      const { ctx } = page;
      drawRoundedRect(
        ctx,
        MARGIN_X,
        y,
        CONTENT_W,
        rowH - 8,
        14,
        doc.checked ? COLORS.successBg : '#FFFFFF',
        doc.checked ? COLORS.successBorder : COLORS.divider,
        1.5
      );

      drawCheckmarkIcon(ctx, MARGIN_X + 20, y + 18, 26, doc.checked);

      let dy = y + 16;
      ctx.fillStyle = COLORS.ink;
      ctx.font = docTitleFont;
      for (const l of nameLines) {
        ctx.fillText(l, MARGIN_X + 60, dy);
        dy += 26;
      }

      ctx.fillStyle = COLORS.inkMuted;
      ctx.font = docMetaFont;
      for (const l of whereLines) {
        ctx.fillText(l, MARGIN_X + 60, dy);
        dy += 23;
      }

      if (noteLines.length > 0) {
        ctx.fillStyle = COLORS.inkSubtle;
        for (const l of noteLines) {
          ctx.fillText(l, MARGIN_X + 60, dy);
          dy += 23;
        }
      }

      y += rowH;
    }
    y += 18;
  }

  // =========================================================================
  // 5. How to Apply (Application Steps)
  // =========================================================================
  if (pkg.applicationSteps.length > 0) {
    drawSectionHeading('How to Apply — Step by Step');
    const stepFont = `400 19px ${FONT_SANS}`;

    pkg.applicationSteps.forEach((stepText, idx) => {
      const lines = wrap(stepText, stepFont, CONTENT_W - 58);
      const itemH = Math.max(36, lines.length * 27 + 12);
      ensureSpace(itemH);
      const { ctx } = page;

      drawRoundedRect(ctx, MARGIN_X, y + 2, 32, 32, 16, COLORS.softSurface, COLORS.softBorder, 1.5);
      ctx.fillStyle = COLORS.accent;
      ctx.font = `700 17px ${FONT_MONO}`;
      const numStr = String(idx + 1);
      const nw = measure(`700 17px ${FONT_MONO}`, numStr);
      ctx.fillText(numStr, MARGIN_X + 16 - nw / 2, y + 8);

      ctx.fillStyle = COLORS.ink;
      ctx.font = stepFont;
      let sy = y + 4;
      for (const l of lines) {
        ctx.fillText(l, MARGIN_X + 48, sy);
        sy += 27;
      }
      y += itemH + 6;
    });
    y += 18;
  }

  // =========================================================================
  // 6. Common Mistakes That Cause Rejection
  // =========================================================================
  if (pkg.rejectionTips.length > 0) {
    drawSectionHeading('Common Mistakes That Cause Rejection');
    const tipFont = `500 18px ${FONT_SANS}`;

    for (const tip of pkg.rejectionTips) {
      const lines = wrap(tip, tipFont, CONTENT_W - 68);
      const boxH = lines.length * 26 + 24;
      ensureSpace(boxH + 10);
      const { ctx } = page;

      drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, boxH, 12, COLORS.dangerBg, COLORS.dangerBorder, 1.5);
      ctx.fillStyle = COLORS.danger;
      ctx.font = `700 20px ${FONT_SANS}`;
      ctx.fillText('!', MARGIN_X + 18, y + 12);

      ctx.fillStyle = COLORS.ink;
      ctx.font = tipFont;
      let ty = y + 12;
      for (const l of lines) {
        ctx.fillText(l, MARGIN_X + 42, ty);
        ty += 26;
      }
      y += boxH + 10;
    }
    y += 18;
  }

  // =========================================================================
  // 7. Statement of Purpose (SOP) / Essay Summary
  // =========================================================================
  {
    const sopSubtitle = pkg.sopSection.hasDraft
      ? `${pkg.sopSection.languageLabel}  ·  ${pkg.sopSection.actualWordCount} / ${pkg.sopSection.wordLimit} words`
      : pkg.requiresSop
        ? 'Required for this scholarship'
        : 'Optional essay helper';

    drawSectionHeading('Statement of Purpose (SOP) / Essay', sopSubtitle);

    if (pkg.sopSection.hasDraft) {
      const draftFont = `400 20px ${FONT_SANS}`;
      const draftLines = wrap(pkg.sopSection.draft, draftFont, CONTENT_W - 56);
      const lineH = 30;
      const boxPad = 24;

      // Render draft across pages cleanly if long
      let lineIndex = 0;
      while (lineIndex < draftLines.length) {
        const remainingH = MAX_CONTENT_Y - y - boxPad * 2;
        const maxLinesHere = Math.max(3, Math.floor(remainingH / lineH));
        if (remainingH < lineH * 3) {
          startNewPage();
          continue;
        }
        const slice = draftLines.slice(lineIndex, lineIndex + maxLinesHere);
        const sliceH = slice.length * lineH + boxPad * 2;
        const { ctx } = page;
        drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, sliceH, 16, '#FFFDF9', COLORS.softBorder, 1.8);

        ctx.fillStyle = COLORS.ink;
        ctx.font = draftFont;
        let dy = y + boxPad;
        for (const l of slice) {
          ctx.fillText(l, MARGIN_X + 28, dy);
          dy += lineH;
        }
        y += sliceH + 16;
        lineIndex += slice.length;
      }

      if (pkg.sopSection.detailsToPersonalise.length > 0) {
        ensureSpace(70);
        page.ctx.fillStyle = COLORS.ink;
        page.ctx.font = `700 19px ${FONT_SANS}`;
        page.ctx.fillText('Details to fill in yourself before submitting:', MARGIN_X, y);
        y += 30;

        const bulletFont = `400 18px ${FONT_SANS}`;
        for (const detail of pkg.sopSection.detailsToPersonalise) {
          const lines = wrap(`•  ${detail}`, bulletFont, CONTENT_W - 20);
          ensureSpace(lines.length * 25 + 6);
          page.ctx.fillStyle = COLORS.inkMuted;
          page.ctx.font = bulletFont;
          for (const l of lines) {
            page.ctx.fillText(l, MARGIN_X + 10, y);
            y += 25;
          }
        }
        y += 14;
      }
    } else if (pkg.sopSection.notesBullets.length > 0) {
      const noteFont = `400 18px ${FONT_SANS}`;
      const headerText =
        'Your personal essay bullet notes (open Step 4 Essay Helper and click "Write Draft" to expand into a full essay):';
      const headerLines = wrap(headerText, `600 18px ${FONT_SANS}`, CONTENT_W - 48);
      const bulletLineGroups = pkg.sopSection.notesBullets.map((b, i) =>
        wrap(`${i + 1}. ${b}`, noteFont, CONTENT_W - 48)
      );
      const totalLines =
        headerLines.length + bulletLineGroups.reduce((acc, g) => acc + g.length, 0);
      const boxH = totalLines * 26 + 44;

      ensureSpace(boxH);
      const { ctx } = page;
      drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, boxH, 16, COLORS.softSurface, COLORS.softBorder, 1.5);
      let ny = y + 20;
      ctx.fillStyle = COLORS.ink;
      ctx.font = `600 18px ${FONT_SANS}`;
      for (const l of headerLines) {
        ctx.fillText(l, MARGIN_X + 24, ny);
        ny += 26;
      }
      ny += 6;
      ctx.fillStyle = COLORS.inkMuted;
      ctx.font = noteFont;
      for (const group of bulletLineGroups) {
        for (const l of group) {
          ctx.fillText(l, MARGIN_X + 24, ny);
          ny += 26;
        }
      }
      y += boxH + 16;
    } else {
      const emptyMsg = pkg.requiresSop
        ? 'No essay draft generated yet. Open Step 4 (Essay Helper) to write a personal draft from 3–4 short points.'
        : 'No essay draft attached. This scholarship does not require an essay, or you can optionally prepare one in Step 4.';
      const lines = wrap(emptyMsg, `400 18px ${FONT_SANS}`, CONTENT_W - 48);
      const boxH = lines.length * 26 + 34;
      ensureSpace(boxH);
      const { ctx } = page;
      drawRoundedRect(ctx, MARGIN_X, y, CONTENT_W, boxH, 14, '#FAF8F6', COLORS.divider, 1.5);
      ctx.fillStyle = COLORS.inkMuted;
      ctx.font = `400 18px ${FONT_SANS}`;
      let ey = y + 18;
      for (const l of lines) {
        ctx.fillText(l, MARGIN_X + 24, ey);
        ey += 26;
      }
      y += boxH + 16;
    }
  }

  // =========================================================================
  // 8. Stamp Footers on All Pages & Build Multi-page PDF
  // =========================================================================
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    const { ctx } = p;
    ctx.strokeStyle = COLORS.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, FOOTER_Y - 14);
    ctx.lineTo(PAGE_W - MARGIN_X, FOOTER_Y - 14);
    ctx.stroke();

    ctx.fillStyle = COLORS.inkSubtle;
    ctx.font = `500 16px ${FONT_SANS}`;
    ctx.fillText(pkg.disclaimer, MARGIN_X, FOOTER_Y);

    const pageLabel = `Page ${idx + 1} of ${totalPages}`;
    ctx.font = `600 16px ${FONT_MONO}`;
    const pw = ctx.measureText(pageLabel).width;
    ctx.fillText(pageLabel, PAGE_W - MARGIN_X - pw, FOOTER_Y);
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: `${pkg.name} — ScholarSaathi Package`,
    subject: 'Scholarship Checklist, Steps & Statement of Purpose Summary',
    creator: 'ScholarSaathi',
  });

  const ptW = pdf.internal.pageSize.getWidth();
  const ptH = pdf.internal.pageSize.getHeight();

  pages.forEach((p, idx) => {
    if (idx > 0) pdf.addPage('a4', 'portrait');
    const imgData = p.canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 0, ptW, ptH, undefined, 'FAST');
  });

  const filename = sanitizePdfFilename(pkg.name);
  pdf.save(filename);

  return { filename, pageCount: totalPages };
}
