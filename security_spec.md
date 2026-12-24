# RareGuess Firestore Security Spec (Phase 0 TDD)

## 1. Data Invariants
1. Unmatched paths are denied by default (`match /{document=**} { allow read, write: if false; }`).
2. `categories/{categoryId}`:
   - Public `get` / `list` allowed only when `resource.data.active == true`, or if `isAdmin()`.
   - Create/update/delete restricted strictly to `isAdmin()` with `isValidId(categoryId)` and `isValidCategory(incoming())`.
3. `categories/{categoryId}/questions/{questionId}`:
   - Public `get` / `list` allowed only when `resource.data.status == 'approved'`, or if `isAdmin()`.
   - Create/update/delete restricted strictly to `isAdmin()`, enforcing `incoming().categoryId == categoryId`, bounded `answers` list (`<= 120`), and server timestamps (`request.time`).
4. `challenges/{challengeId}`:
   - `get` / `list` restricted strictly to `isAdmin()` or `resource.data.createdBy == request.auth.uid`.
   - `create` allowed for signed-in verified users with `createdBy == request.auth.uid`, `status == 'pending'`, `createdAt == request.time`, `updatedAt == request.time`, and valid `questionId` / `categoryId`.
   - `update` / `delete` restricted strictly to `isAdmin()`, with terminal-state lock preventing edits once `status != 'pending'` (unless `isAdmin()` override).
5. `matches/{matchId}`:
   - `get` allowed for signed-in owners (`resource.data.createdBy == request.auth.uid`) or `isAdmin()`.
   - `list` restricted to `resource.data.createdBy == request.auth.uid` or `isAdmin()`.
   - `create` allowed for signed-in verified users with `createdBy == request.auth.uid`, `createdAt == request.time`, `playerCount` between `2` and `12`.
   - `update` / `delete` forbidden except `isAdmin()`.
6. `admins/{adminUid}`:
   - `get` only for `isSignedIn() && request.auth.uid == adminUid` or `isAdmin()`.
   - `list`, `create`, `update`, `delete` denied on client SDK.

## 2. "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unverified admin email spoof**: `request.auth.token.email == 'umarhayatali897@gmail.com'`, `email_verified: false` writing `/categories/world-geo`.
2. **Shadow field injection on category**: Admin creates `/categories/world-geo` with extra key `{ "isRoot": true }`.
3. **Oversized document ID poisoning**: Admin creates `/categories/` + 200-char ID string.
4. **Mismatched question categoryId**: Admin creates `/categories/cat-a/questions/q1` with `categoryId: "cat-b"`.
5. **Non-admin reading draft questions**: Guest/user calls `get` on `/categories/cat-a/questions/draft-1` where `status == 'draft'`.
6. **Non-admin approving a challenge**: Signed-in user updates `/challenges/c1` setting `status: 'approved'`.
7. **Challenge identity spoofing**: Signed-in user `uid-a` creates `/challenges/c2` with `createdBy: 'uid-b'`.
8. **Client-forged timestamp**: Signed-in user creates `/challenges/c3` with `createdAt` in 2020 instead of `request.time`.
9. **Blanket challenge listing**: Non-admin executes unfiltered `list` on `/challenges`.
10. **Match playerCount out of range**: User creates `/matches/m1` with `playerCount: 99`.
11. **Value poisoning on category name**: Admin updates category name to a 500-char string or integer.
12. **Self-promotion to admin**: Signed-in user writes `/admins/<ownUid>` with `{ role: 'admin' }`.
