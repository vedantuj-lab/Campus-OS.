# CampusOS Firestore Security Specification

## 1. Data Invariants
1. A `User` document at `/users/{userId}` can only be read by its owner (`request.auth.uid == userId`) or a verified administrator, preventing PII (`email`) leaks.
2. Users cannot self-assign `admin` or `faculty` privileges on `/users/{userId}` creation; standard self-registration defaults to `role: 'student'` unless created by an existing administrator.
3. Every `Student`, `Faculty`, `Department`, `Achievement`, `Project`, `AttendanceRecord`, `Notification`, `CampusEvent`, `Intervention`, and `ActivityLog` document enforces strict field whitelists (`hasAll` + `hasOnly`), bounded string lengths, numeric ranges (`0 <= gpa <= 4.0`, `0 <= healthScore <= 100`), server timestamp equality (`request.time`), and `ownerUid == request.auth.uid` on creation.
4. Once an `Intervention` transitions to terminal status `'resolved'`, non-admin users cannot reopen or modify it.
5. `allow list` queries never grant blanket `isSignedIn()` access; queries must satisfy `isAdmin() || isFacultyDoc() || resource.data.ownerUid == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads (Expected `PERMISSION_DENIED`)
1. Unauthenticated read on `/students/stu_1` -> Denied.
2. Unverified email user writing `/users/u1` with `email_verified: false` -> Denied.
3. Self-escalation: User creating `/users/u1` with `role: "admin"` -> Denied.
4. Ghost field injection: Creating `/students/stu_2` with extra field `shadowVerified: true` -> Denied.
5. ID poisoning: Creating `/students/` with 500-char document ID or invalid characters (`$bad!`) -> Denied.
6. PII scraping: Non-owner student reading `/users/other_uid` -> Denied.
7. Cross-owner spoofing: Creating `/achievements/ach_1` with `ownerUid: "someone_else"` -> Denied.
8. Client timestamp spoofing: Creating `/students/stu_3` with backdated `createdAt` instead of `request.time` -> Denied.
9. Type poisoning on update: Updating `gpa` on `/students/stu_1` to a string `"4.0"` -> Denied.
10. Unbounded array injection: Updating `skills` on `/students/stu_1` with > 20 entries -> Denied.
11. Terminal lock bypass: Non-admin updating an `Intervention` whose `status == 'resolved'` -> Denied.
12. Blanket list scraping: Non-staff student running unfiltered `list` on `/students` -> Denied.
