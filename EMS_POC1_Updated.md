# EMS — Employee Management System
### POC-1 · Complete System Design & Technical Documentation
**Version:** V1.0 — Foundation Release  
**Date:** March 2026  
**Frontend:** Next.js 16 + Tailwind CSS 4 + TypeScript (App Router)  
**Backend:** Spring Boot 3.5.x + Java 17  
**Database:** PostgreSQL 16+ + Flyway + HikariCP  
**Auth:** Spring Security 6.x + JWT (JJWT 0.12.x) + BCrypt  
**Key Focus:** Authentication · Authorization · RBAC · API Versioning · Testing

---

## Sections
[01 Overview](#01-overview) · [02 Tech Stack](#02-tech-stack) · [03 Roles/RBAC](#03-rolesrbac) · [04 Auth/JWT](#04-authjwt) · [05 Database](#05-database) · [06 API Design](#06-api-design) · [07 Errors](#07-errors) · [08 Folders](#08-folders) · [09 Testing](#09-testing) · [10 Docker](#10-docker) · [11 V2 Roadmap](#11-v2-roadmap) · [12 Tools & AI](#12-tools--ai)

---

## 01 Overview

### 1.1 What We Are Building

| Capability | Description |
|------------|-------------|
| User Authentication | Secure login with email + password. JWT token issued on success. All sessions stateless. |
| Role-Based Access | 3 roles (ADMIN → Employee). Every API call checked against the caller's role before execution. |
| Employee Management | Create, read, update, soft-delete employee records. Role-scoped — managers see only their department. |
| Department Management | Manage organizational departments. Assign managers. Track headcount. |
| Profile Management | Extended employee profiles — job title, salary, hire date, emergency contact, address. |
| API Versioning | V1 and V2 endpoints coexist and are clubbed together. Not separate or frozen. |

### 1.2 The Core Concept — RBAC in 3 Layers

| Layer | What It Does | Example |
|-------|-------------|---------|
| Authentication | Proves WHO you are | Login with email + password → receive JWT token |
| Authorization | Decides WHAT you can do | Token carries role → role determines allowed actions |
| RBAC Enforcement | Applies rules on every request | Manager tries to delete employee → 403 Forbidden |

### 1.3 Versioning Philosophy — V1 + V2 Clubbed

> ⚠️ V1 and V2 are **clubbed together** — not separate, not frozen. New features are added alongside existing ones.
V1 is the base implementation.
V2 features are added incrementally alongside V1 without freezing endpoints during the PoC phase.

| Version | Status | What It Contains | URL Prefix |
|---------|--------|-----------------|------------|
| V1 | ✅ Foundation | Core CRUD, Auth, RBAC, 3 roles, validations, error handling | /api/v1/... |
| V2 | 📋 Clubbed with V1 | Audit logs, refresh tokens, pagination, bulk ops, rate limiting, **log zipping** | /api/v2/... |
| V3 | 🔮 Future | Search, analytics, notifications, org chart API, reporting | /api/v3/... |

### 1.4 High-Level Architecture — 3-Tier System

| Tier | Technology | Responsibility | Port |
|------|-----------|----------------|------|
| Presentation | Next.js 16 + Tailwind 4 | UI rendering, client auth restoration, role-aware components, fetch-based API calls | :3000 |
| Business Logic | Spring Boot + Java 17 | REST APIs, auth, authorization, business rules, validation, error handling | :8080 |
| Data | PostgreSQL 16+ + Flyway | Persistent storage, relationships, ACID transactions, schema migrations | :5432 |
| DB GUI | DBeaver | Visual DB management, SQL editor, ER diagram generation | Desktop |

**Communication Flow:**
1. Browser → Next.js App Router (routing + SSR)
2. Next.js → Spring Boot REST API (JWT in Authorization header)
3. Spring Security → validates JWT token → checks role
4. Controller → Service → Repository → PostgreSQL (query)
5. Response flows back: PostgreSQL → Repository → Service → Controller → JSON → Next.js → Browser

---

## 02 Tech Stack

### 2.1 Frontend — Next.js 16 + Tailwind CSS 4

| Property | Details |
|----------|---------|
| Framework | Next.js 16 with App Router — NOT Pages Router |
| Styling | Tailwind CSS 4 — utility-first CSS |
| Language | TypeScript — type safety, better IDE support |
| State Management | React Context + in-memory access token state |
| HTTP Client | Native fetch wrappers with refresh retry and auth events |
| Forms | Controlled React forms with backend validation responses |
| Route Protection | Reusable client-side role guard with session restore and redirect |

### 2.2 Backend — Spring Boot 3.5.x + Java 17

| Property | Details |
|----------|---------|
| Framework | Spring Boot 3.5.x — latest stable |
| Java Version | Java 17 — current project runtime |
| Security | Spring Security 6.x — Security Filter Chain, @PreAuthorize RBAC at method level |
| Password Hashing | BCrypt (strength=12) — confirmed for V1 |
| JWT Library | JJWT 0.12.x — JWT creation, HS256 signing, claim extraction, expiry validation |
| ORM | Spring Data JPA + Hibernate 6 — repository pattern, zero SQL for basic CRUD |
| Validation | Spring Validation (Hibernate Validator) — @NotBlank, @Email, @Size, @Pattern |
| Build Tool | Maven 3.9.x |
| API Docs | Not yet added in codebase |
| Migrations | Flyway — versioned SQL files for users, status, sessions, auth provider, cleanup |

### 2.3 Database — PostgreSQL 16+ with Docker

| Property | Details |
|----------|---------|
| Engine | PostgreSQL 16+ — ACID compliant, open source |
| Dev Deploy | Docker: postgres:16-alpine — instant setup, isolated |
| Migrations | Flyway — versioned SQL migration files ✅ |
| Connection Pool | HikariCP — max-pool-size: 20, min-idle: 5 |
| GUI Tool | DBeaver — ER diagrams, SQL editor |
| Prod Deploy | AWS RDS PostgreSQL 16 or Google Cloud SQL |

---

## 03 Roles/RBAC

> ⚠️ **Mentor Update:** Roles reduced from 5 to 3.
> - CEO role → **Removed**
> - CEO + HR Admin + Admin → clubbed into single **ADMIN** role
> - Manager + Team Lead → clubbed into single **MANAGER** role

### 3.1 The 3-Role Hierarchy

| # | Role | Level | Core Responsibilities | What They Can Do in EMS |
|---|------|-------|----------------------|------------------------|
| 1 | **ADMIN** | SUPER | Full org oversight, hiring, payroll, compliance | Full CRUD on ALL. Audit logs. Assign ANY role. Delete departments. Salary access. |
| 2 | **MANAGER** | MEDIUM | Dept management, team supervision, performance reviews | View/edit own dept employees. NO salary. NO delete. |
| 3 | **Employee** | USER | Individual contributor | View and update OWN profile only. Own salary only. |

### 3.2 Complete Permission Matrix

> Legend: ✅ Full Access · 🔷 Own Department Only · 🔶 Own Data Only · ❌ Forbidden

| Action / Resource | ADMIN | MANAGER | Employee |
|------------------|-------|---------|----------|
| Login / Logout | ✅ | ✅ | ✅ |
| GET /auth/me | ✅ | ✅ | ✅ |
| List All Employees | ✅ | 🔷 | ❌ |
| View Single Employee | ✅ | 🔷 | 🔶 |
| Create Employee | ✅ | ❌ | ❌ |
| Edit Employee (Full) | ✅ | 🔷 | 🔶 |
| Edit Employee (Partial) | ✅ | 🔷 | 🔶 |
| Delete Employee | ✅ | ❌ | ❌ |
| View Salary | ✅ | ❌ | 🔶 |
| Edit Salary | ✅ | ❌ | ❌ |
| List Departments | ✅ | 🔷 | ❌ |
| Create Department | ✅ | ❌ | ❌ |
| Delete Department | ✅ | ❌ | ❌ |
| Assign Role to User | ✅ | ❌ | ❌ |
| View Audit Logs (V2) | ✅ | ❌ | ❌ |

---

## 04 Auth/JWT

### 4.1 Why JWT?

| Aspect | Session-Based ❌ | JWT ✅ Our Choice |
|--------|----------------|-----------------|
| Server State | STATEFUL — server stores sessions | STATELESS — server only verifies signature |
| Scalability | HARD — all instances must share session store | EASY — any server can validate any token |
| Role in Request | NO — DB query on every request | YES — role embedded in JWT payload |
| Performance | SLOWER — DB lookup on every request | FASTER — only cryptographic verification |

### 4.2 Login Flow — 9 Steps

| Step | Where | What Happens |
|------|-------|-------------|
| 1 | Next.js Login Form | User enters email + password. Zod validates format client-side. |
| 2 | Axios → Backend | POST /api/v1/auth/login with { email, password } |
| 3 | AuthController | @Valid triggers Hibernate Validator on DTO |
| 4 | AuthService.login() | Query DB — email + is_active=true check |
| 5 | BCryptPasswordEncoder | BCrypt.verify(rawPassword, storedHash). Cost factor 12. |
| 6 | JwtService.generateToken() | Build JWT with claims: sub, role, dept_id, email, exp=now+30min |
| 7 | AuthController Response | HTTP 200 with { access_token, token_type, expires_in, role, user_id } |
| 8 | Zustand authStore | Store token in MEMORY only — NOT localStorage |
| 9 | router.push() | Redirect to /dashboard |

### 4.3 Password Security Rules

| Rule | Implementation |
|------|---------------|
| Never store plaintext | BCrypt strength=12. One-way hash with random salt. ✅ Confirmed |
| Minimum complexity | 8+ chars, 1 uppercase, 1 digit, 1 special character |
| No information leakage | Same error for wrong email AND wrong password |
| Token storage | JWT in Zustand memory ONLY — NOT localStorage (XSS risk) |
| Token expiry | 30 minutes. After expiry → 401 → redirect to login |

---

## 05 Database

### 5.1 Entity Relationships

| Relationship | Type | Description |
|-------------|------|-------------|
| users → departments | Many-to-One | Many users belong to one department |
| departments → users (manager) | One-to-One | Each department has one manager |
| users → employee_profiles | One-to-One | Each user has exactly one extended profile |
| users → users (manager_ref) | Self-referencing | Direct supervisor reference (nullable) |

### 5.2 Flyway Migration Strategy ✅ Confirmed

| Migration File | What It Does |
|---------------|-------------|
| V1__create_departments.sql | Creates departments table |
| V2__create_users.sql | Creates users table with FK to departments |
| V3__create_employee_profiles.sql | Creates employee_profiles with CASCADE delete |
| V4__seed_admin_user.sql | Inserts default ADMIN user (bcrypt-hashed password) |
| V5__add_indexes.sql | Adds performance indexes |
| V6__... | V2 features — audit logs, refresh tokens |

> ⚠️ `hibernate.ddl-auto` MUST be set to `validate`. NEVER use `create`, `update`, or `create-drop`. Flyway owns the schema.

---

## 06 API Design

> All V1 endpoints live under `/api/v1/`. V1 + V2 are clubbed — not separate or frozen.

### 6.1 Auth Endpoints — Public (No JWT Required)

| Method | Endpoint | Request | Response 200 |
|--------|----------|---------|-------------|
| POST | /api/v1/auth/login | { email, password } | { access_token, token_type, expires_in, role, user_id } |
| POST | /api/v1/auth/logout | Bearer token in header | { message: "Logged out successfully" } |
| GET | /api/v1/auth/me | Bearer token in header | { id, firstName, lastName, email, role, dept_id } |

### 6.2 Employee Endpoints — JWT Required

| Method | Endpoint | Allowed Roles | Notes |
|--------|----------|--------------|-------|
| GET | /api/v1/employees | ADMIN, MANAGER | MANAGER filtered to own dept |
| GET | /api/v1/employees/{id} | All roles | Employee can only get own |
| POST | /api/v1/employees | ADMIN | Creates user + profile atomically |
| PUT | /api/v1/employees/{id} | ADMIN, MANAGER, Employee (own) | Full replacement. Salary role-gated. |
| PATCH | /api/v1/employees/{id} | ADMIN, MANAGER, Employee (own) | Partial update |
| DELETE | /api/v1/employees/{id} | ADMIN | SOFT DELETE — sets is_active=false |
| PATCH | /api/v1/employees/{id}/role | ADMIN only | Change user role |

### 6.3 Department Endpoints — JWT Required

| Method | Endpoint | Allowed Roles | Notes |
|--------|----------|--------------|-------|
| GET | /api/v1/departments | ADMIN, MANAGER | MANAGER sees only own dept |
| GET | /api/v1/departments/{id} | ADMIN, MANAGER (own) | Includes manager info and headcount |
| GET | /api/v1/departments/{id}/employees | ADMIN, MANAGER (own) | All active employees in dept |
| POST | /api/v1/departments | ADMIN | Auto-validates unique name |
| PUT | /api/v1/departments/{id} | ADMIN | Update name, description, manager |
| DELETE | /api/v1/departments/{id} | ADMIN only | Only if 0 active employees |

### 6.4 Profile Endpoints — JWT Required

| Method | Endpoint | Allowed Roles | Notes |
|--------|----------|--------------|-------|
| GET | /api/v1/employees/{id}/profile | ADMIN, Employee (own) | Salary hidden unless ADMIN |
| PATCH | /api/v1/employees/{id}/profile | ADMIN, Employee (own, limited) | Employee cannot update salary or hire_date |

---

## 07 Errors

### 7.1 Standard Error Response Format

```json
{
  "error": {
    "code": "EMPLOYEE_NOT_FOUND",
    "message": "Employee with ID xyz not found",
    "status": 404,
    "timestamp": "2026-03-15T10:30:00Z",
    "path": "/api/v1/employees/xyz",
    "details": [
      { "field": "email", "message": "must be a valid email address" }
    ]
  }
}
```

### 7.2 HTTP Status Code Reference

| Code | Name | When EMS Returns This |
|------|------|----------------------|
| 200 | OK | Successful GET, PUT, PATCH |
| 201 | Created | Successful POST |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Malformed JSON body |
| 401 | Unauthorized | No token, expired, invalid signature |
| 403 | Forbidden | Valid token but role insufficient |
| 404 | Not Found | UUID doesn't exist or is soft-deleted |
| 409 | Conflict | Email exists, duplicate dept name |
| 422 | Unprocessable | Hibernate Validator fails |
| 500 | Server Error | Unhandled exception |

---

## 08 Folders

### 8.1 Backend — Spring Boot

```
ems-backend/
├── src/main/java/com/ems/
│   ├── EmsApplication.java
│   ├── api/
│   │   ├── v1/
│   │   │   ├── AuthControllerV1.java
│   │   │   ├── EmployeeControllerV1.java
│   │   │   ├── DepartmentControllerV1.java
│   │   │   └── ProfileControllerV1.java
│   │   └── v2/
│   ├── config/
│   │   ├── SecurityConfig.java
│   │   ├── JwtConfig.java
│   │   └── OpenApiConfig.java
│   ├── security/
│   │   ├── JwtAuthenticationFilter.java
│   │   ├── JwtService.java
│   │   └── UserDetailsServiceImpl.java
│   ├── model/
│   │   ├── User.java
│   │   ├── Department.java
│   │   ├── EmployeeProfile.java
│   │   └── Role.java  ← enum: ADMIN, MANAGER, EMPLOYEE
│   ├── dto/
│   │   ├── request/
│   │   └── response/
│   ├── repository/
│   │   ├── UserRepository.java
│   │   ├── DepartmentRepository.java
│   │   └── EmployeeProfileRepository.java
│   ├── service/
│   │   ├── AuthService.java
│   │   ├── EmployeeService.java
│   │   └── DepartmentService.java
│   └── exception/
│       ├── GlobalExceptionHandler.java
│       ├── ResourceNotFoundException.java
│       └── InsufficientPermissionException.java
├── src/main/resources/
│   ├── application.yml
│   ├── application-dev.yml
│   ├── application-prod.yml
│   └── db/migration/
│       ├── V1__create_departments.sql
│       ├── V2__create_users.sql
│       ├── V3__create_employee_profiles.sql
│       └── V4__seed_admin_user.sql
└── src/test/java/com/ems/
    ├── unit/
    └── integration/
```

### 8.2 Frontend — Next.js 14

```
ems-frontend/
├── src/app/
│   ├── (auth)/login/page.tsx
│   ├── dashboard/page.tsx
│   ├── employees/
│   │   ├── page.tsx
│   │   ├── new/page.tsx
│   │   └── [id]/page.tsx
│   ├── departments/page.tsx
│   └── profile/page.tsx
├── src/middleware.ts
├── src/lib/api/
│   ├── axiosInstance.ts
│   ├── authApi.ts
│   ├── employeeApi.ts
│   └── departmentApi.ts
├── src/lib/utils/
│   ├── roleGuard.ts
│   └── tokenUtils.ts
├── src/store/authStore.ts
├── src/components/
│   ├── layout/Navbar.tsx
│   ├── auth/RoleGuard.tsx
│   └── ui/
└── src/types/
```

---

## 09 Testing

### 9.1 Testing Pyramid

| Test Type | Count | Tool | What Gets Tested |
|-----------|-------|------|-----------------|
| Unit Tests | 40+ | JUnit 5 + Mockito | JwtService, EmployeeService, validators, BCrypt |
| Integration Tests | 30+ | @SpringBootTest + MockMvc | Full HTTP flow → H2 DB → response |
| RBAC Tests | 20+ | @WithMockUser | Every endpoint × every role (200 vs 403) |
| Validation Tests | 15+ | MockMvc | Bad requests, invalid email, weak password → 422 |

### 9.2 Critical Test Cases

| # | Test Scenario | Expected |
|---|--------------|----------|
| 1 | POST /login valid credentials | 200 + JWT |
| 2 | POST /login wrong password | 401 |
| 3 | POST /login non-existent email | 401 (same message) |
| 4 | Protected endpoint with expired JWT | 401 |
| 5 | Employee calls GET /employees | 403 |
| 6 | Employee calls GET /employees/{own-id} | 200 |
| 7 | MANAGER calls DELETE /employees/{id} | 403 |
| 8 | MANAGER calls GET /employees — own dept only | 200 Filtered |
| 9 | POST /employees with invalid email | 422 + details |
| 10 | ADMIN calls every endpoint | All 200/201/204 |

---

## 10 Docker

### 10.1 Setup

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ems_db
      POSTGRES_USER: ems_user
      POSTGRES_PASSWORD: ems_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

### 10.2 Commands

```bash
docker-compose up -d      # Start PostgreSQL
docker-compose down       # Stop PostgreSQL
docker-compose logs -f    # View logs
```

---

## 11 V2 Roadmap

| Priority | Feature | Description |
|----------|---------|-------------|
| P1 HIGH | Refresh Tokens | Short-lived access (15min) + long-lived refresh (7 days) |
| P1 HIGH | Audit Logging | Track every CREATE/UPDATE/DELETE with actor + timestamp |
| P1 HIGH | Rate Limiting | Max 5 failed logins → 15min lockout. Bucket4j library |
| **P1 HIGH** | **Log Zipping** | **Compress audit/application logs to reduce storage space ✅ Mentor confirmed** |
| P2 MED | Pagination | GET /api/v2/employees?page=0&size=20&sort=lastName |
| P2 MED | Password Reset | Email-based flow with timed token |
| P2 MED | Bulk Operations | POST /api/v2/employees/bulk-create |
| P3 LOW | Search | Full-text search on name, email, job title |
| P3 LOW | Analytics API | Headcount by dept/role, recent hires, org chart |

---

## 12 Tools & AI

| Tool / AI | Category | How Used |
|-----------|---------|---------|
| Claude (Anthropic) | AI | System design, RBAC design, API design, documentation |
| SpringDoc OpenAPI | API Docs | Auto-generates Swagger UI at /swagger-ui.html |
| DBeaver | DB GUI | Visual PostgreSQL management, ER diagrams |
| Docker + Docker Compose | DevOps | Containerize PostgreSQL for local dev |
| JUnit 5 + Mockito | Testing | Unit and integration tests for Spring Boot |
| Postman / Insomnia | API Test | Manual API testing during development |
| GitHub Copilot | AI Coding | Optional code completion |
| Draw.io | Diagrams | Architecture and flow diagrams |

---

## Implementation Plan (Step-by-Step)

| Step | Task | Definition of Done | Depends On |
|------|------|-------------------|------------|
| **01** | **Project Setup & Docker** ← *Currently Here* | Spring Boot starts. Hello World 200. PostgreSQL Docker running. | — |
| 02 | Flyway + DB Schema | All migration files execute. All tables exist. | Step 01 |
| 03 | JPA Entities + Repositories | User, Department, EmployeeProfile mapped. findByEmail() works. | Step 02 |
| 04 | DTOs + Validation | All DTOs with @Valid. 422 for invalid input. | Step 03 |
| 05 | JWT Core — JwtService | generateToken(), isTokenValid() all unit-tested. | Step 04 |
| 06 | Spring Security + JwtFilter | All endpoints protected. Filter chain verified. | Step 05 |
| 07 | Auth Endpoints | Login returns JWT. /me works. 7 auth tests pass. | Step 06 |
| 08 | Employee CRUD + RBAC | All 7 endpoints working. 15 RBAC tests pass. | Step 07 |
| 09 | Department Endpoints | All 6 endpoints with role enforcement tests. | Step 08 |
| 10 | Global Exception Handler | Standard error JSON always returned. | Step 08 |
| 11 | Full Test Suite | 90+ tests. JaCoCo coverage > 80%. | Steps 7–10 |
| 12 | Next.js — Auth Pages | Login works. JWT in Zustand. Middleware redirects. | Step 11 |
| 13 | Next.js — Employee Pages | List, detail, create pages. Role-aware UI. | Step 12 |
| 14 | V1 Freeze + Swagger | API contract at /swagger-ui.html. V2 planning started. | Step 13 |

---

> ✅ **EMS POC-1 — READY TO BUILD**  
> Next.js 14 + Spring Boot 3.3.x + Java 21 + PostgreSQL 16+  
> **Start with Step 01:** `docker-compose up` → Spring Boot starts → DB connects
