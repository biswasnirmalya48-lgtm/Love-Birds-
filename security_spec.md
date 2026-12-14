# LoveBirds Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: User email addresses exist exclusively in `/privateAccounts/{userId}`, readable and writable only by `request.auth.uid == userId`. `/publicProfiles/{userId}` never stores emails or phone numbers.
2. **Participant Isolation**: Sparks (`/sparks/{sparkId}`) and Blind Date Rooms (`/blindDates/{roomId}`) are strictly readable and writable only by users listed in `participantIds` (bounded to `size() == 2`).
3. **Master Gate on Subcollections**: `/blindDates/{roomId}/messages/{messageId}` always fetches `/blindDates/{roomId}` via `get()` and confirms `request.auth.uid in parent.participantIds` and `parent.status in ['live', 'reveal_ready', 'kept']` before permitting reads or message creation.
4. **Terminal State Locking**: Once a spark reaches `passed` or `expired`, or a blind date room reaches `passed`, no further updates are permitted.
5. **Wingman Integrity**: A user cannot author a wingman vouch for themselves (`targetUserId != request.auth.uid`), and vouches are immutable after creation.
6. **Temporal & Structural Integrity**: All `createdAt` / `updatedAt` timestamps must equal `request.time`, all IDs must pass `isValidId()`, all strings enforce `.size()` caps, and all updates use `isValid[Entity](incoming())` + action-specific `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **PII Exfiltration**: Signed-in user B attempts `get /privateAccounts/userA` -> DENIED.
2. **Shadow Field Injection**: User A creates `/publicProfiles/userA` with extra ghost field `isVerified: true` -> DENIED (`keys().hasOnly(...)`).
3. **Identity Spoofing on Profile**: User A attempts `create /publicProfiles/userB` with `uid: "userB"` -> DENIED.
4. **Unverified Email Write**: User with `email_verified: false` attempts `create /sparks/spark1` -> DENIED.
5. **Self-Vouching**: User A creates `/vouches/v1` with `authorId: "userA", targetUserId: "userA"` -> DENIED.
6. **Blind Date Eavesdropping**: User C (not in `participantIds`) attempts `get` or `list` on `/blindDates/room1/messages` -> DENIED.
7. **Orphaned Message Creation**: User A creates `/blindDates/nonexistent/messages/m1` -> DENIED (parent `exists()`/`get()` Master Gate fails).
8. **Terminal State Resurrection**: User A attempts to update `/sparks/spark1` from `status: "passed"` back to `status: "active"` -> DENIED.
9. **Double Spark Extension**: User A attempts to extend `/sparks/spark1` when `extendedOnce == true` -> DENIED.
10. **Reveal Regression / Value Poisoning**: User A attempts to set `revealLevel: 999` or string `"100%"` on `/blindDates/room1` -> DENIED.
11. **ID Poisoning / Resource Exhaustion**: User A creates a document with a 200-char ID or 50KB `bio` string -> DENIED (`isValidId()` & `.size()` caps).
12. **Client-Forged Timestamp**: User A creates `/vouches/v2` with a client-supplied past timestamp instead of `request.time` -> DENIED.
