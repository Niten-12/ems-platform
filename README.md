# EMS Platform

A role-based Employee Management System with secure authentication, Google SSO, admin controls, and separate frontend-backend architecture.

## Overview

This project contains a complete EMS platform split into frontend and backend applications:

- `ems-frontend/ems_frontend`
  Next.js 16, React 19, TypeScript, Tailwind CSS 4
- `ems-backend/ems-backend`
  Spring Boot 3.5, Java 17, Spring Security, JWT, Google OAuth2, PostgreSQL, Flyway

## Core Features

- Role-based access for `ADMIN`, `MANAGER`, and `EMPLOYEE`
- Email/password authentication
- Google sign-in flow with approval handling
- JWT access tokens with refresh-cookie sessions
- Admin user management with activate, deactivate, update, and soft-delete actions
- Session restoration from backend-authenticated state

## Project Structure

```text
Sepian Innovation/
|- README.md
|- EMS_POC1_Updated.md
|- ems-frontend/
|  \- ems_frontend/
|     |- app/
|     |- public/
|     \- package.json
\- ems-backend/
   \- ems-backend/
      |- src/
      |- docker-compose.yml
      \- pom.xml
```

## Frontend

Path: `ems-frontend/ems_frontend`

### Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- react-hot-toast
- lucide-react

### Run

```bash
cd ems-frontend/ems_frontend
npm install
npm run dev
```

### Environment

Create `.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_GOOGLE_SSO_START_URL=http://localhost:8080/oauth2/authorization/google
```

## Backend

Path: `ems-backend/ems-backend`

### Stack

- Spring Boot 3.5
- Java 17
- Spring Security
- JWT
- Google OAuth2
- Spring Data JPA
- PostgreSQL
- Flyway

### Run

```bash
cd ems-backend/ems-backend
docker-compose up -d
mvnw.cmd spring-boot:run
```

### Environment

Create `.env.properties` from `.env.properties.example`.

## Authentication Flow

- User logs in with email/password or Google
- Backend issues JWT access token
- Refresh token is stored in an HttpOnly cookie
- Frontend keeps access token in memory
- Protected routes and APIs are resolved by backend-authenticated user role

## Current Notes

- Frontend login and landing page are combined into a single polished entry experience
- Refresh sessions rotate correctly on backend refresh
- Legacy unsecured test CRUD routes were removed
- Documentation has been updated to match the current implementation

## Author

Built for Sepian Innovation EMS platform development.
