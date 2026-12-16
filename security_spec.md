# Larder Firestore Security Specification

## 1. Data Invariants
- Users can only read, list, create, update, and delete documents inside `/users/{userId}/savedRecipes`, `/users/{userId}/cookLogs`, and `/users/{userId}/shoppingList` when `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
- Every document's `ownerId` must strictly equal `request.auth.uid` on creation and cannot be changed on update.
- Every document ID path variable (`userId`, `recipeId`, `logId`, `itemId`, `shareId`) must satisfy `isValidId()` (`^[a-zA-Z0-9_-]+$`, max length 128).
- `/sharedRecipes/{shareId}` allows single-document `get` by valid `shareId` so shared links work, while `list` is restricted strictly to `resource.data.ownerId == request.auth.uid` to prevent collection scraping.
- Server timestamps (`request.time`) are required on creation (`savedAt`, `cookedAt`, `addedAt`, `createdAt`) and immutable afterward.
- `shoppingList` updates are strictly limited to toggling `checked` (`affectedKeys().hasOnly(['checked'])`).

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read of `/users/u1/savedRecipes/r1` -> `PERMISSION_DENIED`
2. Cross-user read of `/users/u2/savedRecipes/r1` while signed in as `u1` -> `PERMISSION_DENIED`
3. Unverified email write (`email_verified: false`) to `/users/u1/savedRecipes/r1` -> `PERMISSION_DENIED`
4. Identity spoofing (`ownerId: 'u2'` in payload written by `u1`) -> `PERMISSION_DENIED`
5. Shadow field injection (`isAdmin: true` or `extraField: 1` on create) -> `PERMISSION_DENIED`
6. Oversized string DoS (`title` > 160 chars) -> `PERMISSION_DENIED`
7. Oversized path ID (`recipeId` > 128 chars or containing invalid chars) -> `PERMISSION_DENIED`
8. Fake timestamp (`savedAt` not equal to `request.time`) -> `PERMISSION_DENIED`
9. Immutable field mutation on `shoppingList` update (changing `ownerId` or `item`) -> `PERMISSION_DENIED`
10. Unbounded array injection (`ingredients` > 50 items) -> `PERMISSION_DENIED`
11. Unauthenticated or cross-user `list` query on `/sharedRecipes` -> `PERMISSION_DENIED`
12. Mutating an immutable `/sharedRecipes/{shareId}` snapshot via `update` -> `PERMISSION_DENIED`
