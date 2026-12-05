import { apiFetch } from '@/services/api/http-client'
import { mockRequest, USE_MOCK_API } from '@/services/api/client'
import type {
  AttendanceStatus,
  StudentPortalAttendance,
  StudentPortalBundle,
  StudentPortalExam,
  StudentResultPeriod,
} from '@/types'

export type StudentPortalService = {
  get(): Promise<StudentPortalBundle>
  acknowledgePromotion(): Promise<{ ok: true }>
}

const apiStudentPortalService: StudentPortalService = {
  get: () => apiFetch<StudentPortalBundle>('/api/v1/portal', { skipCache: true }),
  acknowledgePromotion: () =>
    apiFetch<{ ok: true }>('/api/v1/portal/promotion-welcome', { method: 'POST' }),
}

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

/** Weekday register marks from term start to today, deterministic so the demo is stable. */
function demoAttendance(termStart: string): StudentPortalAttendance {
  const records: StudentPortalAttendance['records'] = []
  const today = isoDate(new Date())
  const cursor = new Date(`${termStart}T12:00:00Z`)
  let n = 0
  while (isoDate(cursor) <= today) {
    const day = cursor.getUTCDay()
    if (day !== 0 && day !== 6) {
      n++
      const status: AttendanceStatus =
        n % 29 === 0 ? 'EXCUSED' : n % 17 === 0 ? 'ABSENT' : n % 11 === 0 ? 'LATE' : 'PRESENT'
      records.push({ date: isoDate(cursor), status })
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  records.reverse()
  const count = (s: AttendanceStatus) => records.filter((r) => r.status === s).length
  const present = count('PRESENT')
  const late = count('LATE')
  const absent = count('ABSENT')
  const excused = count('EXCUSED')
  const total = records.length
  return {
    records,
    present,
    late,
    absent,
    excused,
    rate: total > 0 ? ((present + late) / total) * 100 : null,
  }
}

function demoBundle(): StudentPortalBundle {
  const now = new Date()
  const year = now.getFullYear()
  const termStart = `${year}-09-08`
  const monthKey = (offset: number) => {
    const d = new Date(year, now.getMonth() - offset, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  }
  const monthLabel = (key: string) =>
    new Date(`${key}-01T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

  const latest = [
    { subject: 'Mathematics', score: 82, grade: 'A', comment: 'Strong work on calculus — keep practising proofs.' },
    { subject: 'Biology', score: 91, grade: 'A', comment: 'Excellent practical write-ups.' },
    { subject: 'Computer Science', score: 88, grade: 'A', comment: 'Clean, well-structured code.' },
    { subject: 'Chemistry', score: 79, grade: 'B', comment: 'Revise organic reaction mechanisms.' },
    { subject: 'English Language', score: 87, grade: 'A' },
  ]
  const previous = [
    { subject: 'Mathematics', score: 78, grade: 'B' },
    { subject: 'Biology', score: 89, grade: 'A' },
    { subject: 'Computer Science', score: 85, grade: 'A' },
    { subject: 'Chemistry', score: 74, grade: 'B' },
    { subject: 'English Language', score: 83, grade: 'A' },
  ]
  const avg = (rows: { score: number }[]) => rows.reduce((s, r) => s + r.score, 0) / rows.length
  const thisMonth = monthKey(0)
  const lastMonth = monthKey(1)

  const exams: StudentPortalExam[] = [
    ...latest.map((r, i) => ({
      id: `ex-${thisMonth}-${i}`,
      name: `${monthLabel(thisMonth).split(' ')[0]} test`,
      subject: r.subject,
      type: 'MONTHLY',
      termName: 'Term 3',
      month: thisMonth,
      maxScore: 100,
      status: 'RESULTS_OUT' as const,
      score: r.score,
      grade: r.grade,
    })),
    ...['Mathematics', 'Physics', 'Biology'].map((subject, i) => ({
      id: `ex-mock-${i}`,
      name: 'A-Level mock examination',
      subject,
      type: 'MOCK',
      termName: 'Term 3',
      maxScore: 100,
      status: 'MARKING' as const,
    })),
  ]

  const teacherOf: Record<string, string> = {
    Mathematics: 'Mr T. Ncube',
    Biology: 'Dr P. Mutasa',
    'Computer Science': 'Mr K. Dube',
    Chemistry: 'Mrs L. Sibanda',
    'English Language': 'Mrs R. Chikore',
  }
  const grade = (pct: number) => (pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'E')
  const sheet = (
    id: string,
    kind: StudentResultPeriod['kind'],
    label: string,
    sortKey: string,
    basis: string,
    rows: { subject: string; score: number; grade?: string; comment?: string }[],
    classTeacherComment?: string,
  ): StudentResultPeriod => {
    const full = rows.map((r) => ({
      subject: r.subject,
      score: r.score,
      maxScore: 100,
      percent: r.score,
      grade: r.grade ?? grade(r.score),
      teacherName: teacherOf[r.subject],
      comment: r.comment,
    }))
    const papers = full.map((r, i) => ({
      id: `${id}-${i}`,
      subject: r.subject,
      title: label,
      satOn: sortKey.length >= 10 ? sortKey.slice(0, 10) : sortKey.slice(0, 7),
      publishedAt: `${year}-10-01T08:00:00.000Z`,
      score: r.score,
      maxScore: r.maxScore,
      percent: r.percent,
      grade: r.grade,
      teacherName: r.teacherName,
      comment: r.comment,
    }))
    const average = avg(full)
    return {
      id,
      kind,
      label,
      year: String(year),
      sortKey,
      basis,
      papers,
      rows: full,
      average,
      averageGrade: grade(average),
      classTeacherComment,
    }
  }
  const term2Rows = previous.map((r, i) => ({
    subject: r.subject,
    score: r.score - 2,
    comment: ['Good steady progress.', 'Outstanding understanding of genetics.', 'Excellent project work.', 'Needs more practice with calculations.', 'Well-argued essays.'][i],
  }))
  const term3Rows = latest.map((r, i) => ({ subject: r.subject, score: Math.round(((r.score + previous[i]!.score) / 2) * 10) / 10, comment: r.comment }))
  const term2Comment = 'A very good term, Tawanda. Keep aiming high in Chemistry.'
  const term3Comment = 'Tawanda is a focused, respectful learner. Keep up the consistency into the final exams.'
  const resultPeriods: StudentResultPeriod[] = [
    sheet('MONTHLY', 'MONTHLY', 'Monthly tests', thisMonth, 'Monthly tests', latest, term3Comment),
    sheet('WEEKLY', 'WEEKLY', 'Weekly tests', lastMonth, 'Weekly tests', previous),
    sheet('TERMLY', 'TERMLY', 'End of term tests', `${year}-09-08`, 'End of term tests', term2Rows, term2Comment),
    sheet('MOCK', 'MOCK', 'Mock tests', `${year}-08-15`, 'Mock tests', term3Rows),
    sheet(
      'DAILY',
      'DAILY',
      'Daily exercises',
      `${year}-10-03`,
      'Daily exercises',
      latest.slice(0, 2).map((r) => ({ subject: r.subject, score: r.score, comment: r.comment })),
    ),
  ]

  return {
    generatedAt: now.toISOString(),
    school: {
      name: 'Viste High School',
      motto: 'Excellence through knowledge',
      address: 'Harare, Zimbabwe',
      phone: '+263 24 270 0000',
      email: 'info@viste.school',
    },
    resultPeriods,
    profile: {
      id: 'demo-student',
      studentNumber: 'VST-2021-0147',
      admissionNumber: 'ADM-0147',
      firstName: 'Tawanda',
      lastName: 'Moyo',
      dateOfBirth: '2008-03-14',
      gender: 'Male',
      email: 'tawanda.moyo@students.viste.school',
      phone: '+263 77 123 4567',
      address: '12 Samora Machel Ave, Harare',
      admissionDate: '2021-01-12',
      status: 'ACTIVE',
      residency: 'BOARDER',
      className: 'Form 6 A',
      levelName: 'Form 6',
      classTeacherName: 'Mrs R. Chikore',
      houseName: 'Kariba',
      guardians: [
        {
          name: 'Grace Moyo',
          relationship: 'Mother',
          phone: '+263 77 987 6543',
          email: 'grace.moyo@example.com',
          emergencyContact: true,
        },
        {
          name: 'Tendai Moyo',
          relationship: 'Father',
          phone: '+263 71 555 0192',
          email: 'tendai.moyo@example.com',
        },
      ],
    },
    term: { id: 'demo-term-3', name: 'Term 3', startDate: termStart, endDate: `${year}-12-04` },
    subjects: [
      { id: 's1', code: 'MATH', name: 'Mathematics', category: 'Sciences', teachers: ['Mr T. Ncube'] },
      { id: 's2', code: 'BIO', name: 'Biology', category: 'Sciences', teachers: ['Dr P. Mutasa'] },
      { id: 's3', code: 'CS', name: 'Computer Science', category: 'Technology', teachers: ['Mr K. Dube'] },
      { id: 's4', code: 'CHEM', name: 'Chemistry', category: 'Sciences', teachers: ['Mrs L. Sibanda'] },
      { id: 's5', code: 'ENG', name: 'English Language', category: 'Languages', teachers: ['Mrs R. Chikore'] },
    ],
    attendance: demoAttendance(termStart),
    results: {
      studentId: 'demo-student',
      studentName: 'Tawanda Moyo',
      className: 'Form 6 A',
      streamName: 'A',
      academicYear: String(year),
      term: 'Term 3',
      accessState: 'RESULTS_AVAILABLE',
      subjects: latest.map(({ subject, ...r }) => ({ ...r, name: subject, type: 'MONTHLY' })),
      monthly: [
        {
          month: thisMonth,
          label: monthLabel(thisMonth),
          rows: latest.map((r) => ({ ...r, maxScore: 100 })),
          average: avg(latest),
        },
        {
          month: lastMonth,
          label: monthLabel(lastMonth),
          rows: previous.map((r) => ({ ...r, maxScore: 100 })),
          average: avg(previous),
        },
      ],
      termly: [
        {
          termId: 'demo-term-2',
          termName: 'Term 2',
          rows: previous.map((r) => ({ ...r, score: r.score - 2, maxScore: 100 })),
          average: avg(previous) - 2,
        },
      ],
      overallAverage: 87.4,
      teacherComment: 'Tawanda is a focused, respectful learner. Keep up the consistency into the final exams.',
    },
    fees: {
      currency: 'USD',
      invoices: [
        {
          id: 'inv-3',
          studentId: 'demo-student',
          number: 'INV-2026-0147-3',
          dueDate: `${year}-10-15`,
          total: 650,
          paid: 450,
          status: 'PARTIAL',
          termName: 'Term 3',
          category: 'BOARDING',
        },
        {
          id: 'inv-2',
          studentId: 'demo-student',
          number: 'INV-2026-0147-2',
          dueDate: `${year}-05-20`,
          total: 650,
          paid: 650,
          status: 'PAID',
          termName: 'Term 2',
          category: 'BOARDING',
        },
      ],
      payments: [
        {
          id: 'pay-3',
          studentId: 'demo-student',
          invoiceId: 'inv-3',
          amount: 450,
          method: 'EcoCash',
          status: 'CONFIRMED',
          paidAt: `${year}-09-10`,
          receiptNumber: 'RCP-00921',
        },
        {
          id: 'pay-2',
          studentId: 'demo-student',
          invoiceId: 'inv-2',
          amount: 650,
          method: 'Bank transfer',
          status: 'CONFIRMED',
          paidAt: `${year}-05-12`,
          receiptNumber: 'RCP-00613',
        },
      ],
      billed: 1300,
      paid: 1100,
      balance: 200,
      cleared: false,
      nextDueDate: `${year}-10-15`,
    },
    exams,
    announcements: [
      {
        id: 'an-1',
        title: 'A-Level mock examinations',
        body: 'Mock examinations begin on Monday 12 October. Collect your timetable from the exams office and bring your student card to every paper.',
        audience: ['Students'],
        status: 'PUBLISHED',
        publishedAt: `${year}-09-25T08:00:00.000Z`,
        author: 'Exams Office',
      },
      {
        id: 'an-2',
        title: 'Inter-house athletics',
        body: 'Inter-house athletics finals take place this Friday from 13:00. All boarders report to the sports field by 12:30.',
        audience: ['Students', 'Teachers'],
        status: 'PUBLISHED',
        publishedAt: `${year}-09-21T09:30:00.000Z`,
        author: 'Sports Department',
      },
      {
        id: 'an-3',
        title: 'Library opening hours',
        body: 'The library now stays open until 19:00 on weekdays for exam revision.',
        audience: ['Students'],
        status: 'PUBLISHED',
        publishedAt: `${year}-09-15T07:00:00.000Z`,
        author: 'Librarian',
      },
    ],
    documents: [
      {
        id: 'doc-demo-1',
        fileName: 'Term 2 report card.pdf',
        mimeType: 'application/pdf',
        fileType: 'report_pdf',
        sizeBytes: 184_320,
        uploadedAt: `${year}-08-02T10:00:00.000Z`,
      },
      {
        id: 'doc-demo-2',
        fileName: 'Science Olympiad certificate.pdf',
        mimeType: 'application/pdf',
        fileType: 'certificate',
        sizeBytes: 96_512,
        uploadedAt: `${year}-06-18T10:00:00.000Z`,
      },
    ],
    activities: {
      sports: [
        { id: 'sp-1', name: 'Basketball', description: 'Senior boys first team', coachName: 'Mr S. Banda' },
        { id: 'sp-2', name: 'Athletics', description: '400 m and relay', coachName: 'Ms N. Zhou' },
      ],
      clubs: [
        { id: 'cl-1', name: 'Coding Club', type: 'CLUB', description: 'Weekly programming challenges' },
        { id: 'cl-2', name: 'Debate Society', type: 'SOCIETY' },
      ],
      house: { name: 'Kariba', color: '#2563eb' },
    },
  }
}

const mockStudentPortalService: StudentPortalService = {
  get: () => mockRequest(demoBundle()),
  acknowledgePromotion: () => mockRequest({ ok: true as const }),
}

export const studentPortalService: StudentPortalService = USE_MOCK_API
  ? mockStudentPortalService
  : apiStudentPortalService
