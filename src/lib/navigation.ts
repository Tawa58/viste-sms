import { canAccessPath } from '@/lib/roles'
import type { UserRole } from '@/types'

export const logoutIconSrc = '/nav-icons/logout.png'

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
  { label: 'Dashboard', to: '/dashboard', iconSrc: '/nav-icons/dashboard.png' },
  { label: 'Approvals', to: '/approvals', iconSrc: '/nav-icons/approvals.png', badge: 'approvals' },
  { label: 'Check in', to: '/check-in', iconSrc: '/nav-icons/check-in.png' },
  { label: 'Staff attendance', to: '/staff-attendance', iconSrc: '/nav-icons/staff-attendance.png' },
  { label: 'Students', to: '/students', iconSrc: '/nav-icons/students.png' },
  { label: 'Teachers & Staff', to: '/teachers', iconSrc: '/nav-icons/teachers.png' },
  { label: 'Classes', to: '/classes', iconSrc: '/nav-icons/classes.png' },
  { label: 'Subjects', to: '/subjects', iconSrc: '/nav-icons/subjects.png' },
  { label: 'Timetables', to: '/timetable', iconSrc: '/nav-icons/timetable.png' },
  { label: 'Sports', to: '/sports', iconSrc: '/nav-icons/sports.png' },
  { label: 'Clubs & Activities', to: '/clubs', iconSrc: '/nav-icons/clubs.png' },
  { label: 'Attendance', to: '/attendance', iconSrc: '/nav-icons/attendance.png' },
  { label: 'Examinations', to: '/examinations', iconSrc: '/nav-icons/examinations.png' },
  { label: 'ECD checklist', to: '/ecd-checklist', iconSrc: '/nav-icons/ecd.png' },
  { label: 'Results', to: '/results', iconSrc: '/nav-icons/results.png' },
  { label: 'Previous results', to: '/previous-results', iconSrc: '/nav-icons/history.png' },
  { label: 'Fees & Payments', to: '/fees', iconSrc: '/nav-icons/fees.png' },
  { label: 'Financial dashboard', to: '/finance', iconSrc: '/nav-icons/finance.png' },
  { label: 'Expenses', to: '/expenses', iconSrc: '/nav-icons/expenses.png' },
  { label: 'Revenue', to: '/revenue', iconSrc: '/nav-icons/revenue.png' },
  { label: 'Staff records', to: '/hr', iconSrc: '/nav-icons/hr.png' },
  { label: 'Salary scales', to: '/hr/salary-scales', iconSrc: '/nav-icons/salary.png' },
  { label: 'Payroll', to: '/payroll', iconSrc: '/nav-icons/payroll.png' },
  { label: 'Deductions', to: '/payroll/deductions', iconSrc: '/nav-icons/deductions.png' },
  { label: 'Parents/Guardians', to: '/parents', iconSrc: '/nav-icons/parents.png' },
  { label: 'Reports', to: '/reports', iconSrc: '/nav-icons/reports.png' },
  { label: 'Announcements', to: '/announcements', iconSrc: '/nav-icons/announcements.png' },
  { label: 'Library', to: '/library', iconSrc: '/nav-icons/library.png' },
  { label: 'Inventory', to: '/inventory', iconSrc: '/nav-icons/inventory.png' },
  { label: 'Transport', to: '/transport', iconSrc: '/nav-icons/transport.png' },
  { label: 'Users & Roles', to: '/users', iconSrc: '/nav-icons/users.png' },
  { label: 'Audit Logs', to: '/audit-logs', iconSrc: '/nav-icons/audit.png' },
  { label: 'Settings', to: '/settings', iconSrc: '/nav-icons/settings.png' },
]

export const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', to: '/dashboard', iconSrc: '/nav-icons/dashboard.png' },
      { label: 'Approvals', to: '/approvals', iconSrc: '/nav-icons/approvals.png', badge: 'approvals' },
    ],
  },
  {
    label: 'Daily check-in',
    items: [
      { label: 'Check in', to: '/check-in', iconSrc: '/nav-icons/check-in.png' },
      { label: 'Staff attendance', to: '/staff-attendance', iconSrc: '/nav-icons/staff-attendance.png' },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Students', to: '/students', iconSrc: '/nav-icons/students.png' },
      { label: 'Teachers & Staff', to: '/teachers', iconSrc: '/nav-icons/teachers.png' },
      { label: 'Parents/Guardians', to: '/parents', iconSrc: '/nav-icons/parents.png' },
    ],
  },
  {
    label: 'Academics',
    items: [
      { label: 'Classes', to: '/classes', iconSrc: '/nav-icons/classes.png' },
      { label: 'Subjects', to: '/subjects', iconSrc: '/nav-icons/subjects.png' },
      { label: 'Timetables', to: '/timetable', iconSrc: '/nav-icons/timetable.png' },
      { label: 'Sports', to: '/sports', iconSrc: '/nav-icons/sports.png' },
      { label: 'Clubs & Activities', to: '/clubs', iconSrc: '/nav-icons/clubs.png' },
      { label: 'Attendance', to: '/attendance', iconSrc: '/nav-icons/attendance.png' },
      { label: 'Examinations', to: '/examinations', iconSrc: '/nav-icons/examinations.png' },
      { label: 'ECD checklist', to: '/ecd-checklist', iconSrc: '/nav-icons/ecd.png' },
      { label: 'Results', to: '/results', iconSrc: '/nav-icons/results.png' },
      { label: 'Previous results', to: '/previous-results', iconSrc: '/nav-icons/history.png' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { label: 'Financial dashboard', to: '/finance', iconSrc: '/nav-icons/finance.png' },
      { label: 'Fees & Payments', to: '/fees', iconSrc: '/nav-icons/fees.png' },
      { label: 'Expenses', to: '/expenses', iconSrc: '/nav-icons/expenses.png' },
      { label: 'Revenue', to: '/revenue', iconSrc: '/nav-icons/revenue.png' },
    ],
  },
  {
    label: 'HR & Payroll',
    items: [
      { label: 'Staff records', to: '/hr', iconSrc: '/nav-icons/hr.png' },
      { label: 'Salary scales', to: '/hr/salary-scales', iconSrc: '/nav-icons/salary.png' },
      { label: 'Payroll', to: '/payroll', iconSrc: '/nav-icons/payroll.png' },
      { label: 'Deductions', to: '/payroll/deductions', iconSrc: '/nav-icons/deductions.png' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Reports', to: '/reports', iconSrc: '/nav-icons/reports.png' },
      { label: 'Announcements', to: '/announcements', iconSrc: '/nav-icons/announcements.png' },
      { label: 'Library', to: '/library', iconSrc: '/nav-icons/library.png' },
      { label: 'Inventory', to: '/inventory', iconSrc: '/nav-icons/inventory.png' },
      { label: 'Transport', to: '/transport', iconSrc: '/nav-icons/transport.png' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Users & Roles', to: '/users', iconSrc: '/nav-icons/users.png' },
      { label: 'Audit Logs', to: '/audit-logs', iconSrc: '/nav-icons/audit.png' },
      { label: 'Settings', to: '/settings', iconSrc: '/nav-icons/settings.png' },
    ],
  },
]

/** Student portal sidebar — students never see the staff console groups. */
export const studentNavGroups: NavGroup[] = [
  {
    label: 'My school',
    items: [
      { label: 'Dashboard', to: '/dashboard', iconSrc: '/nav-icons/dashboard.png' },
      { label: 'My Profile', to: '/my/profile', iconSrc: '/nav-icons/profile.png' },
      { label: 'Results', to: '/my/results', iconSrc: '/nav-icons/results.png' },
      { label: 'Previous results', to: '/my/previous-results', iconSrc: '/nav-icons/history.png' },
      { label: 'Attendance', to: '/my/attendance', iconSrc: '/nav-icons/attendance.png' },
      { label: 'Timetable', to: '/my/timetable', iconSrc: '/nav-icons/timetable.png' },
      { label: 'Subjects', to: '/my/subjects', iconSrc: '/nav-icons/subjects.png' },
      { label: 'Fees', to: '/my/fees', iconSrc: '/nav-icons/fees.png' },
      { label: 'Exams', to: '/my/exams', iconSrc: '/nav-icons/examinations.png' },
      { label: 'Announcements', to: '/my/announcements', iconSrc: '/nav-icons/announcements.png' },
      { label: 'Documents', to: '/my/documents', iconSrc: '/nav-icons/documents.png' },
      { label: 'Activities', to: '/my/activities', iconSrc: '/nav-icons/activities.png' },
    ],
  },
  {
    label: 'Account',
    items: [{ label: 'Settings', to: '/settings', iconSrc: '/nav-icons/settings.png' }],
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
