# Phase 5 manual test checklist

Use a valid JWT for a member of the target group. Replace IDs with real IDs from your database.

1. `GET /api/groups/1/balances` — returns one balance per group member and settlement suggestions.
2. `GET /api/groups/1/settlements/suggestions` — returns only the suggested transfers.
3. `POST /api/groups/1/settlements` with a valid suggested payer/receiver pair and an amount no larger than the suggestion — returns `201 Created`.
4. Repeat `GET /api/groups/1/balances` — the payer's net balance should move toward zero and the receiver's net balance should reduce by the same amount.
5. `GET /api/groups/1/settlements` — includes the newly recorded payment.
6. Try paying yourself — expect `400 Bad Request`.
7. Try paying a user who is not in the group — expect `403 Forbidden`.
8. Try paying more than the current suggested amount — expect `400 Bad Request`.
9. Try any endpoint with a non-member JWT — expect `403 Forbidden`.
10. Try any endpoint without a JWT — expect `401 Unauthorized`.

## Calculation check

Create a group with three members and one expense of 1000.00 paid by member 1, split 50% / 30% / 20% among members 1 / 2 / 3. Expected net balances before settlements:

- Member 1: +500.00 (should receive)
- Member 2: -300.00 (owes)
- Member 3: -200.00 (owes)

Expected suggestions: member 2 pays member 1 300.00; member 3 pays member 1 200.00.
