# Le Temps — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths are denied (`match /{document=**} { allow read, write: if false; }`).
2. **PII Isolation**: `users/{userId}`, `transactions/{transactionId}`, `journalists/{journalistId}`, and `activities/{activityId}` contain PII (emails, phone numbers, names) and MUST NEVER be readable by non-owner authenticated users or anonymous visitors.
3. **Anti-Privilege Escalation**: A user creating their own `/users/{userId}` document MUST set `role == 'lecteur'` and `subscriptionStatus == 'none'`. Only a verified admin can elevate roles or alter another user's subscription.
4. **Verified Identity**: All authenticated writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Strict Schema & Bounds**: Every string has an explicit `.size()` bound, every ID matches `^[a-zA-Z0-9_\-]+$` (max 128 chars), every array has a strict max size and element type check, and every `create` uses `hasAll` + `hasOnly` while every `update` uses `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.
6. **Temporal & Relational Integrity**: `createdAt == request.time` on creation, `updatedAt == request.time` on updates, and immutable fields (`uid`, `ownerUid`, `createdAt`, `reference`) cannot change after creation.
7. **Terminal Transaction Immutability**: Once a transaction is recorded (`status in ['succeeded', 'failed']`), non-admin users can never mutate or delete it.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin Role (`users/{uid}` create)**: Payload sets `role: "administrateur"` as a non-admin user → MUST be denied.
2. **Shadow Field Injection (`users/{uid}` create)**: Payload adds ghost field `isVerifiedAdmin: true` → MUST be denied via `hasOnly`.
3. **Cross-User PII Read (`users/{otherUid}` get)**: Authenticated non-admin attempts to read another user's profile → MUST be denied.
4. **Blanket User Listing (`users` list)**: Authenticated non-admin attempts to list all users → MUST be denied (`resource.data.uid == request.auth.uid || isAdmin()`).
5. **Email Spoofing Without Verification**: Token carries admin email with `email_verified: false` → MUST be denied.
6. **Subscription Self-Activation Without Payment (`users/{uid}` update)**: User attempts to update `subscriptionStatus: "active"` directly outside allowed keys → MUST be denied via `affectedKeys().hasOnly(...)`.
7. **Transaction Owner Spoofing (`transactions/{txId}` create)**: User sets `ownerUid` to another user's UID → MUST be denied (`incoming().ownerUid == request.auth.uid`).
8. **Terminal Transaction Tampering (`transactions/{txId}` update)**: Non-admin attempts to flip `status: "failed"` to `"succeeded"` → MUST be denied.
9. **ID Poisoning (`comments/{hugeId}` create)**: Document ID > 128 chars or contains illegal characters → MUST be denied via `isValidId(commentId)`.
10. **Unbounded Array / Type Poisoning (`users/{uid}` update / `articles/{id}` create)**: `bookmarks` has 500 elements or `gallery_images` has > 12 URLs / non-string items → MUST be denied via bounded size & string element check.
11. **Fake Timestamp Injection (`comments/{id}` / `contact_messages/{id}` create)**: Client submits past `createdAt` instead of server `request.time` → MUST be denied.
12. **Comment Auto-Approval & Contact PII Leak (`comments/{id}` / `contact_messages/{id}`)**: Normal user creates a comment with `status: "approved"`, creates a contact message with `status: "archived"` or spoofed `ownerUid`, or attempts to read another user's contact message → MUST be denied.
