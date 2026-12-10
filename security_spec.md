# Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Unmatched paths are denied for all reads and writes.
2. **Product Visibility**: Public visitors can only read (`get`/`list`) products where `isAvailable == true`. Only verified admins can read unavailable products or create/update/delete products.
3. **Non-Negative Stock**: `availableQuantity >= 0` and `sellingPricePerKg >= 0` on all product writes.
4. **PII Isolation on Customer Enquiries**: Public visitors can `create` enquiries with validated schema and `status == 'New Enquiry'`, `createdAt == request.time`, `updatedAt == request.time`. Public visitors can NEVER `get`, `list`, `update`, or `delete` any `customerEnquiries` document.
5. **Admin Verification**: `isAdmin()` strictly requires `request.auth != null && request.auth.token.email_verified == true` and either the bootstrapped owner email (`tejaswinis0412@gmail.com`) or existence in `/admins/{uid}`.
6. **Immutable Audit Trail**: `stockHistory` entries cannot be updated or deleted once written (`allow update, delete: if false;`), and can only be created by verified admins.
7. **Server Timestamps**: Every `create` requires `createdAt == request.time && updatedAt == request.time`; every `update` requires `updatedAt == request.time` and preserves `createdAt == existing().createdAt`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated `update` on `/products/prod-1` attempting to lower `sellingPricePerKg` to `1`.
2. Unauthenticated `get` or `list` on `/customerEnquiries` attempting to harvest customer phone numbers and emails.
3. Public `create` on `/customerEnquiries/enq-1` injecting `status: "Confirmed"` instead of `"New Enquiry"`.
4. Public `create` on `/customerEnquiries/enq-2` injecting a ghost field `isAdminApproved: true`.
5. Public `create` on `/customerEnquiries/enq-3` with negative `requiredQuantity: -50`.
6. Unverified email user (`email_verified: false`) matching admin email attempting to write `/products/prod-2`.
7. Non-admin authenticated user attempting to add themselves to `/admins/{uid}`.
8. Admin or user attempting to write negative `availableQuantity: -10` to `/products/prod-1`.
9. Oversized document ID (`> 128` chars or invalid characters like `../evil`) on `/customerEnquiries/{id}`.
10. Admin attempting to mutate `createdAt` during an update on `/products/prod-1`.
11. Unauthenticated user attempting to read `/orders/ord-1` or `/stockHistory/hist-1`.
12. Non-admin authenticated user attempting to modify `/businessSettings/main` `whatsappNumber`.
