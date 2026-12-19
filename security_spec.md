# Security Specification — Daymark Attendance

## 1. Data Invariants
1. **Owner-Only Isolation**: Every document in `/users/{userId}` and `/users/{userId}/attendance/{dateId}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId` and `data.uid == request.auth.uid`.
2. **Parent Existence (No Orphaned Records)**: An `AttendanceRecord` cannot be created in `/users/{userId}/attendance/{dateId}` unless the parent `/users/{userId}` document exists and is owned by `request.auth.uid`.
3. **Date-Keyed Uniqueness**: Each `AttendanceRecord` document ID (`{dateId}`) must strictly match `^\d{4}-\d{2}-\d{2}$` and equal `data.date`.
4. **Immutable Temporal & Identity Fields**: `uid`, `date`, `year`, `month`, `quarter`, and `createdAt` cannot be modified after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Closed Enum & Bounded Strings**: `status` is strictly limited to `['Present', 'WFH', 'On Leave', 'Absent', 'Half Day', 'Holiday']`, `source` to `['auto', 'manual']`, `defaultStatus` to `['Present', 'WFH']`, and all strings/notes have strict maximum byte/character lengths.
6. **No PII Listing**: Listing `/users` is explicitly denied (`allow list: if false;`), and listing `/users/{userId}/attendance` strictly requires `isOwner(userId)` AND `existing().uid == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create `/users/u1/attendance/2026-12-17` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Create `/users/u1` with `auth.uid == 'u1'` and `auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-User Read (PII Leak)**: `get(/users/u2)` or `get(/users/u2/attendance/2026-12-17)` while signed in as `u1` -> `PERMISSION_DENIED`.
4. **Cross-User List Scrape**: `list(/users)` or `list(/users/u2/attendance)` while signed in as `u1` -> `PERMISSION_DENIED`.
5. **Identity Spoofing in Body**: Create `/users/u1/attendance/2026-12-17` with `uid: 'u2'` while signed in as `u1` -> `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: Create `/users/u1` with an extra field `{ ..., isAdmin: true }` -> `PERMISSION_DENIED` (blocked by `keys().hasOnly(...)`).
7. **Orphaned Attendance Write**: Create `/users/u1/attendance/2026-12-17` before `/users/u1` exists -> `PERMISSION_DENIED` (blocked by `exists(...)`).
8. **ID Poisoning**: Write `/users/u1/attendance/bad-id-123` (not `YYYY-MM-DD`) or `date: '2026-12-18'` mismatched with `dateId: '2026-12-17'` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Create `/users/u1/attendance/2026-12-17` with client-supplied `createdAt: Timestamp(2020-01-01)` != `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: Update `/users/u1/attendance/2026-12-17` changing `date`, `year`, `uid`, or `createdAt` -> `PERMISSION_DENIED`.
11. **Invalid Enum / Value Poisoning**: Update `status` to `'SuperAdmin'` or `note` to a 500-character string -> `PERMISSION_DENIED`.
12. **Auto-Source Spoofing on Update**: Update `status` via `affectedKeys` while keeping `source: 'auto'` or injecting unexpected keys -> `PERMISSION_DENIED` unless changing only `note` + `updatedAt` or explicitly transitioning `source: 'manual'`.
