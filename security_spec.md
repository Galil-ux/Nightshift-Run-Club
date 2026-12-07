# Nightshift Run Club Security Specification

## 1. Data Invariants

1. **PII Isolation**: Private email addresses reside strictly inside `/users/{userId}` and are readable/writable only by the verified owner (`request.auth.uid == userId`). Publicly readable collections (`/runners`, `/runs`, `/run_rsvps`, `/run_times`) never store email addresses or contact info.
2. **Author & Identity Integrity**: Every write to `/runs`, `/run_rsvps`, `/run_times`, `/runners`, and `/users` requires a verified email (`request.auth.token.email_verified == true`) and enforces that the ownership field (`creatorId`, `userId`, `uid`) equals `request.auth.uid`.
3. **Atomic Roster Synchronization**: Joining or leaving a run in `/run_rsvps/{runId}_{userId}` must atomically increment or decrement `rsvpCount` on `/runs/{runId}` inside the same batch, enforced via `existsAfter`/`getAfter`, and can never exceed `maxSpots` or drop below `0`.
4. **Terminal State Locking**: Once an errand run reaches `completed` or `cancelled`, its details and RSVP count cannot be mutated.
5. **Strict Key & Size Enforcement**: Every create enforces `keys().hasAll(...)` and `keys().hasOnly(...)` and every update enforces `affectedKeys().hasOnly(...)` along with full validation helpers and string `.size()` limits.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. **Unverified Email Create**: Creating a run in `/runs/run1` when `request.auth.token.email_verified == false`.
2. **Identity Spoofing on Run**: Creating a run with `creatorId: "other_uid"` instead of `request.auth.uid`.
3. **Shadow Field Injection**: Creating a run with an extra ghost key `{ ..., isAdminFeatured: true }`.
4. **Oversized ID Poisoning**: Creating `/runs/` with a 200-character document ID or invalid symbols (`run$1`).
5. **PII Cross-Read**: User A attempting `get` on `/users/userB` to read User B's email.
6. **PII List Scrape**: Any user attempting `list` on `/users`.
7. **Orphaned RSVP Without Atomic Run Update**: Creating `/run_rsvps/run1_userA` directly without updating `runs/run1.rsvpCount` in the same batch.
8. **Over-Capacity RSVP**: Joining a run where `rsvpCount == maxSpots`.
9. **Double RSVP Spoof**: Creating `/run_rsvps/custom_id` where the document ID does not match `${runId}_${request.auth.uid}`.
10. **Terminal Run Mutation**: Updating `title` or `rsvpCount` on a `/runs/{runId}` document whose `status == "completed"`.
11. **Timestamp Forgery**: Creating a `/run_times/{timeId}` record with a backdated `recordedAt` not equal to `request.time`.
12. **Leaderboard Time Spoofing / Invalid Bounds**: Logging a `/run_times/{timeId}` document with `durationSeconds: -5` or `userId: "someone_else"`.
