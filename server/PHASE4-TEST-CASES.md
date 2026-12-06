# Phase 4 manual Postman test cases

Use a real group created in Phase 3 with at least two registered members. Save the group ID, member user IDs, and JWTs. All requests need a Bearer token.

| # | Request / scenario | Expected |
|---|---|---|
| 1 | Create EQUAL expense for 1200.00 in a two-member group | 201; two split rows of 600.00 |
| 2 | Create EQUAL expense for 100.00 in a three-member group | 201; 33.34, 33.33, 33.33; sum 100.00 |
| 3 | Create CUSTOM expense 1500.00 with 900.00 + 600.00 | 201; returned split amounts match |
| 4 | CUSTOM amounts total 1400.00 while expense is 1500.00 | 400 |
| 5 | CUSTOM split repeats the same user ID | 400 |
| 6 | CUSTOM split includes a user outside the group | 400 |
| 7 | `paidByUserId` is not a group member | 400 |
| 8 | Amount is zero or negative | 400 |
| 9 | Amount has more than two meaningful decimal places | 400 |
| 10 | Title is blank | 400 |
| 11 | Create expense without JWT | 401 |
| 12 | Non-member tries to list group expenses | 403 |
| 13 | Member lists group expenses | 200 |
| 14 | Member gets an existing expense | 200 |
| 15 | Request expense ID that does not belong to this group | 404 |
| 16 | Creator updates own expense | 200 |
| 17 | Group owner updates another member's expense | 200 |
| 18 | Ordinary member edits another member's expense | 403 |
| 19 | Ordinary member deletes another member's expense | 403 |
| 20 | Creator deletes own expense | 200 |
| 21 | Fetch deleted expense | 404 |
| 22 | List expenses for a nonexistent group | 404 |

## Equal split request

```json
{
  "title": "Dinner",
  "description": "Dinner after reaching Goa",
  "amount": 1200.00,
  "expenseDate": "2026-12-04",
  "splitType": "EQUAL",
  "paidByUserId": 1
}
```

## Custom split request

```json
{
  "title": "Hotel booking",
  "description": "Custom room allocation",
  "amount": 1500.00,
  "expenseDate": "2026-12-04",
  "splitType": "CUSTOM",
  "paidByUserId": 1,
  "splits": [
    { "userId": 1, "amount": 900.00 },
    { "userId": 2, "amount": 600.00 }
  ]
}
```

## Verify database rows

```sql
SELECT * FROM expenses ORDER BY id;
SELECT * FROM expense_splits ORDER BY expense_id, user_id;

SELECT e.id, e.title, e.amount, SUM(s.amount) AS split_total
FROM expenses e
JOIN expense_splits s ON s.expense_id = e.id
GROUP BY e.id, e.title, e.amount
ORDER BY e.id;
```
