# Security & Data Classification Specification — Thi Đua HMB Miền Nam

## 1. Data Inventory & Sensitivity Classification

| Data Source / Field | Location | Classification | Current Access Model | Risk / Note |
|---|---|---|---|---|
| Staff full names (`name`), territories (`territory`), regions (`region`) | Google Sheets CSV, bundled static fallback (`initialData.ts`, `nebiolinaData.ts`), Firestore (`k: "name::territory"`), `localStorage` | **Internal Business Data (Staff-Identifying)** | Public-readable (anyone with URL / public Sheet `gviz` CSV & Firestore `get`/`list`) | **Correction vs. prior spec:** NOT "zero PII" — contains employee full names and assigned sales territories. Contains zero phone numbers, emails, national IDs, or home addresses. |
| Individual revenue (`revenue`, `revenueOpenNew`, `revenueReCover`, `newRevenue`, `totalSales`, Firestore `v`) | Google Sheets CSV, bundled static fallback, Firestore snapshots (`v`), `localStorage`, CSV export | **Sensitive Internal Business Data** | Public-readable via Sheet CSV, client JS bundle, and Firestore `get`/`list` | **Presentation Privacy Mode (`isPrivateMode`)** only masks UI/CSV/share-card display; it is NOT an access control barrier. |
| Targets, open-new counts, re-cover counts, SKU counts, competition scores & ranks | Google Sheets CSV, bundled static fallback, Firestore (`r`, `s`, `o`), `localStorage` | **Internal Business Data** | Public-readable | Used to calculate and display rankings across Đợt 2, Nebiolina, and Đợt 1. |
| Gift inventory quantities & Google Drive image URLs | Google Sheets (`quà tặng`, `Quà tặng (D2)`), `giftInventoryData.ts` | **Internal Operational Data** | Public-readable | Stock counts and product metadata. |
| Admin credentials & `/admins/{uid}` RBAC records | Firebase Auth (Google OAuth), Firestore `/admins/{uid}` | **Admin-Only** | Authenticated verified admin only (`allow read: if isSelf(uid) \|\| isAdmin(); allow write: if false;`) | Bootstrapped admin email: `cuongtq.ds@gmail.com` (requires `email_verified == true`). |
| Firebase Web SDK Config (`apiKey`, `projectId`, `authDomain`) | `firebase-applet-config.json` | **Public Client Identifier** | Public by design | Standard Firebase client identifier, NOT a server secret. Security is enforced by Firestore Rules + Firebase Auth. Zero private keys or service-account secrets exist in the repo. |

## 2. Presentation Privacy Mode vs. Real Access Control

- **Presentation Privacy Mode (`isPrivateMode`)** is strictly a **display-masking feature** for conferences, meetings, and lobby kiosk screens (hides revenue values, revenue shortfalls in Nebiolina unmet conditions, share-card revenue lines, and CSV export revenue columns).
- **Important limitation**: Because the app currently loads public Google Sheets CSV feeds directly in the browser, ships static fallback datasets (`src/data/*.ts`), and allows public Firestore reads on `/campaign_baselines/{campaignId}` and `/snapshots/{snapshotId}`, any user with network inspection tools can still read raw revenue figures directly from the network or bundle.
- **CSV Export Hardening**: All exported CSV cells are escaped via RFC-4180 quoting and neutralized against CSV Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r`).

## 3. Access Policy Options (PENDING USER APPROVAL — No Production Change Applied)

1. **Option A — Public Competition Board (Keep Current Open-Access UX)**:
   - Appropriate ONLY if HMB Miền Nam leadership explicitly approves employee names, territories, scores, and revenues being readable by anyone with the web link.
   - Recommend removing individual revenue `v` from public Firestore snapshots if revenue should stay off Firestore.
2. **Option B — Authenticated Internal Dashboard (Recommended for Sensitive Revenue Data)**:
   - Require Firebase Auth sign-in (company Google accounts / allowed domain or email allowlist) to read Firestore baselines/snapshots.
   - Move Google Sheets fetching behind a server-side authenticated API proxy (Cloud Function / Express backend with service account) and restrict the Google Sheet from public-link sharing to service-account-only access.
   - Remove bundled real revenue numbers from client-side fallback files (`src/data/*.ts`).

## 4. Firestore Security Rules Invariants & Known Limitations

### Enforced Invariants (`firestore.rules`)
1. **No Anonymous / Non-Admin Writes**: Only a verified administrator (`request.auth != null`, `request.auth.token.email_verified == true`, matching bootstrapped admin email `cuongtq.ds@gmail.com` or an active `/admins/$(request.auth.uid)` record) may create, update, or delete any baseline or snapshot document.
2. **Scoped Public Read**: Reads are limited to allowlisted campaign IDs (`nebiolina`, `general_d2`, `general`) via `get` on `/campaign_baselines/{campaignId}` (collection-level `list` denied) and campaign-scoped `get`/`list` (`resource.data.campaignId == campaignId`) on `/campaign_baselines/{campaignId}/snapshots/{snapshotId}`.
3. **Master Gate Integrity**: A `RankingSnapshot` cannot be created or read unless its parent `/campaign_baselines/{campaignId}` exists and `incoming().campaignId == campaignId`.
4. **Immutability & Temporal Integrity**:
   - `campaignId` and `createdAt` are immutable after creation.
   - `createdAt` (on create) and `updatedAt` (on create/update) MUST strictly equal `request.time`.
   - `RankingSnapshot` documents are strictly immutable (`allow update: if false;`).
5. **Strict Schema & Volumetric Bounds**:
   - All document IDs must satisfy `^[a-zA-Z0-9_\-]+$` and `size() <= 128`.
   - All strings have strict `.size()` limits; `baselineEntries`, `latestEntries`, and `entries` arrays are bounded to `1..150` items.
   - Shadow/unknown fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `diff(existing()).affectedKeys().hasOnly(...)` on update.

### Known Firestore Rules Limitations (Documented for Remediation — PENDING APPROVAL)
- **`isValidEntriesList(entries)` only validates `entries[0]`**: Firestore Security Rules does not support `for` loops over arbitrary-length lists (`1..150`). Therefore `entries[1..n]` are NOT structurally validated at the rules layer (only list size `<= 150` and `entries[0]` schema are enforced).
- **No `request.query.limit` cap on `/snapshots` `allow list`**: Currently `snapshots` `allow list` validates `resource.data.campaignId == campaignId` without a `request.query.limit <= 50` cap; adding `request.query.limit <= 50` alongside client `limit(30)` is recommended in a future rules deployment.
- **Mitigation & Recommended Next Step**:
  - Current write risk is partially mitigated because **only verified Admins** can write (`isAdmin()`).
  - For defense-in-depth (requiring user approval), move baseline/snapshot writes into a **server-side Cloud Function** that validates every element `0..n-1` using TypeScript/Zod before writing via Admin SDK, and deny direct client writes in `firestore.rules`.
- **Note on `firestore.rules` deployment**: `firestore.rules` has NOT been modified or deployed to Production in this hardening pass.

## 5. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Baseline Create**: Anonymous user attempts `setDoc(/campaign_baselines/nebiolina, validBaseline)`.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: "cuongtq.ds@gmail.com"` and `email_verified: false` attempts write.
3. **Non-Admin Authenticated Write**: Regular signed-in user (`rep@example.com`, `email_verified: true`) attempts to update `/campaign_baselines/nebiolina`.
4. **Shadow Field Injection on Create**: Admin attempts to create `/campaign_baselines/nebiolina` with extra ghost field `ghostField: true`.
5. **Shadow Field Injection on Update**: Admin attempts to update `/campaign_baselines/nebiolina` modifying an unlisted field `isVerified: true`.
6. **UID Spoofing**: Admin sets `updatedByUid: "spoofed-other-uid"` instead of `request.auth.uid`.
7. **Timestamp Forgery**: Admin sends client-provided `createdAt`/`updatedAt` timestamp instead of `request.time`.
8. **Immutable Field Tampering**: Admin attempts to modify `createdAt` or `campaignId` during update.
9. **ID Poisoning / Resource Exhaustion**: Admin attempts to create `/campaign_baselines/nebiolina/snapshots/${"x".repeat(150)}` or invalid characters.
10. **Unbounded Array / Value Poisoning**: Admin attempts to write `latestEntries` with >150 items or non-map element `["poisoned-string"]`.
11. **Orphaned Subcollection Snapshot**: Admin attempts to create `/campaign_baselines/nonexistent/snapshots/2026-11-18` where parent does not exist or `campaignId` mismatches.
12. **History Mutation & Self-Admin Escalation**: Admin attempts `update` on immutable `/campaign_baselines/nebiolina/snapshots/2026-11-18` OR any user attempts to write `/admins/{uid}`.
