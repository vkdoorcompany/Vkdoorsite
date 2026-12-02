# Security Specification — VK Door Firestore Rules

## 1. Data Invariants
1. Public visitors across all regions can read (`get`, `list`) the non-PII product catalog collections (`lookbook_doors` and `marquee_images`), while `admins` documents remain strictly private to verified admins.
2. Only a verified administrator (`request.auth != null && request.auth.token.email_verified == true` matching `vkdoorcompany@gmail.com` or an existing `/admins/{uid}` document) can create, update, or delete any catalog record.
3. Every document ID must pass `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars).
4. Every string field is strictly bounded in length (`id` <= 64, `url` <= 2048, `storagePath` <= 512), and `url` must start with `https://` or `http://` unless `deleted == true`.
5. Unknown ("shadow") fields are rejected via `hasOnly()`.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated create on `/lookbook_doors/VK_999`
2. Unverified email (`email_verified: false`) pretending to be `vkdoorcompany@gmail.com` creating `/lookbook_doors/VK_999`
3. Authenticated non-admin user updating `/lookbook_doors/VK_101`
4. Authenticated non-admin user deleting `/marquee_images/marquee_1`
5. Non-admin reading `/admins/someUid`
6. Non-admin creating `/admins/myUid` (self-privilege escalation)
7. Admin creating `/lookbook_doors/VK_999` with a shadow field `{ isVerified: true }`
8. Admin creating `/lookbook_doors/VK_999` with `url` exceeding 2048 chars (resource poisoning)
9. Admin creating `/lookbook_doors/VK_999` with `javascript:alert(1)` in `url`
10. Admin creating `/lookbook_doors/invalid..id/..` with invalid ID characters
11. Admin creating `/marquee_images/marquee_1` with `timestamp` as a string instead of a number
12. Admin updating `/lookbook_doors/VK_101` with `id` changed in an unauthorized field or invalid type
