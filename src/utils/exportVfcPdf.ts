import { jsPDF } from 'jspdf';
import { UserProfile, VfcEntry } from '../types/vagus';

interface ExportVfcPdfOptions {
  entries: VfcEntry[];
  user?: UserProfile | null;
  getPhaseLabel: (weekNumber: number) => { title: string; description: string };
}

function normalizePdfText(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u0153/g, 'oe')
    .replace(/\u0152/g, 'OE')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u00b7/g, '|');
}

export function exportVfcWeeklyPdf({ entries, user, getPhaseLabel }: ExportVfcPdfOptions): void {
  if (entries.length === 0) return;

  const sorted = [...entries].sort((a, b) => a.weekNumber - b.weekNumber);
  const baseline = sorted[0];
  const latest = sorted[sorted.length - 1];
  const deltaLatest = sorted.length > 1 ? latest.restingVfcMs - baseline.restingVfcMs : null;

  const avgVfc = Math.round(
    sorted.reduce((sum, e) => sum + e.restingVfcMs, 0) / sorted.length
  );
  const avgStress = (
    sorted.reduce((sum, e) => sum + e.stressLevel, 0) / sorted.length
  ).toFixed(1);
  const avgSleep = (
    sorted.reduce((sum, e) => sum + e.sleepQuality, 0) / sorted.length
  ).toFixed(1);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182

  // 1. En-tête éditorial sombre avec liseré or
  doc.setFillColor(5, 13, 26); // #050d1a
  doc.rect(0, 0, pageWidth, 32, 'F');
  doc.setFillColor(212, 175, 55); // #d4af37
  doc.rect(0, 32, pageWidth, 1.2, 'F');

  doc.setTextColor(240, 200, 80);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(normalizePdfText('VAGALI CSD40° | CODE SERGE DESSEL® - LIVRE 5 : LE NERF VAGUE'), margin, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(normalizePdfText('Bilan Hebdomadaire - Suivi VFC (HRV), Stress & Sommeil'), margin, 19.5);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const todayStr = new Date().toLocaleDateString('fr-FR');
  const userLabel = user
    ? normalizePdfText(
        `${user.firstName} ${user.lastName}${
          typeof user.age === 'number' ? `, ${user.age} ans` : ''
        } (${user.email})`
      )
    : 'Suivi personnel local';
  doc.text(normalizePdfText(`Profil : ${userLabel}`), margin, 27);
  doc.text(normalizePdfText(`Édité le ${todayStr}`), pageWidth - margin, 27, { align: 'right' });

  let cursorY = 40;

  // 2. Cartes de synthèse (4 indicateurs)
  const cardGap = 4;
  const cardWidth = (contentWidth - cardGap * 3) / 4;
  const cardHeight = 20;

  const summaryCards = [
    {
      label: 'SEMAINES SUIVIES',
      value: `${sorted.length}`,
      sub: `De S${baseline.weekNumber} à S${latest.weekNumber}`,
    },
    {
      label: 'VFC ACTUELLE',
      value: `${latest.restingVfcMs} ms`,
      sub:
        deltaLatest === null
          ? 'Référence initiale'
          : `${deltaLatest >= 0 ? '+' : ''}${deltaLatest} ms vs S${baseline.weekNumber}`,
    },
    {
      label: 'VFC MOYENNE',
      value: `${avgVfc} ms`,
      sub: `Initiale : ${baseline.restingVfcMs} ms`,
    },
    {
      label: 'SOMMEIL / STRESS',
      value: `${avgSleep} / ${avgStress}`,
      sub: 'Moyennes sur 10',
    },
  ];

  summaryCards.forEach((card, idx) => {
    const x = margin + idx * (cardWidth + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, cursorY, cardWidth, cardHeight, 1.5, 1.5, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(normalizePdfText(card.label), x + 3, cursorY + 5.5);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(normalizePdfText(card.value), x + 3, cursorY + 12.2);

    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(normalizePdfText(card.sub), x + 3, cursorY + 17.2);
  });

  cursorY += cardHeight + 5;

  // Phase actuelle
  const latestPhase = getPhaseLabel(latest.weekNumber);
  doc.setFillColor(254, 249, 231);
  doc.setDrawColor(212, 175, 55);
  doc.roundedRect(margin, cursorY, contentWidth, 12, 1.5, 1.5, 'FD');
  doc.setTextColor(146, 110, 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(normalizePdfText(`Phase actuelle : ${latestPhase.title}`), margin + 3.5, cursorY + 5);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(normalizePdfText(latestPhase.description), margin + 3.5, cursorY + 9.5);

  cursorY += 18;

  // 3. Graphique vectoriel d'évolution temporelle (si >= 2 semaines)
  if (sorted.length >= 2) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(normalizePdfText('Trajectoire d\'évolution (VFC au repos, Sommeil & Stress)'), margin, cursorY);
    cursorY += 3;

    const chartBoxX = margin;
    const chartBoxY = cursorY;
    const chartBoxW = contentWidth;
    const chartBoxH = 58;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(chartBoxX, chartBoxY, chartBoxW, chartBoxH, 1.5, 1.5, 'FD');

    const padLeft = 14;
    const padRight = 11;
    const padTop = 8;
    const padBottom = 12;
    const plotX = chartBoxX + padLeft;
    const plotY = chartBoxY + padTop;
    const plotW = chartBoxW - padLeft - padRight;
    const plotH = chartBoxH - padTop - padBottom;

    const vfcVals = sorted.map((e) => e.restingVfcMs);
    const minVfc = Math.max(10, Math.floor((Math.min(...vfcVals) - 6) / 5) * 5);
    const maxVfc = Math.ceil((Math.max(...vfcVals) + 6) / 5) * 5;
    const vfcSpan = Math.max(10, maxVfc - minVfc);

    // Lignes horizontales de grille
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    for (let i = 0; i <= 4; i++) {
      const gy = plotY + (plotH * i) / 4;
      doc.line(plotX, gy, plotX + plotW, gy);
      const vfcTick = Math.round(maxVfc - (vfcSpan * i) / 4);
      doc.setTextColor(146, 110, 15);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text(`${vfcTick}`, plotX - 2, gy + 1.5, { align: 'right' });
    }

    // Axe droit (1..10)
    [1, 5, 10].forEach((scoreVal) => {
      const sy = plotY + plotH - ((scoreVal - 1) / 9) * plotH;
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(6.5);
      doc.text(`${scoreVal}/10`, plotX + plotW + 1.5, sy + 1.5);
    });

    const getX = (index: number) =>
      plotX + (index / Math.max(1, sorted.length - 1)) * plotW;
    const getVfcY = (ms: number) =>
      plotY + plotH - ((ms - minVfc) / vfcSpan) * plotH;
    const getScoreY = (score: number) =>
      plotY + plotH - ((score - 1) / 9) * plotH;

    // Courbe Stress (ambre, tirets)
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.45);
    for (let i = 0; i < sorted.length - 1; i++) {
      const x1 = getX(i);
      const y1 = getScoreY(sorted[i].stressLevel);
      const x2 = getX(i + 1);
      const y2 = getScoreY(sorted[i + 1].stressLevel);
      doc.line(x1, y1, x2, y2);
    }

    // Courbe Sommeil (bleu)
    doc.setDrawColor(2, 132, 199);
    doc.setLineWidth(0.45);
    for (let i = 0; i < sorted.length - 1; i++) {
      doc.line(
        getX(i),
        getScoreY(sorted[i].sleepQuality),
        getX(i + 1),
        getScoreY(sorted[i + 1].sleepQuality)
      );
    }

    // Courbe VFC (or foncé, principale)
    doc.setDrawColor(180, 130, 15);
    doc.setLineWidth(0.8);
    for (let i = 0; i < sorted.length - 1; i++) {
      doc.line(
        getX(i),
        getVfcY(sorted[i].restingVfcMs),
        getX(i + 1),
        getVfcY(sorted[i + 1].restingVfcMs)
      );
    }

    // Points & étiquettes VFC + abscisses semaines
    sorted.forEach((entry, idx) => {
      const x = getX(idx);
      const yVfc = getVfcY(entry.restingVfcMs);

      doc.setFillColor(180, 130, 15);
      doc.circle(x, yVfc, 1.1, 'F');

      // Étiquette valeur VFC (si espacement suffisant ou début/fin)
      if (sorted.length <= 14 || idx === 0 || idx === sorted.length - 1 || idx % 2 === 0) {
        doc.setTextColor(120, 85, 5);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.text(`${entry.restingVfcMs}`, x, Math.max(plotY + 3, yVfc - 2), { align: 'center' });
      }

      // Abscisse semaine
      if (sorted.length <= 16 || idx % Math.ceil(sorted.length / 12) === 0 || idx === sorted.length - 1) {
        doc.setTextColor(71, 85, 105);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.text(`S${entry.weekNumber}`, x, plotY + plotH + 4.5, { align: 'center' });
      }
    });

    // Légende du graphique
    const legendY = chartBoxY + chartBoxH - 2.8;
    doc.setFontSize(7);
    doc.setFillColor(180, 130, 15);
    doc.rect(plotX, legendY - 2, 4, 1.5, 'F');
    doc.setTextColor(51, 65, 85);
    doc.text('VFC repos (ms)', plotX + 5.5, legendY);

    doc.setFillColor(2, 132, 199);
    doc.rect(plotX + 36, legendY - 2, 4, 1.5, 'F');
    doc.text('Sommeil (/10)', plotX + 41.5, legendY);

    doc.setFillColor(217, 119, 6);
    doc.rect(plotX + 68, legendY - 2, 4, 1.5, 'F');
    doc.text('Stress (/10)', plotX + 73.5, legendY);

    cursorY = chartBoxY + chartBoxH + 8;
  }

  // 4. Tableau détaillé du journal hebdomadaire
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(normalizePdfText('Journal hebdomadaire détaillé'), margin, cursorY);
  cursorY += 3.5;

  const colWidths = [13, 21, 18, 17, 14, 16, 35, 48]; // somme = 182
  const headers = ['Sem.', 'Date', 'VFC', 'Delta S1', 'Stress', 'Sommeil', 'Phase', 'Observation'];

  const drawTableHeader = (y: number): number => {
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, y, contentWidth, 7.5, 'F');
    doc.setTextColor(240, 200, 80);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    let cx = margin + 2;
    headers.forEach((h, idx) => {
      doc.text(normalizePdfText(h), cx, y + 5);
      cx += colWidths[idx];
    });
    return y + 7.5;
  };

  cursorY = drawTableHeader(cursorY);

  sorted.forEach((entry, rowIdx) => {
    const delta = entry.restingVfcMs - baseline.restingVfcMs;
    const deltaStr =
      entry.weekNumber === baseline.weekNumber
        ? 'Réf.'
        : `${delta >= 0 ? '+' : ''}${delta} ms`;

    const phaseShort = getPhaseLabel(entry.weekNumber).title.split('·')[1]?.trim() ||
      getPhaseLabel(entry.weekNumber).title;

    const phaseLines = doc.splitTextToSize(normalizePdfText(phaseShort), colWidths[6] - 3);
    const noteLines = doc.splitTextToSize(
      normalizePdfText(entry.note || '-'),
      colWidths[7] - 3
    );
    const maxLines = Math.max(1, phaseLines.length, noteLines.length);
    const rowHeight = Math.max(7, maxLines * 3.8 + 3);

    if (cursorY + rowHeight > pageHeight - 18) {
      doc.addPage();
      cursorY = 16;
      cursorY = drawTableHeader(cursorY);
    }

    if (rowIdx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, cursorY, contentWidth, rowHeight, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, cursorY + rowHeight, margin + contentWidth, cursorY + rowHeight);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(15, 23, 42);
    let cx = margin + 2;

    doc.text(`S${entry.weekNumber}`, cx, cursorY + 4.8);
    cx += colWidths[0];

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(entry.date, cx, cursorY + 4.8);
    cx += colWidths[1];

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`${entry.restingVfcMs} ms`, cx, cursorY + 4.8);
    cx += colWidths[2];

    doc.setFont('helvetica', 'normal');
    if (entry.weekNumber === baseline.weekNumber) {
      doc.setTextColor(100, 116, 139);
    } else if (delta >= 0) {
      doc.setTextColor(5, 150, 105);
    } else {
      doc.setTextColor(217, 119, 6);
    }
    doc.text(normalizePdfText(deltaStr), cx, cursorY + 4.8);
    cx += colWidths[3];

    doc.setTextColor(180, 83, 9);
    doc.text(`${entry.stressLevel}/10`, cx, cursorY + 4.8);
    cx += colWidths[4];

    doc.setTextColor(3, 105, 161);
    doc.text(`${entry.sleepQuality}/10`, cx, cursorY + 4.8);
    cx += colWidths[5];

    doc.setTextColor(51, 65, 85);
    doc.setFontSize(7.2);
    doc.text(phaseLines, cx, cursorY + 4.6);
    cx += colWidths[6];

    doc.text(noteLines, cx, cursorY + 4.6);

    cursorY += rowHeight;
  });

  // 5. Pied de page sur chaque page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      normalizePdfText(
        "VAGALI CSD40° - Outil d'éducation à la santé (Code Serge Dessel® Livre 5). Ne remplace pas un avis médical."
      ),
      margin,
      pageHeight - 8.5
    );
    doc.text(`Page ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 8.5, { align: 'right' });
  }

  doc.save(`vagali-csd40-bilan-vfc-${new Date().toISOString().slice(0, 10)}.pdf`);
}
