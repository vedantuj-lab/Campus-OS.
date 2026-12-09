/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Validates CampusOS rules invariants against malformed, escalated, and cross-tenant payloads.
 */
export const dirtyDozenCases = [
  { name: 'Unauthenticated read on /students/stu_1', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email creating /users/u1', expected: 'PERMISSION_DENIED' },
  { name: 'Self-escalation on /users/u1 with role=admin', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection on /students/stu_2', expected: 'PERMISSION_DENIED' },
  { name: 'ID poisoning on /students with invalid characters', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII read on /users/other_uid', expected: 'PERMISSION_DENIED' },
  { name: 'Owner UID spoofing on /achievements/ach_1', expected: 'PERMISSION_DENIED' },
  { name: 'Backdated createdAt timestamp on /students/stu_3', expected: 'PERMISSION_DENIED' },
  { name: 'Type poisoning updating gpa to string', expected: 'PERMISSION_DENIED' },
  { name: 'Unbounded skills array > 20 items', expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin modifying resolved intervention', expected: 'PERMISSION_DENIED' },
  { name: 'Unfiltered list query on /students by student role', expected: 'PERMISSION_DENIED' },
];
