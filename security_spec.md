# Security Specification — Tahady Elmzakra Aster

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId`.
2. Every subcollection document under `/users/{userId}/subjects/{subjectId}`, `/users/{userId}/sessions/{sessionId}`, and `/users/{userId}/challenges/{challengeId}` requires the parent `/users/{userId}` document to exist (`Master Gate`) and `ownerId == request.auth.uid`.
3. A `StudySession` cannot be created without an existing parent `Subject` document at `/users/{userId}/subjects/$(incoming().subjectId)`.
4. Once a `Challenge` reaches `status == 'completed'` (`Terminal State`), no further updates are permitted on that document.
5. `ownerId`, `uid`, and `createdAt` are immutable after document creation.
6. All `createdAt` and `updatedAt` timestamps must strictly equal `request.time`.
7. Public `/leaderboard/{userId}` records contain zero PII (no emails, phone numbers, or addresses) and can only be written or deleted by `request.auth.uid == userId`.
8. `/weeklyScores/{entryId}` is keyed strictly by `{weekId}_{uid}` and writable only by the verified owner `request.auth.uid`.
9. `/weeklyWinners/{weekId}` enforces an immutable `rewardStars == 10` and winner record, allowing only a one-time `claimed: false -> true` update by `winnerUid`.
10. `/adminMessages/{messageId}` can only be created or deleted by the verified admin UID (`cjGLIQf5S2SwmpkUO9TYMj5sQHu2`), can only be read (`get`/`list`) by that recipient or the admin UID, and recipients can only update `read: false -> true` without modifying message text.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/users/userA` with `auth == null`.
2. **Cross-Tenant Profile Read**: Authenticated `userB` attempts `get` on `/users/userA`.
3. **UID Spoofing on Create**: `userB` creates `/users/userB/subjects/sub1` with `ownerId: "userA"`.
4. **Shadow Field Injection**: `userA` creates `/users/userA` with extra key `isAdmin: true`.
5. **Unverified Email Write**: `userA` with `email_verified: false` attempts to create `/users/userA`.
6. **Path ID Poisoning**: `userA` attempts to create `/users/userA/subjects/` with an ID containing spaces or > 128 characters.
7. **Orphaned Session Creation**: `userA` creates `/users/userA/sessions/s1` referencing `subjectId: "nonexistent_subject"`.
8. **Client Timestamp Forgery**: `userA` creates `/users/userA/sessions/s1` with a forged client `createdAt` not equal to `request.time`.
9. **Immutable Field Tampering**: `userA` updates `/users/userA/subjects/sub1` and alters `ownerId` or `createdAt`.
10. **Terminal Challenge Reopen**: `userA` updates `/users/userA/challenges/c1` from `status: "completed"` back to `status: "active"`.
11. **Value Poisoning / Oversized String**: `userA` updates `/users/userA/subjects/sub1` with a 10,000-character `name`.
12. **Leaderboard Impersonation**: `userB` attempts to overwrite `/leaderboard/userA` with inflated `stars: 999999`.
