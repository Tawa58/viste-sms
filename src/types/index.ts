export type UserRole =
  | 'SUPER_ADMIN'
  | 'SCHOOL_ADMIN'
  | 'PRINCIPAL'
  | 'TEACHER'
  | 'ACCOUNTANT'
  | 'FINANCE_OFFICER'
  | 'REGISTRAR'
  | 'RECEPTIONIST'
  | 'STUDENT'
  | 'PARENT'
  | 'LIBRARIAN'
  | 'TRANSPORT_MANAGER'
  | 'HR_ADMIN'
  | 'FINANCE_VIEWER'

export type StaffAccountRole = Extract<
  UserRole,
  | 'TEACHER'
  | 'ACCOUNTANT'
  | 'FINANCE_OFFICER'
  | 'REGISTRAR'
  | 'RECEPTIONIST'
  | 'LIBRARIAN'
  | 'TRANSPORT_MANAGER'
  | 'HR_ADMIN'
  | 'FINANCE_VIEWER'
>

export type StudentStatus =
  | 'ACTIVE'
  | 'INACTIVE'
  | 'GRADUATED'
  | 'TRANSFERRED'
  | 'SUSPENDED'
  | 'WITHDRAWN'
  | 'ARCHIVED'

export type ClassStatus = 'ACTIVE' | 'ARCHIVED'

export type ExemptionType = 'SUBJECT' | 'SPORT' | 'ACTIVITY' | 'OTHER'

export type ClubActivityType = 'CLUB' | 'SOCIETY' | 'ACTIVITY' | 'OTHER'

/** Role category for teachers & staff directory (not the same as portal UserRole). */
export type StaffCategory =
  | 'TEACHER'
  | 'COACH'
  | 'SPORTS_OFFICIAL'
  | 'MEDIC'
  | 'ADMINISTRATION'
  | 'SUPPORT_STAFF'
  | 'ACCOUNTANT'
  | 'LIBRARIAN'
  | 'OTHER'

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'AUTHORIZED_ABSENCE'
export type PaymentStatus = 'PENDING' | 'CONFIRMED' | 'REVERSED' | 'CANCELLED'
export type ResultAccessState =
  | 'RESULTS_AVAILABLE'
  | 'RESULTS_LOCKED_FEES'
  | 'RESULTS_NOT_PUBLISHED'
  | 'ACCOUNT_RESTRICTED'
export type MarkWorkflowStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PUBLISHED'
  | 'LOCKED'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  avatarUrl?: string | null
  /** Firestore file id for avatar when using chunked file storage. */
  avatarFileId?: string | null
  phone?: string
  title?: string
  department?: string
  employeeNumber?: string
  /** Links profile updates to the staff directory when present. */
  staffId?: string
  studentId?: string
  guardianId?: string
  bio?: string
  preferredLanguage?: 'en' | 'sn' | 'nd'
  timezone?: string
  notificationPrefs?: {
    email: boolean
    sms: boolean
    inApp: boolean
  }
  securityPrefs?: {
    requireReauthForFees: boolean
  }
}

/** School identity shown on reports, receipts, and the console. */
export interface SchoolProfile {
  id: 'schoolProfile'
  name: string
  motto?: string
  address: string
  phone: string
  email: string
  website?: string
  registrationNumber?: string
  updatedAt?: string
  updatedBy?: string
}

/** How a student attends school — drives which term fee they are billed. */
export type StudentResidency = 'DAY' | 'BOARDER' | 'NON_FORMAL'

/** How a student pays: one invoice per term, or one invoice per month of the term. */
export type PaymentPlan = 'TERMLY' | 'MONTHLY'

/** Fee levels: ECD, Grade 1–7, Form 1–4, Form 5–6. */
export type FeeLevel = 'ECD' | 'PRIMARY' | 'O_LEVEL' | 'A_LEVEL'

/** Fee categories configured in Settings → Fees (level × day scholar / boarder). */
export type FeeCategory =
  | 'ECD_DAY'
  | 'ECD_BOARDER'
  | 'PRIMARY_DAY'
  | 'PRIMARY_BOARDER'
  | 'O_LEVEL_DAY'
  | 'O_LEVEL_BOARDER'
  | 'A_LEVEL_DAY'
  | 'A_LEVEL_BOARDER'
  | 'NON_FORMAL'

/** Categories on invoices raised before fees were split by level. */
export type LegacyFeeCategory = 'BOARDING' | 'DAY' | 'PRIMARY'

export interface FeeAmounts {
  /** Billed once per term on the termly plan. */
  termly: number
  /** Billed each month of the term on the monthly plan. */
  monthly: number
}

export type FeeSchedule = Record<FeeCategory, FeeAmounts>

/** Fee and receipt policy for the school. */
export interface FeePolicy {
  id: 'feePolicy'
  currency: string
  receiptPrefix: string
  nextReceiptNumber: number
  blockResultsWhenFeesOutstanding: boolean
  /**
   * When true, students who have not paid, their parents, and staff can view
   * published results. When false, results stay hidden until the balance is cleared.
   */
  allowResultsWithUnpaidFees: boolean
  overdueGraceDays: number
  /** Termly and monthly amount per fee category. */
  fees: FeeSchedule
  /** Monthly-plan invoices raised per term (one per month from the term start). */
  monthsPerTerm: number
  updatedAt?: string
  updatedBy?: string
}

export interface Student {
  id: string
  studentNumber: string
  admissionNumber: string
  firstName: string
  middleName?: string
  lastName: string
  dateOfBirth: string
  gender: 'Male' | 'Female'
  email?: string
  phone?: string
  address: string
  admissionDate: string
  status: StudentStatus
  /** Day scholar, boarder, or non-formal learner (defaults to day). */
  residency?: StudentResidency
  /** Termly or monthly fee payments (defaults to termly). */
  paymentPlan?: PaymentPlan
  classId: string
  streamId: string
  /** Canonical education level id (ecd, grade-1, form-1, …). */
  educationLevelId?: string
  academicYearId?: string
  termId?: string
  /** Academic year id for which this learner was last moved up a class. */
  lastPromotionYearId?: string
  /** Welcome already shown for this promotion year. The student number never changes. */
  promotionWelcomeSeenYearId?: string
  /** Subjects the student is registered for. */
  subjectIds: string[]
  sportIds?: string[]
  clubIds?: string[]
  houseId?: string
  guardianIds: string[]
  /** Firestore `files/{id}` reference — never store image bytes here. */
  profilePhotoId?: string
}

export interface StaffLoginCredential {
  staffId: string
  email: string
  /** Admin-issued temporary password (shown on login sheet until reset again). */
  password: string
  role: StaffAccountRole
  /** True when the password was issued by an admin and should be changed after first login. */
  temporaryPassword?: boolean
  lastResetAt?: string
}

export type StudentPortalStatus = 'NONE' | 'ACTIVE' | 'EXPIRED' | 'REVOKED'

/** Student results-portal login (student number + admin-issued monthly code). */
export interface StudentPortalAccess {
  studentId: string
  /** Sign-in username. */
  studentNumber: string
  status: StudentPortalStatus
  /** Admin-issued code; empty once the student has changed it. */
  code?: string
  codeChangedByStudent?: boolean
  /** `YYYY-MM` month the code is valid for. */
  validMonth?: string
  expiresAt?: string
  issuedAt?: string
  issuedByName?: string
  feeCleared: boolean
  /** Why a code cannot be issued right now (e.g. outstanding fees). */
  feeMessage?: string
  /**
   * True when a portal code may be issued. Fees can still be unpaid when the
   * school allows results without payment.
   */
  canIssueCode?: boolean
}

export interface StudentPortalBatchRow {
  studentId: string
  studentNumber: string
  name: string
  code?: string
  expiresAt?: string
  skipped?: string
}

export interface Guardian {
  id: string
  firstName: string
  lastName: string
  relationship: string
  email: string
  phone: string
  address: string
  studentIds: string[]
  occupation?: string
  /** Marked as the primary emergency contact when true. */
  emergencyContact?: boolean
}

/** Admin-issued portal suspension (INACTIVE while this is in effect). */
export interface StaffSuspension {
  reason: string
  /** ISO date (YYYY-MM-DD) when suspension started. */
  startsAt: string
  /**
   * ISO date (YYYY-MM-DD) when access resumes, or null for indefinite
   * (admin must reactivate).
   */
  endsAt: string | null
  suspendedAt: string
  suspendedBy: string
  suspendedByName?: string
}

export interface Staff {
  id: string
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  phone: string
  department: string
  title: string
  /** Staff type (teacher, coach, medic, admin, …). */
  category?: StaffCategory
  /** Portal permission role; intentionally separate from the HR staff category. */
  accountRole?: StaffAccountRole
  status: 'ACTIVE' | 'INACTIVE'
  /** Present while suspended / inactivated by an admin. */
  suspension?: StaffSuspension | null
  subjectIds: string[]
  classIds: string[]
  hireDate: string
  /**
   * Per-staff RBAC overrides (grant/deny on top of the account role defaults).
   * Only admins with teachers.manage / roles.manage may edit.
   */
  permissionOverrides?: {
    grant?: string[]
    deny?: string[]
  }
  /** Firestore `files/{id}` reference — never store image bytes here. */
  profilePhotoId?: string
  /**
   * @deprecated Local preview/cache only. Prefer `profilePhotoId` + fileService.
   */
  photoUrl?: string
}

/** One band in the school grading scale (percent of max score). */
export interface GradeBand {
  grade: string
  minPercent: number
  maxPercent: number
  /** Remark written on the mark when comments are automatic. */
  comment?: string
}

/** School grading schemes, from ECD through A-Level. */
export type GradingTrack = 'ECD' | 'PRIMARY' | 'FORM_1_4' | 'FORM_5_6'

export type GradingScheme = 'PERCENT_BANDS' | 'UNITS'

export interface GradingScale {
  id: GradingTrack
  track: GradingTrack
  label: string
  passMark: number
  bands: GradeBand[]
  /** PRIMARY uses units by default; secondary uses letter bands. */
  scheme?: GradingScheme
  /** Older step size. Grades 1–7 use the 1–9 percentage bands instead. */
  marksPerUnit?: number
  updatedAt?: string
  updatedBy?: string
}

export interface GradingScalesBundle {
  ECD: GradingScale
  PRIMARY: GradingScale
  FORM_1_4: GradingScale
  FORM_5_6: GradingScale
}

export interface AcademicYear {
  id: string
  name: string
  startDate: string
  endDate: string
  isCurrent: boolean
}

export interface Term {
  id: string
  academicYearId: string
  name: string
  sequence: number
  startDate: string
  endDate: string
}

export interface SchoolClass {
  id: string
  name: string
  /** Display / legacy label — prefer educationLevelId. */
  level: string
  educationLevelId?: string
  academicYearId: string
  termId?: string
  /** 1 | 2 | 3 — denormalized for display when term docs vary. */
  termSequence?: number
  classTeacherId?: string
  /** Subjects offered / undertaken by this class. */
  subjectIds?: string[]
  description?: string
  status?: ClassStatus
  capacity?: number
}

export interface Stream {
  id: string
  classId: string
  name: string
  capacity: number
}

export interface Subject {
  id: string
  code: string
  name: string
  category: string
  /** Levels this subject is offered for (filters student registration). */
  educationLevelIds?: string[]
  teacherIds?: string[]
  active?: boolean
}

export type TimetableAudience = 'STUDENTS' | 'TEACHERS'
export type TimetableDay =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY'

export interface TimetableEntry {
  id: string
  day: TimetableDay
  startTime: string
  endTime: string
  subjectId: string
  subjectName: string
  teacherId: string
  teacherName: string
}

export type TimetableDraftEntry = Omit<TimetableEntry, 'subjectName' | 'teacherName'> & {
  subjectName?: string
  teacherName?: string
}

export interface PublishTimetableInput {
  classId: string
  audience: TimetableAudience[]
  entries: TimetableDraftEntry[]
}

export interface TimetableOptions {
  classes: SchoolClass[]
  subjects: Subject[]
  teachers: Staff[]
}

export interface ClassTimetable {
  id: string
  classId: string
  className: string
  audience: TimetableAudience[]
  status: 'PUBLISHED'
  entries: TimetableEntry[]
  updatedAt: string
  updatedBy: string
}

export interface SportKitItem {
  id: string
  /** e.g. Jerseys, Match balls, Training balls, Cones, Bibs */
  name: string
  quantity: number
  /** Jersey / kit numbers on hand, e.g. "1–15" or "1,2,3,7" */
  jerseyNumbers?: string
  notes?: string
}

export interface Sport {
  id: string
  name: string
  description?: string
  active: boolean
  /** Head coach (staff id). */
  coachStaffId?: string
  /** Team leader / captain coordinator (staff id). */
  leaderStaffId?: string
  /** Medics / first aiders assigned to this sport. */
  medicStaffIds?: string[]
  /** Other sporting leadership officials. */
  officialStaffIds?: string[]
  /** Equipment and kit inventory for this sport. */
  kits?: SportKitItem[]
}

export interface ClubActivity {
  id: string
  name: string
  type: ClubActivityType
  description?: string
  active: boolean
}

export interface House {
  id: string
  name: string
  color?: string
  active: boolean
}

export interface StudentExemption {
  id: string
  studentId: string
  type: ExemptionType
  /** Subject / sport / club id when applicable. */
  targetId?: string
  targetLabel: string
  reason: string
  startDate: string
  endDate?: string
  notes?: string
  createdBy: string
  createdByName?: string
  createdAt: string
  active: boolean
}

export type ScholarshipBenefit =
  | 'TRANSPORT'
  | 'BOARDING'
  | 'BOOKS'
  | 'UNIFORM'
  | 'MEALS'
  | 'OTHER'

/** Student-specific grant; fee coverage applies to the configured fee invoice at any level. */
export interface StudentScholarship {
  id: string
  studentId: string
  /** When set, fee coverage is restricted to this school term. */
  termId?: string
  grantor: string
  startDate: string
  endDate?: string
  feeCoveragePercent: number
  benefits: ScholarshipBenefit[]
  otherBenefits?: string
  notes?: string
  active: boolean
  createdBy: string
  createdByName?: string
  createdAt: string
}

export interface ClassTransfer {
  id: string
  studentId: string
  fromClassId: string
  toClassId: string
  fromStreamId?: string
  toStreamId?: string
  date: string
  reason?: string
  notes?: string
  transferredBy: string
  transferredByName?: string
}

export interface StudentClassStats {
  totalStudents: number
  totalClasses: number
  ecdStudents: number
  primaryStudents: number
  secondaryStudents: number
  activeStudents: number
  transferredStudents: number
  archivedStudents: number
  classDistribution: { classId: string; className: string; count: number }[]
}

export interface AttendanceRecord {
  id: string
  date: string
  studentId: string
  classId: string
  streamId: string
  subjectId?: string
  status: AttendanceStatus
  recordedBy: string
  /** Homeroom daily register vs subject period mark. */
  kind?: 'DAILY' | 'PERIOD'
  recordedAt?: string
}

/** One submitted daily register for a class on a date. */
export interface AttendanceSession {
  id: string
  date: string
  classId: string
  className?: string
  submittedAt: string
  submittedBy: string
  submittedByName?: string
  presentCount: number
  absentCount: number
  lateCount?: number
  excusedCount?: number
  totalCount: number
}

export type AppNotificationType =
  | 'REGISTER_SUBMITTED'
  | 'REGISTER_SUBMITTED_DIGEST'
  | 'REGISTER_MISSING'
  | 'RESULTS_SUBMITTED'
  | 'RESULTS_RELEASED'
  | 'RESULTS_UNDER_REVIEW'
  | 'RESULTS_DENIED'

export interface AppNotificationClassContact {
  classId: string
  className: string
  teacherName?: string
  teacherPhone?: string
  teacherEmail?: string
}

/** In-app notification (admin bell + list). */
export interface AppNotification {
  id: string
  audience: 'ADMIN'
  type: AppNotificationType
  title: string
  body: string
  createdAt: string
  read: boolean
  /** Attendance calendar date (YYYY-MM-DD) when relevant. */
  date?: string
  href?: string
  meta?: {
    classId?: string
    className?: string
    teacherName?: string
    count?: number
    classes?: AppNotificationClassContact[]
    assessmentId?: string
    subjectName?: string
    status?: string
  }
}

export interface Examination {
  id: string
  name: string
  termId: string
  startDate: string
  endDate: string
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED'
}

export type ExamComponentKey = 'paper1' | 'paper2' | 'paper3' | 'paper4' | 'practical'

/** One written paper or practical on a mock / end-of-term exam. */
export interface ExamComponent {
  key: ExamComponentKey
  label: string
  maxScore: number
  /** Share of the final mark. Ratios are normalized, so 2:1 and 40:20 match. */
  weight: number
}

/** Paper mark stored with the student result. */
export interface MarkComponentScore {
  key: ExamComponentKey
  label: string
  score: number
  maxScore: number
  weight: number
}

export interface Assessment {
  id: string
  examinationId?: string
  name: string
  /** DAILY | MONTHLY | WEEKLY | MOCK | TERMLY */
  type: string
  subjectId: string
  streamId: string
  termId: string
  maxScore: number
  /**
   * Mock and end-of-term paper structure. When set, `maxScore` is 100 and
   * each student mark is the weighted percentage.
   */
  components?: ExamComponent[]
  status: MarkWorkflowStatus
  /** Class for class-scoped assessments (e.g. monthly / termly entry). */
  classId?: string
  /** YYYY-MM for monthly / mock tests. */
  month?: string
  /** YYYY-MM-DD week start for weekly tests (also may be stored in month). */
  weekOf?: string
  /** YYYY-MM-DD for daily exercises. */
  date?: string
  /** Staff who last entered / submitted marks. */
  enteredBy?: string
  enteredByName?: string
  submittedAt?: string
  approvedAt?: string
  approvedBy?: string
}

export type MarkCommentMode = 'NONE' | 'AUTO' | 'CUSTOM'

export interface Mark {
  id: string
  assessmentId: string
  studentId: string
  /** Single raw score, or the weighted final percentage when `components` is set. */
  score: number
  grade: string
  /** Paper and practical marks that produced `score`. */
  components?: MarkComponentScore[]
  status: MarkWorkflowStatus
  /** How the comment was produced. */
  commentMode?: MarkCommentMode
  /** Teacher remark shown on the student portal when published. */
  comment?: string
  recordedAt?: string
  recordedBy?: string
}

export interface FeeStructure {
  id: string
  name: string
  academicYearId: string
  classId: string
  items: { name: string; amount: number }[]
}

export interface Invoice {
  id: string
  studentId: string
  number: string
  dueDate: string
  total: number
  paid: number
  /** Fee amount covered by scholarships, separate from cash payments. */
  scholarshipAmount?: number
  status: 'OPEN' | 'PARTIAL' | 'PAID' | 'OVERDUE'
  /** Set on term fee invoices. */
  termId?: string
  termName?: string
  category?: FeeCategory | LegacyFeeCategory
  plan?: PaymentPlan
  /** Month covered by a monthly-plan invoice, e.g. "February 2027". */
  period?: string
  createdAt?: string
}

export interface Payment {
  id: string
  studentId: string
  invoiceId: string
  amount: number
  method: string
  status: PaymentStatus
  paidAt: string
  receiptNumber: string
  recordedByName?: string
}

export interface RecordPaymentInput {
  studentId: string
  /** First invoice being settled; allocations may distribute the amount forward. */
  invoiceId: string
  amount: number
  allocations?: { invoiceId: string; amount: number }[]
  method: string
  /** Blank → next receipt number from Settings → Fees. */
  receiptNumber?: string
  paidAt?: string
}

export interface RecordPaymentResult {
  payment: Payment
  invoice: Invoice
  /** Per-invoice records when one receipt amount is allocated across invoices. */
  allocations?: { payment: Payment; invoice: Invoice }[]
  /** True when the student has no outstanding balance left (portal passcode can be issued). */
  feesCleared: boolean
}

/** Outcome of billing every active student for a term. */
export interface TermBillingResult {
  termId: string
  termName: string
  created: number
  updated: number
  unchanged: number
  skipped: number
}

/** Daily check-in: school geofence and rules (`settings/checkin`). */
export interface CheckinSettings {
  id: 'checkin'
  siteName: string
  /** Centre of the school premises; null until an administrator sets it. */
  latitude: number | null
  longitude: number | null
  radiusMeters: number
  /** Check-in and check-out only succeed inside the boundary. */
  requireInside: boolean
  /** HH:mm school time after which a check-in counts as late; '' turns late marking off. */
  lateAfter: string
  /** 0 = Sunday … 6 = Saturday. */
  workingDays: number[]
  updatedAt?: string
  updatedBy?: string
}

export type CheckinSettingsInput = Omit<CheckinSettings, 'id' | 'updatedAt' | 'updatedBy'>

/** One staff member's attendance for one school day (`staffCheckins/{uid}_{date}`). */
export interface StaffCheckin {
  id: string
  uid: string
  staffId?: string
  name: string
  role: UserRole
  department?: string
  employeeNumber?: string
  /** YYYY-MM-DD, school time. */
  date: string
  checkInAt: string
  checkInLatitude: number
  checkInLongitude: number
  checkInAccuracy: number | null
  /** Metres from the centre of the premises. */
  checkInDistance: number
  checkInInside: boolean
  late: boolean
  checkOutAt?: string
  checkOutLatitude?: number
  checkOutLongitude?: number
  checkOutAccuracy?: number | null
  checkOutDistance?: number
  checkOutInside?: boolean
  /** Premises exit currently in progress. */
  openExitId?: string | null
  exitCount: number
  /** Total closed time off the premises today, in seconds. */
  secondsOutside: number
  siteName: string
  updatedAt: string
}

/** A period a checked-in staff member spent outside the school boundary. */
export interface StaffBoundaryEvent {
  id: string
  uid: string
  staffId?: string
  name: string
  department?: string
  date: string
  /** `${uid}_${YYYY-MM}` for per-person monthly lookups. */
  monthKey: string
  status: 'OPEN' | 'CLOSED'
  exitAt: string
  returnAt?: string
  durationSeconds?: number
  latitude: number
  longitude: number
  distanceFromBoundary: number
  distanceFromCentre: number
  maxDistanceFromBoundary: number
  maxDistanceFromCentre: number
  reason?: string
  reasonNote?: string
  closedBy?: 'RETURN' | 'CHECK_OUT'
  createdAt: string
  updatedAt: string
}

export type CheckinMessageKind = 'ABSENCE' | 'ISSUE'
export type CheckinMessageStatus = 'OPEN' | 'SEEN' | 'RESOLVED'

/** Absence notice or check-in problem sent by a staff member to the administrators. */
export interface StaffCheckinMessage {
  id: string
  uid: string
  staffId?: string
  name: string
  role: UserRole
  department?: string
  kind: CheckinMessageKind
  category: string
  details: string
  /** YYYY-MM-DD the absence notice is for. */
  absenceDate?: string
  status: CheckinMessageStatus
  adminReply?: string
  repliedAt?: string
  repliedByName?: string
  createdAt: string
  updatedAt: string
}

export interface CheckinRosterEntry {
  uid: string
  staffId?: string
  name: string
  role: UserRole
  department?: string
  employeeNumber?: string
  category?: StaffCategory
}

export interface CheckinTermRange {
  startDate: string
  endDate: string
}

export interface CheckinSelfBundle {
  settings: CheckinSettings
  /** YYYY-MM-DD, school time. */
  today: string
  serverTime: string
  month: string
  todayRecord: StaffCheckin | null
  todayEvents: StaffBoundaryEvent[]
  records: StaffCheckin[]
  events: StaffBoundaryEvent[]
  messages: StaffCheckinMessage[]
  terms: CheckinTermRange[]
}

export interface CheckinAdminBundle {
  settings: CheckinSettings
  today: string
  serverTime: string
  month: string
  roster: CheckinRosterEntry[]
  records: StaffCheckin[]
  events: StaffBoundaryEvent[]
  messages: StaffCheckinMessage[]
  terms: CheckinTermRange[]
}

export type CheckinPosition = { latitude: number; longitude: number; accuracy?: number | null }

export type CheckinPunchInput = CheckinPosition & { action: 'CHECK_IN' | 'CHECK_OUT' }

export type BoundaryUpdateInput =
  | ({ action: 'EXIT' } & CheckinPosition)
  | ({ action: 'PROGRESS' | 'RETURN'; eventId: string } & CheckinPosition)
  | { action: 'REASON'; eventId: string; reason: string; reasonNote?: string }

export interface BoundaryUpdateResult {
  event: StaffBoundaryEvent
  record: StaffCheckin
}

export interface CheckinMessageInput {
  kind: CheckinMessageKind
  category: string
  details: string
  absenceDate?: string
}

export interface CheckinMessageUpdate {
  status?: CheckinMessageStatus
  adminReply?: string
}

export interface Announcement {
  id: string
  title: string
  body: string
  audience: string[]
  status: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED'
  publishedAt?: string
  author: string
}

export interface LibraryBook {
  id: string
  title: string
  author: string
  category: string
  isbn?: string
  publisher?: string
  publicationYear?: number
  shelfLocation?: string
  notes?: string
  copies: number
  available: number
}

export type LibraryBorrowerType = 'STUDENT' | 'STAFF'

export interface LibraryLoan {
  id: string
  bookId: string
  studentId: string
  studentName?: string
  studentNumber?: string
  className?: string
  borrowerPhone?: string
  borrowedAt: string
  dueAt: string
  returnedAt?: string
  fine: number
  notes?: string
}

/** School asset / inventory stock status. */
export type InventoryAssetStatus = 'IN_STOCK' | 'DISPATCHED' | 'SOLD' | 'WRITTEN_OFF'

export interface InventoryItem {
  id: string
  name: string
  category: string
  /** Internal stock / catalogue code. */
  sku: string
  /** Official registration / serial / asset tag. */
  registrationNumber?: string
  quantity: number
  location: string
  supplier: string
  /** Purchase / acquisition value (unit or lot). */
  purchaseValue: number
  purchaseDate: string
  /** Firestore file id for receipt photo / scan. */
  receiptFileId?: string
  status: InventoryAssetStatus
  dispatchedTo?: string
  dispatchedAt?: string
  soldAmount?: number
  soldAt?: string
  notes?: string
  createdAt?: string
  updatedAt?: string
}

export type TransportVehicleType = 'BUS' | 'VAN' | 'MINIBUS' | 'OTHER'
export type TransportVehicleStatus = 'ACTIVE' | 'MAINTENANCE' | 'RETIRED'

export interface TransportVehicle {
  id: string
  name: string
  registrationNumber: string
  capacity: number
  type: TransportVehicleType
  status: TransportVehicleStatus
  notes?: string
}

export interface TransportStop {
  id: string
  name: string
  /** Morning pickup HH:mm */
  pickupTime: string
  /** Afternoon drop HH:mm */
  dropTime: string
  order: number
}

export interface TransportRoute {
  id: string
  name: string
  /** Linked fleet vehicle (preferred). */
  vehicleId?: string
  /** Display label when vehicleId is unset (legacy). */
  vehicle: string
  driver: string
  driverPhone?: string
  /** Monthly transport fee for this route. */
  fee: number
  stops: TransportStop[]
  /** @deprecated Prefer TransportRider records. Kept for display fallbacks. */
  studentIds: string[]
  active: boolean
}

export type TransportRiderStatus = 'ACTIVE' | 'SUSPENDED' | 'LEFT'

/** Student subscribed to a bus route. */
export interface TransportRider {
  id: string
  studentId: string
  routeId: string
  /** Monthly amount due (defaults to route fee). */
  monthlyFee: number
  status: TransportRiderStatus
  startedAt: string
  endedAt?: string
  notes?: string
}

/** One month’s transport payment for a rider. */
export interface TransportPayment {
  id: string
  riderId: string
  studentId: string
  routeId: string
  amount: number
  /** Billing month YYYY-MM */
  month: string
  paidAt: string
  method: string
  receiptNumber?: string
  recordedBy?: string
  notes?: string
}

export interface AppUser {
  id: string
  name: string
  email: string
  role: UserRole
  status: 'ACTIVE' | 'DISABLED'
  lastLogin?: string
  title?: string
  staffId?: string
  createdAt?: string
}

export interface RolePermission {
  role: UserRole
  /** Effective permissions after school-level grant/deny. */
  permissions: string[]
  /** School-level adds on top of the role baseline. */
  grant?: string[]
  /** School-level removals from the role baseline. */
  deny?: string[]
  /** True when this role’s matrix is locked (e.g. SUPER_ADMIN). */
  locked?: boolean
}

export interface AuditLog {
  id: string
  /** Display name when known; falls back to actor id. */
  user: string
  actorId?: string
  actorName?: string
  actorEmail?: string
  actorRole?: UserRole
  action: string
  module: string
  record: string
  entityId?: string
  status: 'SUCCESS' | 'FAILED' | 'WARNING'
  at: string
  metadata?: Record<string, unknown> | null
  /** Human-readable summary for the UI. */
  summary?: string
}

export interface DashboardStats {
  totalStudents: number
  totalTeachers: number
  /** Active learners recorded as male. */
  maleStudents: number
  /** Active learners recorded as female. */
  femaleStudents: number
  todayAttendancePct: number
  outstandingFees: number
  feesCollected: number
  pendingResults: number
}

export interface EnrollmentPoint {
  month: string
  students: number
}

export interface ResultPortalView {
  studentId: string
  studentName: string
  className: string
  streamName: string
  academicYear: string
  term: string
  accessState: ResultAccessState
  /** Latest / mixed subject rows (includes comments when published). */
  subjects: { name: string; score: number; grade: string; comment?: string; type?: string }[]
  /** Structured monthly progress for the student portal. */
  monthly?: {
    month: string
    label: string
    rows: {
      subject: string
      score: number
      grade: string
      maxScore: number
      comment?: string
    }[]
    average?: number
  }[]
  /** End-of-term results grouped by term. */
  termly?: {
    termId: string
    termName: string
    rows: {
      subject: string
      score: number
      grade: string
      maxScore: number
      comment?: string
    }[]
    average?: number
  }[]
  /** Academic cumulative average (ACC) across published scores. */
  overallAverage?: number
  /** Class (homeroom) teacher end-of-term / final report comment. */
  teacherComment?: string
}

export interface ClassTeacherReport {
  id: string
  classId: string
  studentId: string
  termId: string
  comment: string
  updatedAt: string
  updatedBy: string
  updatedByName?: string
}

export type ClassResultsPeriod = 'TERM' | 'MONTH'

export interface ClassResultsSubjectScore {
  subjectId: string
  subjectName: string
  score: number
  maxScore: number
  percent: number
  grade: string
}

export interface ClassResultsStudentRow {
  studentId: string
  subjects: ClassResultsSubjectScore[]
  average: number | null
  grade?: string
  position?: number
}

export interface ClassResultsSummary {
  classId: string
  period: ClassResultsPeriod
  termId?: string
  month?: string
  subjects: { id: string; name: string }[]
  students: ClassResultsStudentRow[]
}

export type DutyDay = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI'

export interface DutyRosterEntry {
  day: DutyDay
  duty: string
  assigneeName?: string
  studentId?: string
  notes?: string
}

export interface DutyRoster {
  id: string
  classId: string
  /** YYYY-MM-DD week starting Monday */
  weekOf: string
  entries: DutyRosterEntry[]
  updatedAt: string
  updatedBy: string
  updatedByName?: string
}

/* ---------- Student portal ---------- */

export interface StudentPortalProfile {
  id: string
  studentNumber: string
  admissionNumber: string
  firstName: string
  middleName?: string
  lastName: string
  dateOfBirth: string
  gender: Student['gender']
  email?: string
  phone?: string
  address: string
  admissionDate: string
  status: StudentStatus
  residency: StudentResidency
  profilePhotoId?: string
  /** e.g. "Form 6 A". */
  className: string
  levelName?: string
  /** Only when it differs from the class name. */
  streamName?: string
  classTeacherName?: string
  houseName?: string
  guardians: {
    name: string
    relationship: string
    phone: string
    email: string
    emergencyContact?: boolean
  }[]
}

export interface StudentPortalSubject {
  id: string
  code: string
  name: string
  category: string
  teachers: string[]
}

export interface StudentPortalAttendance {
  /** Daily register marks, newest first. */
  records: { date: string; status: AttendanceStatus }[]
  present: number
  late: number
  absent: number
  excused: number
  /** Present + late as a share of marked days, or null before any register. */
  rate: number | null
}

export interface StudentPortalFees {
  currency: string
  invoices: Invoice[]
  payments: Payment[]
  billed: number
  paid: number
  scholarshipAmount?: number
  balance: number
  cleared: boolean
  /** Earliest due date among invoices with a balance. */
  nextDueDate?: string
}

export type StudentPortalExamStatus = 'MARKING' | 'RESULTS_OUT'

export interface StudentPortalExam {
  id: string
  name: string
  subject: string
  type: string
  termName?: string
  month?: string
  maxScore: number
  status: StudentPortalExamStatus
  /** Present only when results are out and not locked by fees. */
  score?: number
  grade?: string
  /** Paper breakdown, e.g. "P1 40/50 · P2 70/100". */
  breakdown?: string
}

export interface StudentPortalDocument {
  id: string
  fileName: string
  mimeType: string
  fileType: string
  sizeBytes: number
  uploadedAt: string
}

export interface StudentPortalActivities {
  sports: { id: string; name: string; description?: string; coachName?: string }[]
  clubs: { id: string; name: string; type: ClubActivityType; description?: string }[]
  house?: { name: string; color?: string }
}

/** Result category a learner can open in the portal. */
export type StudentResultPeriodKind = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'MOCK' | 'TERMLY'

export interface StudentResultRow {
  subject: string
  score: number
  maxScore: number
  percent: number
  grade: string
  teacherName?: string
  comment?: string
}

/** One released exercise, test, or exam, with the date it was published. */
export interface StudentResultPaper {
  id: string
  subject: string
  title: string
  /** When it was sat: YYYY-MM-DD, week start, or YYYY-MM. */
  satOn?: string
  /** When admin released it to the portal. */
  publishedAt?: string
  score: number
  maxScore: number
  percent: number
  grade: string
  /** Paper and practical marks when the exam was not a single score. */
  breakdown?: string
  teacherName?: string
  comment?: string
}

/** All released papers in one category (daily, weekly, monthly, mock, or end of term). */
export interface StudentResultPeriod {
  id: string
  kind: StudentResultPeriodKind
  label: string
  year: string
  /** Sorts newest first when compared descending. */
  sortKey: string
  /** How the marks were produced, e.g. "End of term tests". */
  basis: string
  papers: StudentResultPaper[]
  /** Subject averages across the papers in this category. */
  rows: StudentResultRow[]
  average?: number
  averageGrade?: string
  classTeacherComment?: string
}

export type EcdRatingMark = 'A' | 'D' | 'NY' | 'NA'
export type EcdStage = 'ECD_A' | 'ECD_B'
/** Legacy COMPLETED is treated as SUBMITTED. A submitted checklist is on the portal. */
export type EcdChecklistStatus =
  | 'DRAFT'
  | 'COMPLETED'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'PUBLISHED'
export type EcdOverallProgress =
  | 'EXCELLENT'
  | 'GOOD'
  | 'SATISFACTORY'
  | 'ADDITIONAL_SUPPORT'
  | 'INDIVIDUALISED'

export type EcdChecklistSignature = {
  name: string
  date: string
}

/** Official VISTE ECD A/B learner development monitoring instrument. */
export interface EcdChecklist {
  id: string
  studentId: string
  classId: string
  termId: string
  academicYearId?: string
  stage: EcdStage
  status: EcdChecklistStatus
  assessedAt: string
  classTeacherName: string
  ageYears?: string
  attendanceNote?: string
  ratings: Record<string, EcdRatingMark>
  strengths?: string
  improvements?: string
  interventions?: string
  comments?: string
  overall?: EcdOverallProgress
  signatures: {
    classTeacher?: EcdChecklistSignature
    ecdCoordinator?: EcdChecklistSignature
    principal?: EcdChecklistSignature
    parentGuardian?: EcdChecklistSignature
  }
  updatedAt: string
  updatedBy: string
}

/** Payload for creating or updating a checklist; the server assigns id and timestamps. */
export type EcdChecklistWrite = Omit<EcdChecklist, 'id' | 'updatedAt' | 'updatedBy'>

/** Everything the student portal shows, scoped server-side to the signed-in student. */
export interface StudentPortalBundle {
  generatedAt: string
  school: { name: string; motto?: string; address?: string; phone?: string; email?: string }
  profile: StudentPortalProfile
  term: { id: string; name: string; startDate: string; endDate: string } | null
  subjects: StudentPortalSubject[]
  attendance: StudentPortalAttendance
  results: ResultPortalView
  /** Released ECD checklist for this learner (fee-cleared learners only). */
  ecdChecklist?: EcdChecklist | null
  /** Published results grouped for the results sheet; empty while locked by fees. */
  resultPeriods: StudentResultPeriod[]
  fees: StudentPortalFees
  exams: StudentPortalExam[]
  announcements: Announcement[]
  documents: StudentPortalDocument[]
  activities: StudentPortalActivities
  /** Shown once, the first time this learner signs in after moving up a class. */
  promotionWelcome?: { yearId: string; yearName: string; className: string } | null
}

export * from './hr'
