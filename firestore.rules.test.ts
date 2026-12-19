/**
 * Adversarial Security Rules Verification Matrix ("Dirty Dozen" Payloads)
 * Intended for execution with @firebase/rules-unit-testing against Firestore Emulator.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated attendance create',
    operation: 'create',
    path: '/users/userA/attendance/2026-12-17',
    auth: null,
    payload: { uid: 'userA', date: '2026-12-17', status: 'Present' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email user profile create',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: false },
    payload: {
      uid: 'userA',
      displayName: 'Alex',
      email: 'alex@example.com',
      defaultStatus: 'Present',
      autoCaptureEnabled: true,
      skipWeekends: true,
      workStartTarget: '09:30',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII get',
    operation: 'get',
    path: '/users/userB',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Users collection list scrape',
    operation: 'list',
    path: '/users',
    auth: { uid: 'userA', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing in attendance payload',
    operation: 'create',
    path: '/users/userA/attendance/2026-12-17',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userB',
      date: '2026-12-17',
      year: 2026,
      month: 12,
      quarter: 4,
      status: 'Present',
      loginTime: '09:00',
      source: 'auto',
      note: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection (isAdmin)',
    operation: 'create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      displayName: 'Alex',
      email: 'alex@example.com',
      defaultStatus: 'Present',
      autoCaptureEnabled: true,
      skipWeekends: true,
      workStartTarget: '09:30',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned attendance record without parent user doc',
    operation: 'create',
    path: '/users/userNoParent/attendance/2026-12-17',
    auth: { uid: 'userNoParent', email_verified: true },
    payload: {
      uid: 'userNoParent',
      date: '2026-12-17',
      year: 2026,
      month: 12,
      quarter: 4,
      status: 'Present',
      loginTime: '09:00',
      source: 'auto',
      note: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Malformed dateId / mismatched date field',
    operation: 'create',
    path: '/users/userA/attendance/2026-12-17',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      date: '2026-12-18',
      year: 2026,
      month: 12,
      quarter: 4,
      status: 'Present',
      loginTime: '09:00',
      source: 'auto',
      note: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/users/userA/attendance/2026-12-17',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      uid: 'userA',
      date: '2026-12-17',
      year: 2026,
      month: 12,
      quarter: 4,
      status: 'Present',
      loginTime: '09:00',
      source: 'auto',
      note: '',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable date/year mutation on update',
    operation: 'update',
    path: '/users/userA/attendance/2026-12-17',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      year: 2025,
      status: 'WFH',
      source: 'manual',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value poisoning with invalid status and oversized note',
    operation: 'update',
    path: '/users/userA/attendance/2026-12-17',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      status: 'InvalidStatus',
      source: 'manual',
      note: 'x'.repeat(500),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Disallowed status mutation claiming auto source',
    operation: 'update',
    path: '/users/userA/attendance/2026-12-17',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      status: 'WFH',
      source: 'auto',
    },
    expected: 'PERMISSION_DENIED',
  },
];
