import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Pencil, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/shared/page-header'
import { LoadingState } from '@/components/shared/loading-state'
import { StatusBadge } from '@/components/shared/status-badge'
import { Alert } from '@/components/shared/alert'
import {
  GuardianEditorForm,
  StudentEditorForm,
  guardianToFormValues,
  studentToFormValues,
  type GuardianFormValues,
  type StudentFormValues,
} from '@/components/shared/student-editor-form'
import { StudentPortalAccessCard } from '@/components/shared/student-portal-access-card'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/auth-context'
import { notify } from '@/lib/notify'
import { canEditStudentLimited, canManageStudents } from '@/lib/roles'
import { educationLevelName } from '@/lib/education-levels'
import { isEcdEducationLevel } from '@/lib/ecd-checklist'
import { EcdResultsSheet } from '@/components/shared/ecd-checklist-ticks'
import {
  balanceForBillingPeriod,
  currentBillingTerm,
  currentMonthPeriod,
  feeCategoryFor,
  feeCategoryLabel,
  paymentPlanLabel,
} from '@/lib/fees'
import { catalogService, studentService } from '@/services/api'
import { formatCurrency, formatDate, fullName } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Field } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type {
  AttendanceRecord,
  Guardian,
  Invoice,
  Mark,
  SchoolClass,
  Stream,
  Student,
  Subject,
} from '@/types'

export function StudentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const fullAccess = user ? canManageStudents(user.role) : false
  const canEdit = user ? canEditStudentLimited(user.role) : false

  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [student, setStudent] = useState<Student | undefined>()
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [terms, setTerms] = useState<import('@/types').Term[]>([])
  const [streams, setStreams] = useState<Stream[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [sports, setSports] = useState<import('@/types').Sport[]>([])
  const [clubs, setClubs] = useState<import('@/types').ClubActivity[]>([])
  const [houses, setHouses] = useState<import('@/types').House[]>([])
  const [exemptions, setExemptions] = useState<import('@/types').StudentExemption[]>([])
  const [scholarships, setScholarships] = useState<import('@/types').StudentScholarship[]>([])
  const [transfers, setTransfers] = useState<import('@/types').ClassTransfer[]>([])
  const [allGuardians, setAllGuardians] = useState<Guardian[]>([])
  const [guardians, setGuardians] = useState<Guardian[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [marks, setMarks] = useState<Mark[]>([])
  const [assessments, setAssessments] = useState<import('@/types').Assessment[]>([])
  const [ecdSheets, setEcdSheets] = useState<import('@/types').EcdChecklist[]>([])

  const [editOpen, setEditOpen] = useState(false)
  const [guardianOpen, setGuardianOpen] = useState(false)
  const [exemptionOpen, setExemptionOpen] = useState(false)
  const [scholarshipOpen, setScholarshipOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null)
  const [form, setForm] = useState<StudentFormValues>(studentToFormValues())
  const [guardianForm, setGuardianForm] = useState<GuardianFormValues>(guardianToFormValues())
  const [saving, setSaving] = useState(false)
  const [exemptionForm, setExemptionForm] = useState({
    type: 'SUBJECT' as import('@/types').ExemptionType,
    targetLabel: '',
    reason: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    notes: '',
  })
  const [scholarshipForm, setScholarshipForm] = useState({
    grantor: '',
    termId: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: '',
    feeCoveragePercent: '100',
    benefits: [] as import('@/types').ScholarshipBenefit[],
    otherBenefits: '',
    notes: '',
  })
  const [toClassId, setToClassId] = useState('')
  const [transferReason, setTransferReason] = useState('')

  useEffect(() => {
    if (!id) return
    Promise.all([
      studentService.getById(id),
      catalogService.getTermsAndClasses(),
      catalogService.getStreams(),
      catalogService.getSubjects(),
      catalogService.getSports?.() ?? Promise.resolve([]),
      catalogService.getClubs?.() ?? Promise.resolve([]),
      catalogService.getHouses?.() ?? Promise.resolve([]),
      catalogService.getGuardians().catch(() => [] as import('@/types').Guardian[]),
      catalogService.getAttendance(),
      catalogService.getInvoices(),
      catalogService.getMarks(undefined, id),
      catalogService.getAssessments().catch(() => [] as import('@/types').Assessment[]),
      studentService.listExemptions?.(id) ?? Promise.resolve([]),
      studentService.listScholarships?.(id) ?? Promise.resolve([]),
      studentService.listTransfers?.(id) ?? Promise.resolve([]),
    ]).then(([s, schoolCatalog, st, sub, sp, cl, ho, g, a, inv, m, assessments, ex, sch, xf]) => {
      setStudent(s)
      setClasses(schoolCatalog.classes)
      setTerms(schoolCatalog.terms)
      setStreams(st)
      setSubjects(sub)
      setSports(sp)
      setClubs(cl)
      setHouses(ho)
      setAllGuardians(g)
      setGuardians(g.filter((x) => s?.guardianIds.includes(x.id)))
      setAttendance(a.filter((x) => x.studentId === id))
      setInvoices(inv.filter((x) => x.studentId === id))
      setMarks(m.filter((x) => x.studentId === id))
      setAssessments(assessments)
      setExemptions(ex)
      setScholarships(sch)
      setTransfers(xf)
      setLoading(false)
    })
  }, [id])

  useEffect(() => {
    if (!student || terms.length === 0) {
      setEcdSheets([])
      return
    }
    const studentClass = classes.find((c) => c.id === student.classId)
    const ecd =
      isEcdEducationLevel(student.educationLevelId) ||
      isEcdEducationLevel(studentClass?.educationLevelId) ||
      /\becd\b/i.test(studentClass?.name ?? '') ||
      /\becd\b/i.test(studentClass?.level ?? '')
    if (!ecd) {
      setEcdSheets([])
      return
    }
    let cancelled = false
    void Promise.all(
      terms.map((term) =>
        catalogService.getEcdChecklist(student.id, term.id).catch(() => null),
      ),
    ).then((rows) => {
      if (!cancelled) setEcdSheets(rows.filter((row): row is NonNullable<typeof row> => Boolean(row)))
    })
    return () => {
      cancelled = true
    }
  }, [student, terms, classes])

  const isClassTeacherOfStudent = Boolean(
    user?.staffId &&
      student &&
      classes.find((c) => c.id === student.classId)?.classTeacherId === user.staffId,
  )

  function openStudentEdit() {
    if (!student) return
    setForm(studentToFormValues(student))
    setEditOpen(true)
  }

  function openGuardianEdit(guardian: Guardian) {
    setEditingGuardian(guardian)
    setGuardianForm(guardianToFormValues(guardian))
    setGuardianOpen(true)
  }

  async function saveStudent() {
    if (!student) return
    if (fullAccess && (!form.firstName.trim() || !form.lastName.trim())) {
      notify.error('First and last name are required')
      return
    }
    setSaving(true)
    try {
      const patch = fullAccess
        ? {
            firstName: form.firstName.trim(),
            middleName: form.middleName.trim() || undefined,
            lastName: form.lastName.trim(),
            dateOfBirth: form.dateOfBirth,
            gender: form.gender,
            email: form.email.trim() || undefined,
            phone: form.phone.trim() || undefined,
            address: form.address.trim() || '—',
            admissionDate: form.admissionDate,
            status: form.status,
            residency: form.residency,
            paymentPlan: form.paymentPlan,
            streamId: form.streamId,
            educationLevelId: form.educationLevelId || undefined,
            academicYearId: form.academicYearId || undefined,
            termId: form.termId || undefined,
            subjectIds: form.subjectIds,
            sportIds: form.sportIds,
            clubIds: form.clubIds,
            houseId: form.houseId || undefined,
            guardianIds: form.guardianIds,
            studentNumber: form.studentNumber.trim() || student.studentNumber,
            admissionNumber: form.admissionNumber.trim() || student.admissionNumber,
          }
        : isClassTeacherOfStudent
          ? {
              middleName: form.middleName.trim() || undefined,
              phone: form.phone.trim() || undefined,
              email: form.email.trim() || undefined,
              address: form.address.trim() || student.address,
              houseId: form.houseId || undefined,
              sportIds: form.sportIds,
              clubIds: form.clubIds,
            }
          : {
              phone: form.phone.trim() || undefined,
              address: form.address.trim() || student.address,
            }

      const updated = await notify.process(() => studentService.update(student.id, patch), {
        loading: 'Saving student…',
        success: fullAccess
          ? 'Student profile updated'
          : isClassTeacherOfStudent
            ? 'Class student details updated'
            : 'Contact details updated',
      })
      setStudent(updated)
      setGuardians(allGuardians.filter((x) => updated.guardianIds.includes(x.id)))
      setEditOpen(false)
      if (fullAccess) {
        void catalogService
          .getInvoices()
          .then((inv) => setInvoices(inv.filter((x) => x.studentId === updated.id)))
          .catch(() => undefined)
      }
    } finally {
      setSaving(false)
    }
  }

  async function saveGuardian() {
    if (!editingGuardian || !student) return
    if (!guardianForm.firstName.trim() || !guardianForm.lastName.trim()) {
      notify.error('Guardian name is required')
      return
    }
    setSaving(true)
    try {
      const updated = await notify.process(
        () =>
          catalogService.updateGuardian(editingGuardian.id, {
            firstName: guardianForm.firstName.trim(),
            lastName: guardianForm.lastName.trim(),
            relationship: guardianForm.relationship.trim() || 'Parent',
            email: guardianForm.email.trim(),
            phone: guardianForm.phone.trim(),
            address: guardianForm.address.trim() || '—',
            occupation: guardianForm.occupation.trim() || undefined,
            emergencyContact: guardianForm.emergencyContact,
          }),
        {
          loading: 'Saving guardian…',
          success: 'Guardian details updated',
        },
      )
      setAllGuardians((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
      setGuardians((prev) => prev.map((g) => (g.id === updated.id ? updated : g)))
      setGuardianOpen(false)
      setEditingGuardian(null)
    } finally {
      setSaving(false)
    }
  }

  async function saveExemption() {
    if (!student || !studentService.createExemption) return
    if (!exemptionForm.targetLabel.trim() || !exemptionForm.reason.trim()) {
      notify.error('Target and reason are required')
      return
    }
    setSaving(true)
    try {
      const created = await notify.process(
        () =>
          studentService.createExemption!(student.id, {
            type: exemptionForm.type,
            targetLabel: exemptionForm.targetLabel.trim(),
            reason: exemptionForm.reason.trim(),
            startDate: exemptionForm.startDate,
            endDate: exemptionForm.endDate || undefined,
            notes: exemptionForm.notes.trim() || undefined,
          }),
        { loading: 'Creating exemption…', success: 'Exemption recorded' },
      )
      setExemptions((prev) => [created, ...prev])
      setExemptionOpen(false)
    } finally {
      setSaving(false)
    }
  }

  async function saveScholarship() {
    if (!student || !studentService.createScholarship) return
    if (!scholarshipForm.grantor.trim() || (!scholarshipForm.termId && !scholarshipForm.startDate)) {
      notify.error('Grantor and coverage period are required')
      return
    }
    const selectedTerm = terms.find((term) => term.id === scholarshipForm.termId)
    if (scholarshipForm.termId && !selectedTerm) {
      notify.error('Select a valid school term')
      return
    }
    setSaving(true)
    try {
      const created = await notify.process(
        () =>
          studentService.createScholarship!(student.id, {
            grantor: scholarshipForm.grantor.trim(),
            termId: selectedTerm?.id,
            startDate: selectedTerm?.startDate ?? scholarshipForm.startDate,
            endDate: selectedTerm?.endDate ?? (scholarshipForm.endDate || undefined),
            feeCoveragePercent: Number(scholarshipForm.feeCoveragePercent),
            benefits: scholarshipForm.benefits,
            otherBenefits: scholarshipForm.otherBenefits.trim() || undefined,
            notes: scholarshipForm.notes.trim() || undefined,
          }),
        { loading: 'Recording scholarship…', success: 'Scholarship recorded' },
      )
      setScholarships((prev) => [created, ...prev])
      setScholarshipOpen(false)
    } finally {
      setSaving(false)
    }
  }

  async function deactivateScholarship(grant: import('@/types').StudentScholarship) {
    if (!student || !studentService.deactivateScholarship) return
    setSaving(true)
    try {
      const updated = await notify.process(
        () => studentService.deactivateScholarship!(student.id, grant.id),
        { loading: 'Ending scholarship…', success: 'Scholarship ended' },
      )
      setScholarships((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
    } finally {
      setSaving(false)
    }
  }

  async function confirmTransfer() {
    if (!student || !toClassId || !studentService.transfer) return
    setSaving(true)
    try {
      const result = await notify.process(
        () =>
          studentService.transfer!({
            studentId: student.id,
            toClassId,
            reason: transferReason.trim() || undefined,
          }),
        { loading: 'Transferring…', success: 'Student transferred' },
      )
      setStudent(result.student)
      setTransfers((prev) => [result.transfer, ...prev])
      setTransferOpen(false)
    } finally {
      setSaving(false)
    }
  }

  async function deleteStudentRecord() {
    if (!student) return
    const ok = window.confirm(
      `Permanently delete ${fullName(student)}? This cannot be undone.`,
    )
    if (!ok) return
    setDeleting(true)
    try {
      await notify.process(() => studentService.remove!(student.id), {
        loading: 'Deleting student…',
        success: 'Student deleted',
        error: 'Could not delete student',
      })
      navigate('/students')
    } finally {
      setDeleting(false)
    }
  }

  async function deleteGuardianRecord(guardian: Guardian) {
    const ok = window.confirm(
      `Delete guardian ${guardian.firstName} ${guardian.lastName}? They will be unlinked from all students.`,
    )
    if (!ok) return
    setSaving(true)
    try {
      await notify.process(() => catalogService.deleteGuardian(guardian.id), {
        loading: 'Deleting guardian…',
        success: 'Guardian deleted',
        error: 'Could not delete guardian',
      })
      setGuardians((prev) => prev.filter((g) => g.id !== guardian.id))
      setAllGuardians((prev) => prev.filter((g) => g.id !== guardian.id))
      if (student) {
        setStudent({
          ...student,
          guardianIds: student.guardianIds.filter((gid) => gid !== guardian.id),
        })
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState message="Loading student profile…" />
  if (!student) {
    return (
      <Alert title="Student not found" tone="danger">
        <Link to="/students" className="underline">
          Back to students
        </Link>
      </Alert>
    )
  }

  const studentClass = classes.find((c) => c.id === student.classId)
  const cls = studentClass?.name ?? '—'
  const showEcdChecklist =
    isEcdEducationLevel(student.educationLevelId) ||
    isEcdEducationLevel(studentClass?.educationLevelId) ||
    /\becd\b/i.test(studentClass?.name ?? '') ||
    /\becd\b/i.test(studentClass?.educationLevelId ?? '') ||
    /\becd\b/i.test(studentClass?.level ?? '')
  const present = attendance.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length
  const attendancePct = attendance.length
    ? Math.round((present / attendance.length) * 100)
    : 0
  const billingTerm = currentBillingTerm(terms)
  const outstanding = balanceForBillingPeriod(
    invoices,
    billingTerm?.id,
    currentMonthPeriod(),
  )
  const enrolledSubjects = subjects.filter((s) => student.subjectIds.includes(s.id))

  return (
    <div>
      <PageHeader
        title={fullName(student)}
        description={`${student.admissionNumber} · ${cls}`}
        breadcrumbs={[
          { label: 'Home', to: '/dashboard' },
          { label: 'Students', to: '/students' },
          { label: fullName(student) },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            {canEdit ? (
              <Button onClick={openStudentEdit}>
                <Pencil className="h-4 w-4" />
                {fullAccess
                  ? 'Edit profile'
                  : isClassTeacherOfStudent
                    ? 'Update student'
                    : 'Update contact'}
              </Button>
            ) : null}
            {fullAccess ? (
              <>
                <Button variant="outline" onClick={() => setExemptionOpen(true)}>
                  Add exemption
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setScholarshipForm({
                      grantor: '',
                      termId: currentBillingTerm(terms)?.id ?? '',
                      startDate: new Date().toISOString().slice(0, 10),
                      endDate: '',
                      feeCoveragePercent: '100',
                      benefits: [],
                      otherBenefits: '',
                      notes: '',
                    })
                    setScholarshipOpen(true)
                  }}
                >
                  Add scholarship
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setToClassId(classes.find((c) => c.id !== student.classId)?.id ?? '')
                    setTransferReason('')
                    setTransferOpen(true)
                  }}
                >
                  Transfer
                </Button>
                <Button
                  variant="destructive"
                  loading={deleting}
                  onClick={() => void deleteStudentRecord()}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </>
            ) : null}
            {showEcdChecklist ? (
              <Button variant="outline" asChild>
                <Link
                  to={`/ecd-checklist?classId=${student.classId}&studentId=${student.id}`}
                >
                  ECD checklist
                </Link>
              </Button>
            ) : null}
            <Button variant="outline" asChild>
              <Link to="/students">Back</Link>
            </Button>
          </div>
        }
      />

      <div className="mb-5 flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Avatar name={fullName(student)} className="h-14 w-14 text-base" />
          <div>
            <p className="text-lg font-semibold tracking-tight">{fullName(student)}</p>
            <p className="text-sm text-muted-foreground">
              Admitted {formatDate(student.admissionDate)} · {student.gender}
            </p>
          </div>
        </div>
        <StatusBadge status={student.status} />
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="academic">Academic</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="fees">Fees</TabsTrigger>
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="guardians">Guardians</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 pt-2">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Contact
            </h3>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd>{student.email ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Phone</dt>
                <dd>{student.phone ?? '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">Address</dt>
                <dd>{student.address || '—'}</dd>
              </div>
            </dl>
          </section>

          <section className="space-y-2 border-t border-border/60 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Placement
            </h3>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Class</dt>
                <dd>
                  {cls}
                  {educationLevelName(student.educationLevelId) !== '—'
                    ? ` · ${educationLevelName(student.educationLevelId)}`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Admission no.</dt>
                <dd>{student.admissionNumber}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Student type</dt>
                <dd>
                  {feeCategoryLabel(
                    feeCategoryFor(
                      student.residency,
                      student.educationLevelId ||
                        classes.find((c) => c.id === student.classId)?.educationLevelId,
                    ),
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Payment plan</dt>
                <dd>{paymentPlanLabel(student.paymentPlan)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Date of birth</dt>
                <dd>{formatDate(student.dateOfBirth)}</dd>
              </div>
              {student.houseId ? (
                <div>
                  <dt className="text-muted-foreground">House</dt>
                  <dd>{houses.find((h) => h.id === student.houseId)?.name ?? student.houseId}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="space-y-2 border-t border-border/60 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Quick stats
            </h3>
            <ul className="space-y-1.5 text-sm">
              <li>Attendance {attendancePct}%</li>
              <li>
                Current term balance {formatCurrency(outstanding)}
                {billingTerm ? ` · ${billingTerm.name}` : ''}
              </li>
              <li>{enrolledSubjects.length} enrolled subjects</li>
            </ul>
          </section>

          {fullAccess ? (
            <StudentPortalAccessCard studentId={student.id} studentName={fullName(student)} />
          ) : null}
        </TabsContent>

        <TabsContent value="academic" className="space-y-6 pt-2">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Registered subjects
            </h3>
            {enrolledSubjects.length === 0 ? (
              <p className="text-sm text-muted-foreground">No subjects registered.</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {enrolledSubjects.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                    <span>
                      {s.name}{' '}
                      <span className="text-muted-foreground">({s.code})</span>
                    </span>
                    <Badge variant="outline">{s.category}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2 border-t border-border/60 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Sports & activities
            </h3>
            {(student.sportIds ?? []).length === 0 && (student.clubIds ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">None assigned.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {sports
                  .filter((s) => (student.sportIds ?? []).includes(s.id))
                  .map((s) => (
                    <li key={s.id}>{s.name}</li>
                  ))}
                {clubs
                  .filter((c) => (student.clubIds ?? []).includes(c.id))
                  .map((c) => (
                    <li key={c.id}>
                      {c.name} <span className="text-muted-foreground">({c.type})</span>
                    </li>
                  ))}
              </ul>
            )}
          </section>

          <section className="space-y-2 border-t border-border/60 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Active exemptions
            </h3>
            {exemptions.filter((e) => e.active).length === 0 ? (
              <p className="text-sm text-muted-foreground">No active exemptions.</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {exemptions
                  .filter((e) => e.active)
                  .map((e) => (
                    <li key={e.id} className="py-2.5 text-sm">
                      <p className="font-medium">
                        {e.type}: {e.targetLabel}
                      </p>
                      <p className="text-muted-foreground">{e.reason}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(e.startDate)}
                        {e.endDate ? ` – ${formatDate(e.endDate)}` : ''}
                        {e.createdByName ? ` · by ${e.createdByName}` : ''}
                      </p>
                    </li>
                  ))}
              </ul>
            )}
          </section>

          <section className="space-y-2 border-t border-border/60 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Scholarships & benefits
            </h3>
            {scholarships.length === 0 ? (
              <p className="text-sm text-muted-foreground">No scholarships recorded.</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {scholarships.map((grant) => {
                  const today = new Date().toISOString().slice(0, 10)
                  const inPeriod =
                    grant.active && grant.startDate <= today && (!grant.endDate || grant.endDate >= today)
                  const benefitLabels: Record<import('@/types').ScholarshipBenefit, string> = {
                    TRANSPORT: 'Transport',
                    BOARDING: 'Boarding',
                    BOOKS: 'Books',
                    UNIFORM: 'Uniform',
                    MEALS: 'Meals',
                    OTHER: 'Other',
                  }
                  return (
                    <li key={grant.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-medium">{grant.grantor}</p>
                        <p className="text-muted-foreground">
                          Fees covered: {grant.feeCoveragePercent}%
                          {grant.termId
                            ? ` · ${terms.find((term) => term.id === grant.termId)?.name ?? 'Selected term'}`
                            : ''}
                          {grant.benefits.length
                            ? ` · ${grant.benefits.map((benefit) => benefitLabels[benefit]).join(', ')}`
                            : ''}
                          {grant.otherBenefits ? ` · ${grant.otherBenefits}` : ''}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(grant.startDate)}
                          {grant.endDate ? ` – ${formatDate(grant.endDate)}` : ' – No end date'}
                          {grant.createdByName ? ` · recorded by ${grant.createdByName}` : ''}
                          {!grant.active ? ' · Ended' : !inPeriod ? ' · Outside period' : ' · Active'}
                        </p>
                        {grant.notes ? (
                          <p className="mt-1 text-xs text-muted-foreground">{grant.notes}</p>
                        ) : null}
                      </div>
                      {fullAccess && grant.active ? (
                        <Button
                          variant="outline"
                          size="sm"
                          loading={saving}
                          onClick={() => void deactivateScholarship(grant)}
                        >
                          End scholarship
                        </Button>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {transfers.length > 0 ? (
            <section className="space-y-2 border-t border-border/60 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Transfer history
              </h3>
              <ul className="divide-y divide-border/70">
                {transfers.map((t) => (
                  <li key={t.id} className="py-2.5 text-sm">
                    <p className="font-medium">
                      {(() => {
                        const fromName =
                          classes.find((c) => c.id === t.fromClassId)?.name ?? t.fromClassId
                        const toName =
                          classes.find((c) => c.id === t.toClassId)?.name ?? t.toClassId
                        return fromName === toName ? `Finished ${fromName}` : `${fromName} → ${toName}`
                      })()}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDate(t.date)}
                      {t.reason ? ` · ${t.reason}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </TabsContent>

        <TabsContent value="attendance" className="pt-2">
          {attendance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No attendance records.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {attendance.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span>{formatDate(a.date)}</span>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="fees" className="pt-2">
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No invoices.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {invoices.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div>
                    <p className="font-medium">{inv.number}</p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        inv.termName,
                        inv.period,
                        inv.category ? feeCategoryLabel(inv.category) : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                      {inv.termName || inv.category ? ' · ' : ''}Due {formatDate(inv.dueDate)}
                    </p>
                    {inv.scholarshipAmount ? (
                      <p className="text-xs text-success">
                        Scholarship covered: {formatCurrency(inv.scholarshipAmount)}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p>
                      {formatCurrency(inv.paid)} / {formatCurrency(inv.total)}
                    </p>
                    <StatusBadge status={inv.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="results" className="space-y-4 pt-2">
          {ecdSheets.map((sheet) => (
            <EcdResultsSheet
              key={sheet.id}
              sheet={sheet}
              learnerName={fullName(student)}
              className={classes.find((c) => c.id === sheet.classId)?.name ?? cls}
              termName={terms.find((t) => t.id === sheet.termId)?.name}
            />
          ))}
          {ecdSheets.length === 0 && marks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No marks available.</p>
          ) : marks.length === 0 ? null : (
            <ul className="divide-y divide-border/70">
              {marks.filter((m) => {
                const assessment = assessments.find((row) => row.id === m.assessmentId)
                if (!assessment?.classId || assessment.classId === student.classId) return true
                return assessment.type === 'TERMLY'
              }).map((m) => {
                const assessment = assessments.find((row) => row.id === m.assessmentId)
                const className = classes.find((row) => row.id === assessment?.classId)?.name
                const termName = terms.find((row) => row.id === assessment?.termId)?.name
                const where = [className, termName, assessment?.name].filter(Boolean).join(' · ')
                return (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span>
                      {where ? <span className="font-medium">{where}. </span> : null}
                      Score {m.score}
                      {m.components?.length
                        ? ` (${m.components.map((c) => `${c.label} ${c.score}/${c.maxScore}`).join(', ')})`
                        : ''}{' '}
                      · Grade {m.grade}
                    </span>
                    <StatusBadge status={m.status} />
                  </li>
                )
              })}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="guardians" className="pt-2">
          {guardians.length === 0 ? (
            <p className="text-sm text-muted-foreground">No guardians linked to this student.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {guardians.map((g) => (
                <li
                  key={g.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3"
                >
                  <div className="min-w-0 space-y-0.5 text-sm">
                    <p className="font-medium">
                      {g.firstName} {g.lastName}
                    </p>
                    <p className="text-muted-foreground">{g.relationship || 'Guardian'}</p>
                    <p className="text-xs text-muted-foreground">
                      {[g.phone, g.email].filter(Boolean).join(' · ') || 'No contact'}
                    </p>
                    {g.address ? (
                      <p className="text-xs text-muted-foreground">{g.address}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/parents/${g.id}`}>Open</Link>
                    </Button>
                    {fullAccess ? (
                      <>
                        <Button variant="outline" size="sm" onClick={() => openGuardianEdit(g)}>
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          loading={saving}
                          onClick={() => void deleteGuardianRecord(g)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!fullAccess ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Guardian records can only be edited by school admin or registrar.
            </p>
          ) : null}
        </TabsContent>

        <TabsContent value="documents" className="pt-2">
          <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
            No documents uploaded yet.
          </p>
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {fullAccess
                ? 'Edit student profile'
                : isClassTeacherOfStudent
                  ? 'Update class student'
                  : 'Update contact info'}
            </DialogTitle>
            <DialogDescription>
              {fullAccess
                ? 'Admin can update profile, enrolment, subjects, and guardians.'
                : isClassTeacherOfStudent
                  ? 'As class teacher you can update contact, house, sports, and clubs.'
                  : 'Teachers may update phone and address only.'}
            </DialogDescription>
          </DialogHeader>
          <StudentEditorForm
            mode="edit"
            values={form}
            onChange={setForm}
            classes={classes}
            streams={streams}
            subjects={subjects}
            sports={sports}
            clubs={clubs}
            houses={houses}
            guardians={allGuardians}
            fullAccess={fullAccess}
            classTeacherAccess={isClassTeacherOfStudent}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void saveStudent()}>
              Save changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={exemptionOpen} onOpenChange={setExemptionOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create exemption</DialogTitle>
            <DialogDescription>
              Record a subject, sport, activity, or other approved exemption.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Field>
              <Label>Type</Label>
              <Select
                value={exemptionForm.type}
                onChange={(e) =>
                  setExemptionForm((f) => ({
                    ...f,
                    type: e.target.value as import('@/types').ExemptionType,
                  }))
                }
              >
                <option value="SUBJECT">Subject exemption</option>
                <option value="SPORT">Sports exemption</option>
                <option value="ACTIVITY">Activity exemption</option>
                <option value="OTHER">Other</option>
              </Select>
            </Field>
            <Field>
              <Label>Subject / activity / requirement</Label>
              <Input
                value={exemptionForm.targetLabel}
                onChange={(e) =>
                  setExemptionForm((f) => ({ ...f, targetLabel: e.target.value }))
                }
                placeholder="e.g. Physical Education"
              />
            </Field>
            <Field>
              <Label>Reason</Label>
              <Textarea
                value={exemptionForm.reason}
                onChange={(e) => setExemptionForm((f) => ({ ...f, reason: e.target.value }))}
                rows={2}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <Label>Start date</Label>
                <Input
                  type="date"
                  value={exemptionForm.startDate}
                  onChange={(e) =>
                    setExemptionForm((f) => ({ ...f, startDate: e.target.value }))
                  }
                />
              </Field>
              <Field>
                <Label>End date</Label>
                <Input
                  type="date"
                  value={exemptionForm.endDate}
                  onChange={(e) => setExemptionForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </Field>
            </div>
            <Field>
              <Label>Notes</Label>
              <Textarea
                value={exemptionForm.notes}
                onChange={(e) => setExemptionForm((f) => ({ ...f, notes: e.target.value }))}
                rows={2}
              />
            </Field>
          </div>
          <Button loading={saving} onClick={() => void saveExemption()}>
            Save exemption
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={scholarshipOpen} onOpenChange={setScholarshipOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Record scholarship</DialogTitle>
            <DialogDescription>
              Choose the term the scholarship covers, then set its fee contribution and other support.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Field>
              <Label>Term covered</Label>
              <Select
                value={scholarshipForm.termId}
                onChange={(e) =>
                  setScholarshipForm((f) => ({ ...f, termId: e.target.value }))
                }
              >
                <option value="">Date-range scholarship (all applicable terms)</option>
                {terms.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.name} · {formatDate(term.startDate)} – {formatDate(term.endDate)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field>
              <Label>Grantor / sponsor</Label>
              <Input
                value={scholarshipForm.grantor}
                onChange={(e) => setScholarshipForm((f) => ({ ...f, grantor: e.target.value }))}
                placeholder="Organization or person"
              />
            </Field>
            {!scholarshipForm.termId ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <Label>Start date</Label>
                  <Input
                    type="date"
                    value={scholarshipForm.startDate}
                    onChange={(e) =>
                      setScholarshipForm((f) => ({ ...f, startDate: e.target.value }))
                    }
                  />
                </Field>
                <Field>
                  <Label>End date (optional)</Label>
                  <Input
                    type="date"
                    value={scholarshipForm.endDate}
                    onChange={(e) =>
                      setScholarshipForm((f) => ({ ...f, endDate: e.target.value }))
                    }
                  />
                </Field>
              </div>
            ) : null}
            <Field>
              <Label>School-fee coverage (%)</Label>
              <Input
                type="number"
                min="0"
                max="100"
                value={scholarshipForm.feeCoveragePercent}
                onChange={(e) =>
                  setScholarshipForm((f) => ({ ...f, feeCoveragePercent: e.target.value }))
                }
              />
            </Field>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Other benefits</legend>
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                {(
                  [
                    ['TRANSPORT', 'Transport'],
                    ['BOARDING', 'Boarding'],
                    ['BOOKS', 'Books'],
                    ['UNIFORM', 'Uniform'],
                    ['MEALS', 'Meals'],
                    ['OTHER', 'Other'],
                  ] as const
                ).map(([benefit, label]) => (
                  <label key={benefit} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={scholarshipForm.benefits.includes(benefit)}
                      onChange={(e) =>
                        setScholarshipForm((f) => ({
                          ...f,
                          benefits: e.target.checked
                            ? [...f.benefits, benefit]
                            : f.benefits.filter((item) => item !== benefit),
                        }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field>
              <Label>Other benefit details</Label>
              <Input
                value={scholarshipForm.otherBenefits}
                onChange={(e) =>
                  setScholarshipForm((f) => ({ ...f, otherBenefits: e.target.value }))
                }
                placeholder="Describe any additional support"
              />
            </Field>
            <Field>
              <Label>Notes</Label>
              <Textarea
                value={scholarshipForm.notes}
                onChange={(e) => setScholarshipForm((f) => ({ ...f, notes: e.target.value }))}
                rows={2}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setScholarshipOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void saveScholarship()}>
              Save scholarship
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer student</DialogTitle>
            <DialogDescription>
              Move to another class while keeping historical records.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Field>
              <Label>New class</Label>
              <Select value={toClassId} onChange={(e) => setToClassId(e.target.value)}>
                {classes
                  .filter((c) => c.id !== student?.classId && (c.status ?? 'ACTIVE') === 'ACTIVE')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field>
              <Label>Reason / notes</Label>
              <Textarea
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                rows={3}
              />
            </Field>
          </div>
          <Button loading={saving} disabled={!toClassId} onClick={() => void confirmTransfer()}>
            Confirm transfer
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={guardianOpen} onOpenChange={setGuardianOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit guardian</DialogTitle>
            <DialogDescription>Update guardian contact and relationship details.</DialogDescription>
          </DialogHeader>
          <GuardianEditorForm values={guardianForm} onChange={setGuardianForm} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setGuardianOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void saveGuardian()}>
              Save guardian
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
