# DevPulse

DevPulse is a REST API for tracking internal software issues and feature requests. It helps contributors report problems and maintainers manage and resolve issues through a role-based workflow.

**Live API:** [devplus-system.onrender.com](https://devplus-system.onrender.com)

## Features

- User registration and login with JWT authentication
- Contributor and maintainer roles
- Issue creation, retrieval, updates, and deletion
- Filtering by type and status, sorting, and pagination
- Password hashing and request validation
- Local PostgreSQL and Neon cloud database support

## Tech Stack

- **Runtime:** Node.js
- **Language:** TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL (Neon)
- **Database Driver:** pg (raw SQL)
- **Authentication:** JWT, bcrypt
- **Deployment:** Render
- **Version Control:** Git and GitHub

## Workflow

```text
Register / Login → JWT Authentication → Role Authorization
                         ↓
                    Issue Management
                         ↓
                  PostgreSQL Database
```

- **Contributor:** Create and view issues, and update their own open issues.
- **Maintainer:** All contributor permissions, plus update and delete any issue.

## API Endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /api/auth/signup | Public |
| POST | /api/auth/login | Public |
| POST | /api/issues | Authenticated |
| GET | /api/issues | Public |
| GET | /api/issues/:id | Public |
| PATCH | /api/issues/:id | Authorized user |
| DELETE | /api/issues/:id | Maintainer |

For protected endpoints, send the login token in the `Authorization` header.

## Database

- **users:** Stores user details, hashed passwords, and roles.
- **issues:** Stores titles, descriptions, types, statuses, and reporter IDs.

The schema uses SQL constraints, identity columns, and automatic timestamps. Database operations use parameterized raw SQL.

## Local Setup

```bash
git clone https://github.com/Aniksaha3616/devplus-system.git
cd devplus-system
npm ci
```

Create a PostgreSQL database and run `database/schema.sql`. Create a `.env` file:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=1d
```

Use a secure JWT secret of at least 32 characters. For Neon, use a connection string with TLS verification. Never commit `.env`.

```bash
npm run dev
```

The local API runs at `http://localhost:5000`.

## Build

```bash
npm run typecheck
npm run build
node dist/server.js
```

## Deployment

The backend is deployed on Render and connected to Neon PostgreSQL.

> This is an academic demonstration project. Public maintainer registration follows the assignment specification and should be restricted in a real production application.

## Author

[Anik Saha](https://github.com/Aniksaha3616)
