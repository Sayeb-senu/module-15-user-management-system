# User Management System — Express.js REST API

A structured MVC-style backend built with Express.js, MongoDB/Mongoose and JWT authentication. It implements all 20 endpoints in the assignment.

## Requirements
- Node.js 18+
- MongoDB local instance or MongoDB Atlas connection string

## Setup

```bash
git clone https://github.com/Sayeb-senu/module-15-user-management-system.git
cd module-15-user-management-system
npm install
```

Copy `.env.example` to `.env` and configure `MONGODB_URI` and a strong `JWT_SECRET`.

```bash
npm run dev
```

The API runs at `http://localhost:5000`; routes are prefixed with `/api/users`.

## Authentication
For protected endpoints, send:

```http
Authorization: Bearer <JWT>
```

The first account is created with role `user`. Promote an account to admin using a trusted database operation for a classroom demo. Do not expose an unauthenticated public admin-registration endpoint.

## Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/create-user` | Public |
| GET | `/read-user` | Authenticated |
| PUT | `/update-user` | Authenticated |
| DELETE | `/delete-user` | Authenticated |
| GET | `/all-users` | Admin |
| GET | `/user/:id` | Authenticated |
| POST | `/login` | Public (rate limited) |
| POST | `/logout` | Authenticated |
| PUT | `/change-password` | Authenticated |
| PUT | `/update-profile` | Authenticated |
| PUT | `/make-admin/:id` | Admin |
| PUT | `/remove-admin/:id` | Admin |
| GET | `/search?q=keyword` | Admin |
| GET | `/filter?role=user&isBlocked=false` | Admin |
| PATCH | `/block-user/:id` | Admin |
| PATCH | `/unblock-user/:id` | Admin |
| POST | `/verify-email` | Public |
| POST | `/resend-verification` | Public |
| POST | `/upload-profile-picture` | Authenticated |
| DELETE | `/delete-account` | Authenticated |

## Example request bodies

**Create user**
```json
{ "name": "Jane Doe", "email": "jane@example.com", "password": "StrongPass123", "phone": "0123456789" }
```

**Login**
```json
{ "email": "jane@example.com", "password": "StrongPass123" }
```

**Change password**
```json
{ "currentPassword": "StrongPass123", "newPassword": "EvenStronger123" }
```

**Verify email**
```json
{ "email": "jane@example.com", "token": "<token-from-email-or-development-console>" }
```

**Upload profile picture**
Use `multipart/form-data` with field name `profilePicture`. JPG, PNG and WEBP files up to 2 MB are accepted.

## Notes
- Passwords are hashed with bcrypt before storage and are never returned in API responses.
- JWT sessions are invalidated on logout and password change through `tokenVersion`.
- Admin-only actions are protected by middleware.
- Email delivery is optional: configure SMTP variables to send real verification emails. Without SMTP, the token is printed to the server console for local testing.
- Uploaded profile pictures are stored locally in `uploads/profiles`; use object storage for production deployments.
- The read, update and delete routes operate on the authenticated user. User listing, search, filtering and role/block management are admin-only.
- For production, configure a specific CORS origin, HTTPS, stronger request validation, structured logging, and cloud file storage.

## Standard response format

```json
{
  "success": true,
  "message": "User created successfully",
  "data": {}
}
```
