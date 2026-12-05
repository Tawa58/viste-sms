import {
  EDUCATION_LEVELS,
  getEducationLevel,
  resolveEducationLevelId,
} from '@/lib/education-levels'

export type PromotionAction = 'PROMOTE' | 'GRADUATE' | 'SKIP' | 'UNMATCHED'

export interface PromotionClassRef {
  id: string
  name: string
  level?: string
  educationLevelId?: string
  status?: string
  subjectIds?: string[]
  capacity?: number
  description?: string
}

export interface PromotionStudentRef {
  id: string
  firstName: string
  lastName: string
  status: string
  classId: string
  lastPromotionYearId?: string
}

export interface PromotionMove {
  studentId: string
  studentName: string
  fromClassId: string
  fromClassName: string
  toClassId?: string
  toClassName?: string
  toLevelId?: string
  createsClass: boolean
  action: PromotionAction
  detail: string
}

export interface ClassToCreate {
  name: string
  educationLevelId: string
  subjectIds: string[]
  capacity?: number
  description?: string
  sourceClassId: string
}

export interface YearPromotionPlan {
  academicYearId: string
  moves: PromotionMove[]
  classesToCreate: ClassToCreate[]
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Longest level name inside a label, so "ECD A Eagle" is ECD A and not ECD. */
export function levelIdFromLabel(raw: string | undefined | null): string | undefined {
  if (!raw?.trim()) return undefined
  const exact = resolveEducationLevelId(raw)
  const normalized = raw.trim().toLowerCase()
  const exactLevel = getEducationLevel(exact)
  if (exactLevel && normalized === exactLevel.id) return exactLevel.id
  if (exactLevel && normalized === exactLevel.name.toLowerCase()) return exactLevel.id
  const hits = EDUCATION_LEVELS.filter((level) => normalized.includes(level.name.toLowerCase()))
  hits.sort((a, b) => b.name.length - a.name.length)
  return hits[0]?.id ?? exact
}

export function classEducationLevelId(cls: PromotionClassRef): string | undefined {
  return (
    levelIdFromLabel(cls.educationLevelId) ||
    levelIdFromLabel(cls.level) ||
    levelIdFromLabel(cls.name)
  )
}

/** The next class in the school, or graduation at the end of Form 6. */
export function nextEducationLevel(levelId: string | undefined): {
  kind: 'promote' | 'graduate' | 'unknown'
  levelId?: string
} {
  const id = levelIdFromLabel(levelId)
  if (!id) return { kind: 'unknown' }
  if (id === 'form-6') return { kind: 'graduate' }
  if (id === 'ecd' || id === 'ecd-b') return { kind: 'promote', levelId: 'grade-1' }
  if (id === 'ecd-a') return { kind: 'promote', levelId: 'ecd-b' }
  const grade = /^grade-(\d)$/.exec(id)
  if (grade) {
    const n = Number(grade[1])
    if (n >= 1 && n < 7) return { kind: 'promote', levelId: `grade-${n + 1}` }
    if (n === 7) return { kind: 'promote', levelId: 'form-1' }
  }
  const form = /^form-(\d)$/.exec(id)
  if (form) {
    const n = Number(form[1])
    if (n >= 1 && n < 6) return { kind: 'promote', levelId: `form-${n + 1}` }
  }
  return { kind: 'unknown' }
}

function levelPhrase(levelId: string) {
  const level = getEducationLevel(levelId)
  if (!level) return null
  return new RegExp(`${escapeRegExp(level.name)}(?!\\d)`, 'i')
}

/** House or stream token left after the level, e.g. "Form 1 Eagle" → "Eagle". */
export function classStreamToken(className: string, levelId: string): string {
  const phrase = levelPhrase(levelId)
  if (!phrase) return className.trim()
  return className.replace(phrase, ' ').replace(/[\s\-–—]+/g, ' ').trim()
}

export function promotedClassName(className: string, fromLevelId: string, toLevelId: string): string {
  const to = getEducationLevel(toLevelId)
  if (!to) return className.trim()
  const phrase = levelPhrase(fromLevelId)
  if (phrase && phrase.test(className)) {
    return className.replace(phrase, to.name).replace(/\s+/g, ' ').trim()
  }
  const token = classStreamToken(className, fromLevelId)
  return token ? `${to.name} ${token}` : to.name
}

export function normalizeClassKey(name: string) {
  return name.trim().toLowerCase().replace(/[\s\-–—]+/g, ' ')
}

function active(cls: PromotionClassRef) {
  return (cls.status ?? 'ACTIVE') === 'ACTIVE'
}

export function findDestinationClass(
  classes: PromotionClassRef[],
  from: PromotionClassRef,
  toLevelId: string,
): PromotionClassRef | undefined {
  const expected = normalizeClassKey(promotedClassName(from.name, classEducationLevelId(from) || '', toLevelId))
  const token = normalizeClassKey(classStreamToken(from.name, classEducationLevelId(from) || ''))
  const sameLevel = classes.filter((cls) => classEducationLevelId(cls) === toLevelId)
  const byName = sameLevel.find((cls) => normalizeClassKey(cls.name) === expected && active(cls))
  if (byName) return byName
  const byToken = sameLevel.find((cls) => {
    if (!active(cls)) return false
    const other = normalizeClassKey(classStreamToken(cls.name, toLevelId))
    return other === token
  })
  return byToken
}

export function planYearPromotion(input: {
  academicYearId: string
  students: PromotionStudentRef[]
  classes: PromotionClassRef[]
}): YearPromotionPlan {
  const classById = new Map(input.classes.map((cls) => [cls.id, cls]))
  const classesToCreate: ClassToCreate[] = []
  const createKeys = new Set<string>()
  const moves: PromotionMove[] = []

  for (const student of input.students) {
    const studentName = `${student.firstName} ${student.lastName}`.trim()
    if (student.status !== 'ACTIVE') continue
    const from = classById.get(student.classId)
    if (!from) {
      moves.push({
        studentId: student.id,
        studentName,
        fromClassId: student.classId,
        fromClassName: 'Unknown class',
        createsClass: false,
        action: 'UNMATCHED',
        detail: 'This learner is not in a class the school still has.',
      })
      continue
    }
    if (student.lastPromotionYearId === input.academicYearId) {
      moves.push({
        studentId: student.id,
        studentName,
        fromClassId: from.id,
        fromClassName: from.name,
        createsClass: false,
        action: 'SKIP',
        detail: 'Already moved up for this academic year.',
      })
      continue
    }
    const levelId = classEducationLevelId(from)
    const next = nextEducationLevel(levelId)
    if (next.kind === 'graduate') {
      moves.push({
        studentId: student.id,
        studentName,
        fromClassId: from.id,
        fromClassName: from.name,
        createsClass: false,
        action: 'GRADUATE',
        detail: `Finishes ${from.name}. The profile and results stay.`,
      })
      continue
    }
    if (next.kind !== 'promote' || !next.levelId || !levelId) {
      moves.push({
        studentId: student.id,
        studentName,
        fromClassId: from.id,
        fromClassName: from.name,
        createsClass: false,
        action: 'UNMATCHED',
        detail: 'The class level is not ECD, Grade 1–7, or Form 1–6, so it cannot move up automatically.',
      })
      continue
    }
    const toName = promotedClassName(from.name, levelId, next.levelId)
    const existing = findDestinationClass(input.classes, from, next.levelId)
    if (existing) {
      moves.push({
        studentId: student.id,
        studentName,
        fromClassId: from.id,
        fromClassName: from.name,
        toClassId: existing.id,
        toClassName: existing.name,
        toLevelId: next.levelId,
        createsClass: false,
        action: 'PROMOTE',
        detail: `${from.name} becomes ${existing.name}.`,
      })
      continue
    }
    const archived = input.classes.find(
      (cls) =>
        classEducationLevelId(cls) === next.levelId &&
        normalizeClassKey(cls.name) === normalizeClassKey(toName) &&
        !active(cls),
    )
    if (archived) {
      moves.push({
        studentId: student.id,
        studentName,
        fromClassId: from.id,
        fromClassName: from.name,
        createsClass: false,
        action: 'UNMATCHED',
        detail: `${toName} exists but is archived. Restore that class, then move learners up.`,
      })
      continue
    }
    const key = `${next.levelId}:${normalizeClassKey(toName)}`
    if (!createKeys.has(key)) {
      createKeys.add(key)
      classesToCreate.push({
        name: toName,
        educationLevelId: next.levelId,
        subjectIds: [...(from.subjectIds ?? [])],
        capacity: from.capacity,
        description: from.description,
        sourceClassId: from.id,
      })
    }
    moves.push({
      studentId: student.id,
      studentName,
      fromClassId: from.id,
      fromClassName: from.name,
      toClassName: toName,
      toLevelId: next.levelId,
      createsClass: true,
      action: 'PROMOTE',
      detail: `${from.name} becomes ${toName}. That class will be created.`,
    })
  }

  return { academicYearId: input.academicYearId, moves, classesToCreate }
}
