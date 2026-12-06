import { canAccessPath } from '@/lib/roles'
import type { UserRole } from '@/types'

export const logoutIconSrc = '/nav-icons/v2/logout.png'

export type NavItem = {
  label: string
  to: string
  iconSrc: string
  /** Show a live pending-approvals count on this item. */
  badge?: 'approvals'
}

export type NavGroup = {
  label: string
  items: NavItem[]
}

export const mainNav: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', iconSrc: '/nav-icons/v2/dashboard.png' },
  { label: 'Approvals', to: '/approvals', iconSrc: '/nav-icons/v2/approvals.png', badge: 'approvals' },
  { label: 'Check in', to: '/check-in', iconSrc: '/nav-icons/v2/check-in.png' },
  { label: 'Staff attendance', to: '/staff-attendance', iconSrc: '/nav-icons/v2/staff-attendance.png' },
  { label: 'Students', to: '/students', iconSrc: '/nav-icons/v2/students.png' },
  { label: 'Teachers & Staff', to: '/teachers', iconSrc: '/nav-icons/v2/teachers.png' },
  { label: 'Classes', to: '/classes', iconSrc: '/nav-icons/v2/classes.png' },
  { label: 'Subjects', to: '/subjects', iconSrc: '/nav-icons/v2/subjects.png' },
  { label: 'Timetables', to: '/timetable', iconSrc: '/nav-icons/v2/timetable.png' },
  { label: 'Sports', to: '/sports', iconSrc: '/nav-icons/v2/sports.png' },
  { label: 'Clubs & Activities', to: '/clubs', iconSrc: '/nav-icons/v2/clubs.png' },
  { label: 'Attendance', to: '/attendance', iconSrc: '/nav-icons/v2/attendance.png' },
  { label: 'Examinations', to: '/examinations', iconSrc: '/nav-icons/v2/examinations.png' },
  { label: 'ECD checklist', to: '/ecd-checklist', iconSrc: '/nav-icons/v2/ecd.png' },
  { label: 'Results', to: '/results', iconSrc: '/nav-icons/v2/results.png' },
  { label: 'Previous results', to: '/previous-results', iconSrc: '/nav-icons/v2/history.png' },
  { label: 'Fees & Payments', to: '/fees', iconSrc: '/nav-icons/v2/fees.png' },
  { label: 'Financial dashboard', to: '/finance', iconSrc: '/nav-icons/v2/finance.png' },
  { label: 'Expenses', to: '/expenses', iconSrc: '/nav-icons/v2/expenses.png' },
  { label: 'Revenue', to: '/revenue', iconSrc: '/nav-icons/v2/revenue.png' },
  { label: 'Staff records', to: '/hr', iconSrc: '/nav-icons/v2/hr.png' },
  { label: 'Salary scales', to: '/hr/salary-scales', iconSrc: '/nav-icons/v2/salary.png' },
  { label: 'Payroll', to: '/payroll', iconSrc: '/nav-icons/v2/payroll.png' },
  { label: 'Deductions', to: '/payroll/deductions', iconSrc: '/nav-icons/v2/deductions.png' },
  { label: 'Parents/Guardians', to: '/parents', iconSrc: '/nav-icons/v2/parents.png' },
  { label: 'Reports', to: '/reports', iconSrc: '/nav-icons/v2/reports.png' },
  { label: 'Announcements', to: '/announcements', iconSrc: '/nav-icons/v2/announcements.png' },
  { label: 'Library', to: '/library', iconSrc: '/nav-icons/v2/library.png' },
  { label: 'Inventory', to: '/inventory', iconSrc: '/nav-icons/v2/inventory.png' },
  { label: 'Transport', to: '/transport', iconSrc: '/nav-icons/v2/transport.png' },
  { label: 'Users & Roles', to: '/users', iconSrc: '/nav-icons/v2/users.png' },
  { label: 'Audit Logs', to: '/audit-logs', iconSrc: '/nav-icons/v2/audit.png' },
  { label: 'Settings', to: '/settings', iconSrc: '/nav-icons/v2/settings.png' },
]

export const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', iconSrc: '/nav-icons/v2/dashboard.png' },
      { label: 'Approvals', to: '/approvals', iconSrc: '/nav-icons/v2/approvals.png', badge: 'approvals' },
    ],
  },
  {
    label: 'Daily check-in',
    items: [
      { label: 'Check in', to: '/check-in', iconSrc: '/nav-icons/v2/check-in.png' },
      { label: 'Staff attendance', to: '/staff-attendance', iconSrc: '/nav-icons/v2/staff-attendance.png' },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Students', to: '/students', iconSrc: '/nav-icons/v2/students.png' },
      { label: 'Teachers & Staff', to: '/teachers', iconSrc: '/nav-icons/v2/teachers.png' },
      { label: 'Parents/Guardians', to: '/parents', iconSrc: '/nav-icons/v2/parents.png' },
    ],
  },
  {
    label: 'Academics',
    items: [
      { label: 'Classes', to: '/classes', iconSrc: '/nav-icons/v2/classes.png' },
      { label: 'Subjects', to: '/subjects', iconSrc: '/nav-icons/v2/subjects.png' },
      { label: 'Timetables', to: '/timetable', iconSrc: '/nav-icons/v2/timetable.png' },
      { label: 'Sports', to: '/sports', iconSrc: '/nav-icons/v2/sports.png' },
      { label: 'Clubs & Activities', to: '/clubs', iconSrc: '/nav-icons/v2/clubs.png' },
      { label: 'Attendance', to: '/attendance', iconSrc: '/nav-icons/v2/attendance.png' },
      { label: 'Examinations', to: '/examinations', iconSrc: '/nav-icons/v2/examinations.png' },
      { label: 'ECD checklist', to: '/ecd-checklist', iconSrc: '/nav-icons/v2/ecd.png' },
      { label: 'Results', to: '/results', iconSrc: '/nav-icons/v2/results.png' },
      { label: 'Previous results', to: '/previous-results', iconSrc: '/nav-icons/v2/history.png' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Financial dashboard', to: '/finance', iconSrc: '/nav-icons/v2/finance.png' },
      { label: 'Fees & Payments', to: '/fees', iconSrc: '/nav-icons/v2/fees.png' },
      { label: 'Expenses', to: '/expenses', iconSrc: '/nav-icons/v2/expenses.png' },
      { label: 'Revenue', to: '/revenue', iconSrc: '/nav-icons/v2/revenue.png' },
    ],
  },
  {
    label: 'HR & Payroll',
    items: [
      { label: 'Staff records', to: '/hr', iconSrc: '/nav-icons/v2/hr.png' },
      { label: 'Salary scales', to: '/hr/salary-scales', iconSrc: '/nav-icons/v2/salary.png' },
      { label: 'Payroll', to: '/payroll', iconSrc: '/nav-icons/v2/payroll.png' },
      { label: 'Deductions', to: '/payroll/deductions', iconSrc: '/nav-icons/v2/deductions.png' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Reports', to: '/reports', iconSrc: '/nav-icons/v2/reports.png' },
      { label: 'Announcements', to: '/announcements', iconSrc: '/nav-icons/v2/announcements.png' },
      { label: 'Library', to: '/library', iconSrc: '/nav-icons/v2/library.png' },
      { label: 'Inventory', to: '/inventory', iconSrc: '/nav-icons/v2/inventory.png' },
      { label: 'Transport', to: '/transport', iconSrc: '/nav-icons/v2/transport.png' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Users & Roles', to: '/users', iconSrc: '/nav-icons/v2/users.png' },
      { label: 'Audit Logs', to: '/audit-logs', iconSrc: '/nav-icons/v2/audit.png' },
      { label: 'Settings', to: '/settings', iconSrc: '/nav-icons/v2/settings.png' },
    ],
  },
]

/** Student portal sidebar — students never see the staff console groups. */
export const studentNavGroups: NavGroup[] = [
  {
    label: 'My school',
    items: [
      { label: 'Dashboard', to: '/dashboard', iconSrc: '/nav-icons/v2/dashboard.png' },
      { label: 'My Profile', to: '/my/profile', iconSrc: '/nav-icons/v2/profile.png' },
      { label: 'Results', to: '/my/results', iconSrc: '/nav-icons/v2/results.png' },
      { label: 'Previous results', to: '/my/previous-results', iconSrc: '/nav-icons/v2/history.png' },
      { label: 'Attendance', to: '/my/attendance', iconSrc: '/nav-icons/v2/attendance.png' },
      { label: 'Timetable', to: '/my/timetable', iconSrc: '/nav-icons/v2/timetable.png' },
      { label: 'Subjects', to: '/my/subjects', iconSrc: '/nav-icons/v2/subjects.png' },
      { label: 'Fees', to: '/my/fees', iconSrc: '/nav-icons/v2/fees.png' },
      { label: 'Exams', to: '/my/exams', iconSrc: '/nav-icons/v2/examinations.png' },
      { label: 'Announcements', to: '/my/announcements', iconSrc: '/nav-icons/v2/announcements.png' },
      { label: 'Documents', to: '/my/documents', iconSrc: '/nav-icons/v2/documents.png' },
      { label: 'Activities', to: '/my/activities', iconSrc: '/nav-icons/v2/activities.png' },
    ],
  },
  {
    label: 'Account',
    items: [{ label: 'Settings', to: '/settings', iconSrc: '/nav-icons/v2/settings.png' }],
  },
]

/** Staff console paths a student may bookmark, mapped to their portal equivalents. */
export const STUDENT_PATH_REDIRECTS: Record<string, string> = {
  '/results': '/my/results',
  '/attendance': '/my/attendance',
  '/fees': '/my/fees',
  '/announcements': '/my/announcements',
  '/subjects': '/my/subjects',
  '/examinations': '/my/exams',
  '/sports': '/my/activities',
  '/clubs': '/my/activities',
}

export function getNavGroupsForRole(
  role: UserRole,
  permissions?: readonly string[] | null,
): NavGroup[] {
  if (role === 'STUDENT') return studentNavGroups
  return navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessPath(role, item.to, permissions)),
    }))
    .filter((group) => group.items.length > 0)
}

export function getMainNavForRole(
  role: UserRole,
  permissions?: readonly string[] | null,
): NavItem[] {
  if (role === 'STUDENT') return studentNavGroups.flatMap((group) => group.items)
  return mainNav.filter((item) => canAccessPath(role, item.to, permissions))
}
