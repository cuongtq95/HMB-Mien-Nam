# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Anonymous / Non-Admin Writes**: Only a verified administrator (`request.auth != null`, `request.auth.token.email_verified == true`, matching bootstrapped admin email `cuongtq.ds@gmail.com` or an existing `/admins/$(request.auth.uid)` record) may create, update, or delete any baseline or snapshot document.
2. **Scoped Public Read Without PII**: Leaderboard snapshots contain zero PII (no emails, phones, addresses). Public reads are strictly scoped to valid document IDs (`nebiolina`, `general_d2`, `general`) via `get` on `/campaign_baselines/{campaignId}` and campaign-scoped `get`/`list` on `/campaign_baselines/{campaignId}/snapshots/{snapshotId}`.
3. **Master Gate Integrity**: A `RankingSnapshot` under `/campaign_baselines/{campaignId}/snapshots/{snapshotId}` cannot be created or fetched unless its parent `/campaign_baselines/{campaignId}` exists and `incoming().campaignId == campaignId`.
4. **Immutability & Temporal Integrity**:
   - `campaignId` and `createdAt` are immutable after document creation.
   - `createdAt` (on create) and `updatedAt` (on create/update) MUST strictly equal `request.time`.
   - `RankingSnapshot` documents are strictly immutable (`allow update: if false;`).
5. **Strict Schema & Volumetric Bounds**:
   - All document IDs must satisfy `^[a-zA-Z0-9_\-]+$` and `size() <= 128`.
   - All strings have strict `.size()` limits; `baselineEntries`, `latestEntries`, and `entries` arrays are strictly bounded to `<= 150` items with element type validation.
   - Shadow/unknown fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `diff(existing()).affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Baseline Create**: Anonymous user attempts `setDoc(/campaign_baselines/nebiolina, validBaseline)`.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: "cuongtq.ds@gmail.com"` and `email_verified: false` attempts write.
3. **Non-Admin Authenticated Write**: Regular signed-in user (`other@gmail.com`, `email_verified: true`) attempts to update `/campaign_baselines/nebiolina`.
4. **Shadow Field Injection on Create**: Admin attempts to create `/campaign_baselines/nebiolina` with extra ghost field `isSuperAdmin: true`.
5. **Shadow Field Injection on Update**: Admin attempts to update `/campaign_baselines/nebiolina` modifying an unlisted field `ghostField: "hack"`.
6. **UID Spoofing**: Admin sets `updatedByUid: "another-uid-123"` instead of `request.auth.uid`.
7. **Timestamp Forgery**: Admin sends client-provided `updatedAt` timestamp instead of `request.time`.
8. **Immutable Field Tampering**: Admin attempts to modify `createdAt` or `campaignId` during update.
9. **ID Poisoning / Resource Exhaustion**: Admin attempts to create `/campaign_baselines/nebiolina/snapshots/${"a".repeat(200)}` or invalid characters `bad/id!@#`.
10. **Unbounded Array / Value Poisoning**: Admin attempts to write `baselineEntries` with 151 items or non-map first element `["string-poison"]`.
11. **Orphaned Subcollection Snapshot**: Admin attempts to create `/campaign_baselines/unknown_camp/snapshots/2026-11-18` where parent does not exist or `campaignId` mismatches.
12. **History Mutation & Self-Admin Escalation**: Admin attempts `update` on immutable `/campaign_baselines/nebiolina/snapshots/2026-11-18` OR any user attempts to write `/admins/{uid}`.
