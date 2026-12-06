# SplitMate — Phase 5: Balances & Settlements

This phase builds on the Phase 4 expense engine. It calculates each member's net position, generates a reduced set of suggested transfers, records payments, and includes payment history.

## What is included

- Group balances: total amount paid toward expenses, total assigned expense share, and current net balance.
- Settlement suggestions: greedy debt simplification that reduces the number of transfers while preserving the group's net balances.
- Record a settlement: the authenticated member records money they paid to another member.
- Settlement history: list recorded payments for a group.
- Access control: all endpoints require a valid JWT and group membership.
- Validation: no self-payment, non-positive amount, non-member receiver, or payment larger than the currently suggested debt.

## Balance calculation

For each member:

`net balance = expenses paid - expense shares + settlements sent - settlements received`

- Positive net balance: this member should receive money.
- Negative net balance: this member owes money.
- Zero: this member is settled up.

All calculations use `BigDecimal` with two decimal places. The simplifier repeatedly matches the largest debtor with the largest creditor and transfers the smaller of the two remaining amounts.

## API endpoints

All endpoints use `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/groups/{groupId}/balances` | Member balances and simplified suggestions |
| GET | `/api/groups/{groupId}/settlements/suggestions` | Suggested transfers only |
| POST | `/api/groups/{groupId}/settlements` | Record a payment made by the logged-in user |
| GET | `/api/groups/{groupId}/settlements` | Settlement history |

### Record a settlement

The logged-in user is always `paidBy`; the client cannot impersonate another payer.

```json
{
  "paidToUserId": 2,
  "amount": 300.00,
  "paymentDate": "2026-12-04",
  "note": "Paid my share for Goa trip"
}
```

### Example balance response

```json
{
  "groupId": 1,
  "groupName": "Goa Trip 2026",
  "members": [
    { "userId": 1, "userName": "Rahul", "totalPaid": 1000.00, "totalShare": 500.00, "netBalance": 500.00 },
    { "userId": 2, "userName": "Amit", "totalPaid": 0.00, "totalShare": 300.00, "netBalance": -300.00 },
    { "userId": 3, "userName": "Aryan", "totalPaid": 0.00, "totalShare": 200.00, "netBalance": -200.00 }
  ],
  "suggestedSettlements": [
    { "fromUserId": 2, "fromUserName": "Amit", "toUserId": 1, "toUserName": "Rahul", "amount": 300.00 },
    { "fromUserId": 3, "fromUserName": "Aryan", "toUserId": 1, "toUserName": "Rahul", "amount": 200.00 }
  ]
}
```

The example is illustrative; actual member names and values come from your database.

## Database

The project uses `spring.jpa.hibernate.ddl-auto=update`, so Hibernate should create the `settlements` table when the app starts. A manual SQL definition is in `database/phase5-settlements-schema.sql`.

Do not drop or recreate your existing database. Keep the Phase 1–4 data.

## Run

1. Extract this ZIP into a new folder.
2. Open the project in IntelliJ IDEA.
3. Set Project SDK and Maven runner JDK to Java 21.
4. Keep the existing PostgreSQL Docker container running.
5. Confirm `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` match your Docker database.
6. Run `SplitMateApplication` or `mvn spring-boot:run`.
7. Login to get a fresh JWT, then test the endpoints in `postman/SplitMate-Phase-5.postman_collection.json`.

## Important behavior

- Balances are derived from expenses and settlement records; they are not stored as a second mutable balance table.
- Settlements are append-only in this phase. There is no edit/delete endpoint, because modifying historical payments requires a reversal/audit policy.
- If an expense is edited or deleted later, balances are recalculated from the current expense records plus saved settlements. Avoid changing old expenses after settling them unless you intend to review the resulting balance again.
