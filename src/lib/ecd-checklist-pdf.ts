import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  ECD_CHECKLIST_SECTIONS,
  ECD_OVERALL_LABELS,
  ecdStageLabel,
  ecdStatusLabel,
  summariseEcdRatings,
} from '@/lib/ecd-checklist'
import { isAndroidApp, saveBlobInApp } from '@/lib/native-app'
import { loadPdfLogo, PDF_BRAND } from '@/lib/pdf-brand'
import { RESULT_SLIP_SCHOOL_NAME } from '@/lib/result-sheet-pdf'
import type { EcdChecklist } from '@/types'

export type EcdChecklistPdfSheet = {
  sheet: EcdChecklist
  learnerName: string
  studentNumber?: string
  className?: string
  termName?: string
}

function fileSlug(value: string) {
  return value.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ecd-checklist'
}

/** One ECD development checklist per learner, as a PDF the office or parent can keep. */
export async function downloadEcdChecklistPdf(sheets: EcdChecklistPdfSheet[], fileName: string) {
  if (sheets.length === 0) throw new Error('Nothing to download')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
  const logo = await loadPdfLogo()
  sheets.forEach((sheet, index) => {
    if (index > 0) doc.addPage()
    paintChecklist(doc, sheet, logo)
  })
  const name = `${fileSlug(fileName)}.pdf`
  if (isAndroidApp()) {
    await saveBlobInApp(doc.output('blob'), name)
    return
  }
  doc.save(name)
}

function paintChecklist(
  doc: jsPDF,
  input: EcdChecklistPdfSheet,
  logo: { data: string; ratio: number } | null,
) {
  const { sheet } = input
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 14
  const contentWidth = pageWidth - margin * 2
  if (logo) {
    const h = 16
    const w = Math.min(22, h * logo.ratio)
    doc.addImage(logo.data, 'PNG', margin, 10, w, h, undefined, 'FAST')
  }
  doc.setTextColor(...PDF_BRAND)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  const title = doc.splitTextToSize(RESULT_SLIP_SCHOOL_NAME, contentWidth - 28) as string[]
  doc.text(title, pageWidth / 2, 14, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(70)
  doc.text('ECD learner development checklist', pageWidth / 2, 14 + title.length * 4.5, {
    align: 'center',
  })

  const summary = summariseEcdRatings(sheet.ratings)
  const identity = [
    ['Learner', input.learnerName || '—'],
    ['Student number', input.studentNumber || '—'],
    ['Class', [input.className, ecdStageLabel(sheet.stage)].filter(Boolean).join(' · ') || '—'],
    ['Term', input.termName || '—'],
    ['Assessed', sheet.assessedAt || '—'],
    ['Status', ecdStatusLabel(sheet.status)],
    ['Teacher', sheet.classTeacherName || '—'],
    [
      'Summary',
      `A ${summary.A} · D ${summary.D} · NY ${summary.NY} · NA ${summary.NA}${
        sheet.overall ? ` · ${ECD_OVERALL_LABELS[sheet.overall]}` : ''
      }`,
    ],
  ]
  autoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 1.2, textColor: 30 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 36, textColor: PDF_BRAND } },
    body: identity,
  })

  let cursor = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 70
  for (const section of ECD_CHECKLIST_SECTIONS) {
    const body = section.indicators.map((indicator) => [
      String(indicator.number),
      indicator.text,
      sheet.ratings[indicator.id] || '—',
    ])
    autoTable(doc, {
      startY: cursor + 4,
      margin: { left: margin, right: margin },
      head: [[{ content: `${section.part} — ${section.title}`, colSpan: 3 }]],
      body,
      styles: { fontSize: 8, cellPadding: 1.1, textColor: 30, overflow: 'linebreak' },
      headStyles: { fillColor: PDF_BRAND, textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10 },
        2: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      },
    })
    cursor = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursor
  }

  const notes = [
    ['Strengths', sheet.strengths],
    ['Areas requiring improvement', sheet.improvements],
    ['Intervention / remedial activities', sheet.interventions],
    ['Teacher comments', sheet.comments],
  ].filter((row): row is [string, string] => Boolean(row[1]?.trim()))
  if (notes.length > 0) {
    autoTable(doc, {
      startY: cursor + 6,
      margin: { left: margin, right: margin },
      head: [['Notes', '']],
      body: notes,
      styles: { fontSize: 8.5, cellPadding: 1.4, textColor: 30, overflow: 'linebreak' },
      headStyles: { fillColor: PDF_BRAND, textColor: 255 },
      columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' } },
    })
  }
}
