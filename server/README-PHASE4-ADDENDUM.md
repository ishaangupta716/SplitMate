# SplitMate Phase 4 — Expense Engine

Phase 4 extends the tested Phase 3 project. It adds expense CRUD, equal splits, custom splits, and group-member authorization.

## Features

- Create an expense inside a group.
- Select the group member who paid.
- Split equally among every current group member. Any leftover cents are assigned one-by-one in ascending user ID order so the split total always equals the expense total.
- Split by custom amounts. Every split user must be a current group member, users cannot be repeated, and custom split amounts must add up exactly to the expense amount.
- List expenses in a group and retrieve one expense.
- Update or delete an expense only when the caller created it or is the group owner.
- Any current group member can view and create expenses.
- Deleting a group cascades to its expenses and their split rows.

## API endpoints

All endpoints require `Authorization: Bearer <JWT>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/groups/{groupId}/expenses` | Create an expense |
| GET | `/api/groups/{groupId}/expenses` | List group expenses |
| GET | `/api/groups/{groupId}/expenses/{expenseId}` | Get one expense |
| PUT | `/api/groups/{groupId}/expenses/{expenseId}` | Update an expense |
| DELETE | `/api/groups/{groupId}/expenses/{expenseId}` | Delete an expense |

## Example: equal split

`POST http://localhost:8080/api/groups/1/expenses`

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

No `splits` array is sent for `EQUAL`. The service splits the total among all current group members.

## Example: custom split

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

The custom split sum must equal `amount` exactly. Amounts support up to two decimal places.

## Authorization rules

- Non-members receive `403 Forbidden` for expense routes.
- A payer and every split participant must be a current member of the group.
- Only the expense creator or group owner can update/delete that expense.
- A member can create an expense even when another member is selected as payer.

## Database

Hibernate uses `ddl-auto: update` in the supplied development configuration and should create the new tables automatically when the application starts. A reference SQL script is also included at `database/phase4-expenses-schema.sql`. Do not execute the script on top of an already auto-created schema unless you have checked the existing tables first.

## Run

Open the project in IntelliJ, select JDK 21 for the project/Maven importer, and run `SplitMateApplication`. If Maven is installed, run `mvn clean test` and `mvn spring-boot:run` from the project root. If Maven is not on PATH, use IntelliJ's Maven tool window or the project's Maven wrapper if one is present.
