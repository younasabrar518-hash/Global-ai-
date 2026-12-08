# Security Specification — Global AI Product Hunter

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read, created, updated, or deleted by the verified user whose `request.auth.uid == userId`. Listing `/users` is strictly forbidden.
2. Every document in `/savedProducts`, `/adPosters`, `/dailyReports`, `/integrations`, and `/publishHistory` MUST have `ownerId == request.auth.uid` on create, `ownerId` MUST remain immutable on update, and list/get queries MUST enforce `resource.data.ownerId == request.auth.uid`.
3. Every single-document ID path variable must satisfy `^[a-zA-Z0-9_\-]+$` with length `1..128`.
4. All writes require `request.auth.token.email_verified == true`.
5. Server timestamps (`createdAt == request.time`, `updatedAt == request.time`) are strictly enforced on create, and `createdAt == existing().createdAt` + `updatedAt == request.time` on update.
6. Every document schema enforces strict `hasAll` + `hasOnly` key allowlists and bounded string/array sizes so shadow fields and payload inflation fail with `PERMISSION_DENIED`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated create on `/savedProducts/prod1` -> `PERMISSION_DENIED`
2. Unverified email (`email_verified: false`) create on `/users/uid1` -> `PERMISSION_DENIED`
3. Cross-user read on `/users/otherUid` -> `PERMISSION_DENIED`
4. Cross-user `list` query on `/savedProducts` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`
5. Identity spoofing on create: `/savedProducts/p1` with `ownerId: "victimUid"` -> `PERMISSION_DENIED`
6. Shadow field injection on `/adPosters/a1`: extra field `isAdmin: true` -> `PERMISSION_DENIED`
7. Immutable `ownerId` tampering on update of `/savedProducts/p1` -> `PERMISSION_DENIED`
8. Fake client timestamp on create (`createdAt: Timestamp(2020-01-01)`) -> `PERMISSION_DENIED`
9. Oversized document ID (`/savedProducts/` + 300-char ID or invalid characters `../etc`) -> `PERMISSION_DENIED`
10. Oversized string field (`headline` > 200 chars on `/adPosters/a1`) -> `PERMISSION_DENIED`
11. Unbounded array (`benefits` with > 6 elements on `/adPosters/a1`) -> `PERMISSION_DENIED`
12. Terminal state tampering / invalid status enum on `/publishHistory/h1` (`status: "hacked"`) -> `PERMISSION_DENIED`
