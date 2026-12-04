# Security Specification & Threat Model (`security_spec.md`)

## 1. Data Invariants
1. **Store Catalog (`/store/{docId}`)**: Publicly readable (`get` only) so customers can view products and site branding, writable strictly by verified administrators (`isAdmin()`). Must never contain customer PII.
2. **Orders (`/orders/{orderId}`)**:
   - Cannot be created without an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
   - `customerUid` MUST match `request.auth.uid`.
   - Initial `status` MUST be `'pending'`, and `totalAmountPkr` MUST be `>= 0` (numeric).
   - `items` list must contain between `1` and `50` items with valid product metadata.
   - `createdAt` and `updatedAt` MUST equal `request.time`.
   - Customers may only `get` or `list` their own orders (`resource.data.customerUid == request.auth.uid`); non-owners cannot scrape or read other customers' phone numbers or addresses.
   - Only `isAdmin()` can list all orders, update `status`, or delete orders, and `customerUid`/`createdAt` remain immutable.
3. **Product Reviews (`/reviews/{reviewId}`)**:
   - `userId` MUST match `request.auth.uid`, `rating` between 1 and 5, `createdAt == request.time`.
4. **User Profiles (`/users/{userId}`)**:
   - Strict PII isolation: only the owning user (`request.auth.uid == userId`) or `isAdmin()` can `get`, `create`, or `update` their profile.
5. **Admins Registry (`/admins/{adminId}`)**:
   - No self-escalation & no Google OAuth backdoor: only the bootstrapped verified owner email (`alijang6629@gmail.com` with `email_verified == true` via `'password'`) or an existing password-authenticated DB admin may register/manage admin documents (and updates cannot alter a member's `email` or `createdAt`); all Google OAuth accounts remain strictly blocked from Admin access.
6. **AI Product Drafts (`/aiDrafts/{draftId}`)**:
   - Strictly isolated from public storefront; only verified team members may read (`get`/`list`), and only `isAdmin()` may create/update/delete drafts with `createdByUid == request.auth.uid` and `updatedAt == request.time`.
7. **AI Approval Audit Logs (`/aiApprovalLogs/{logId}`)**:
   - Immutable append-only audit log: only `isAdmin()` may create entries (`actorUid == request.auth.uid`, `createdAt == request.time`); `update` and `delete` are permanently denied (`false`).

## 2. Dirty Dozen Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Order Creation**: Unauthenticated client posts to `/orders/ord-1` -> DENIED.
2. **UID Spoofing on Order**: Authenticated user `uidA` tries creating `/orders/ord-2` with `customerUid: "uidB"` -> DENIED.
3. **Order Status Shortcut**: Customer creates `/orders/ord-3` with `status: "delivered"` instead of `"pending"` -> DENIED.
4. **Shadow Field Injection on Order**: Customer creates `/orders/ord-4` with extra ghost field `isPaid: true` -> DENIED by `keys().hasOnly(...)`.
5. **Client Timestamp Forgery**: Customer sends custom `createdAt` not equal to `request.time` -> DENIED.
6. **Customer Order Update Tampering**: Non-admin customer tries updating `totalAmountPkr` or `status` on `/orders/ord-1` -> DENIED.
7. **PII Blanket Read / Scrape**: Customer `uidA` tries `get(/orders/ord-of-uidB)` or un-filtered `list(/orders)` -> DENIED.
8. **ID Poisoning**: Attacker passes a 300-character or `$`-containing `orderId` -> DENIED by `isValidId()`.
9. **Admin Self-Escalation**: Regular signed-in customer tries creating `/admins/<ownUid>` with `role: "admin"` -> DENIED.
10. **Unverified Admin Email Spoof**: User with `email: "alijang6629@gmail.com"` but `email_verified: false` tries accessing `/store/public` write or `/orders` list -> DENIED.
11. **Catalog Defacement**: Non-admin customer tries overwriting `/store/public` -> DENIED.
12. **PII Profile Leak**: Signed-in user `uidA` tries reading `/users/uidB` -> DENIED.
13. **AI Log Tampering**: Any user or admin tries modifying or deleting `/aiApprovalLogs/{logId}` -> DENIED (`update, delete: if false`).
