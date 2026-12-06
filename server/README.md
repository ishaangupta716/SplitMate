# SplitMate — Phase 3: Groups & Members

This project extends the existing Phase 1 foundation and Phase 2 JWT authentication.
It uses Java 21, Spring Boot 3.5.7, Spring Data JPA, Spring Security, JWT and PostgreSQL.

## What Phase 3 implements

- Create an expense group. The authenticated creator is automatically added as `OWNER`.
- List groups for the authenticated user.
- View group details and members (membership required).
- Update or delete a group (owner only).
- Add a registered user by email (owner only).
- Remove a member (owner only; owner cannot remove themselves).
- Duplicate membership is prevented by a database unique constraint.
- Request validation and consistent API errors.

## Run locally

1. Start Docker Desktop.
2. From this directory run `docker compose up -d`.
3. Open the project in IntelliJ and reload Maven.
4. Use Java 21 as the project SDK.
5. Run `SplitMateApplication`.
6. Check `GET http://localhost:8080/api/health`.

Configuration is in `src/main/resources/application.yml`. The default database credentials and JWT secret are for local development only. Set a private `JWT_SECRET` before deploying.

## Authentication

Register and log in using the existing Phase 2 endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`

Copy the returned `token` and send it on every `/api/groups` request:

`Authorization: Bearer YOUR_TOKEN`

## Phase 3 API

| Method | URL | Access |
|---|---|---|
| POST | `/api/groups` | Authenticated |
| GET | `/api/groups` | Authenticated |
| GET | `/api/groups/{groupId}` | Group member |
| PUT | `/api/groups/{groupId}` | Owner |
| DELETE | `/api/groups/{groupId}` | Owner |
| POST | `/api/groups/{groupId}/members` | Owner |
| GET | `/api/groups/{groupId}/members` | Group member |
| DELETE | `/api/groups/{groupId}/members/{userId}` | Owner |

### Create a group

`POST /api/groups`

```json
{
  "name": "Goa Trip",
  "description": "Shared expenses for our Goa trip"
}
```

Expected status: `201 Created`. The response includes the group and its owner as the first member.

### Add a member

First register another account using `/api/auth/register`. Then, as the group owner:

`POST /api/groups/1/members`

```json
{
  "email": "friend@example.com"
}
```

Expected status: `200 OK`. The response includes the updated member list.

### List my groups

`GET /api/groups`

Expected status: `200 OK`, with a JSON array. A user with no groups receives `[]`.

### View a group

`GET /api/groups/1`

Expected status: `200 OK` for a member. A non-member receives `403 Forbidden`.

### Update a group

`PUT /api/groups/1`

```json
{
  "name": "Goa Trip 2027",
  "description": "Updated trip details"
}
```

Only the owner can update it.

### List group members

`GET /api/groups/1/members`

Only a member can view the list.

### Remove a member

`DELETE /api/groups/1/members/2`

Only the owner can remove another member. The owner cannot remove themselves; delete the group instead.

### Delete a group

`DELETE /api/groups/1`

Only the owner can delete the group. Its membership rows are deleted with it.

## Suggested Postman test sequence

1. Register user A and save token A.
2. Register user B and save token B.
3. Log in as A; create a group; note the returned group ID.
4. As A, add B by B's email.
5. As B, call `GET /api/groups` and verify the new group appears.
6. As B, call `GET /api/groups/{id}/members`.
7. As B, try to update the group; expect `403`.
8. As A, remove B.
9. As B, try to view the group; expect `403`.
10. As A, delete the group.

## Database tables

Hibernate creates/updates these tables because `spring.jpa.hibernate.ddl-auto=update` is configured:

- `expense_groups`: group details and creator foreign key.
- `group_members`: user/group membership, role and join timestamp.

The `(group_id, user_id)` pair is unique, so the same user cannot join a group twice.

## Design notes and current scope

- The existing `users` table and `User` entity are reused; no duplicate user model is introduced.
- Group ownership is represented by a `group_members` row with role `OWNER`.
- The creator is automatically inserted as an owner in the same transaction as group creation.
- Only registered users can be added. Email invitations for users who do not yet have accounts are not implemented.
- There is no leave-group endpoint in this phase.
- Group delete cascades to its membership rows, not to users.
- Expense records, balances, settlements and frontend screens are later phases.
- `ddl-auto=update` is convenient for local development. Use versioned database migrations before production.

## Git milestone

After verifying the build and API tests:

```bash
git add .
git commit -m "feat: implement groups and member management"
```
