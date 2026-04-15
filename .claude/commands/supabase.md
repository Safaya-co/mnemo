---
name: supabase-local
description: >
  Complete guide for developing with a self-hosted Supabase instance via Docker Compose.
  Use this skill whenever the user works with Supabase locally: creating tables, writing
  migrations, managing auth, storage, edge functions, backups, RLS policies, or connecting
  an app to a local Supabase. Also trigger when the user mentions supabase, PostgREST,
  GoTrue, Kong, Supavisor, or asks about local database development best practices.
  Covers guardrails, backup strategies, migration workflows, and production-readiness
  checklists. Use this skill even if the user just says "database" or "backend" in the
  context of a local Docker Supabase setup.
---

# Supabase Local Development Skill

This skill provides a complete framework for working with a self-hosted Supabase stack
running via Docker Compose. It covers architecture, daily workflows, guardrails, backup
strategies, migration management, security, and production-readiness.

---

## 1. Architecture Overview

The local Supabase stack consists of these services:

| Service         | Container              | Port  | Role                                      |
|-----------------|------------------------|-------|-------------------------------------------|
| PostgreSQL      | supabase-db            | 5432  | Core database (internal)                  |
| Kong            | supabase-kong          | 8000  | API Gateway (main entry point)            |
| GoTrue          | supabase-auth          | 9999  | Authentication server                     |
| PostgREST       | supabase-rest          | 3000  | Auto-generated REST API                   |
| Realtime        | supabase-realtime      | —     | WebSocket server for live subscriptions   |
| Storage         | supabase-storage       | 5000  | File storage API                          |
| Studio          | supabase-studio        | 3000  | Web dashboard UI                          |
| Supavisor       | supabase-pooler        | 5433* | Connection pooler                         |
| postgres-meta   | supabase-meta          | 8080  | Metadata API for Studio                   |
| Edge Runtime    | supabase-edge-functions| —     | Deno-based serverless functions           |
| Logflare        | supabase-analytics     | —     | Log management                            |
| Vector          | supabase-vector        | —     | Log pipeline                              |
| imgproxy        | supabase-imgproxy      | 8080  | Image transformation                      |

*Port may vary depending on local configuration.

### Connection Credentials (Default Dev)

```
SUPABASE_URL=http://localhost:8000
ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.dc_X5iR_VP_qT0zsiyj_I_OZ2T9FtRU2BBNWN8Bu4GE
SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJzZXJ2aWNlX3JvbGUiLAogICAgImlzcyI6ICJzdXBhYmFzZS1kZW1vIiwKICAgICJpYXQiOiAxNjQxNzY5MjAwLAogICAgImV4cCI6IDE3OTk1MzU2MDAKfQ.DaYlNEoUrrEn2Ig7tqibS-PHK5vgusbcbo7X36XVt4Q
DB_URL=postgresql://postgres:your-super-secret-and-long-postgres-password@localhost:5432/postgres
STUDIO_URL=http://localhost:8000 (login: supabase / this_password_is_insecure_and_should_be_updated)
```

---

## 2. Golden Rules (Guardrails)

These rules apply to EVERY database operation. Never skip them.

### Rule 1: ALWAYS Backup Before Destructive Operations

Before ANY of these actions, create a backup:
- Dropping or altering tables
- Dropping or altering columns
- Running DELETE or TRUNCATE
- Modifying RLS policies
- Running migrations on existing data
- Changing auth configuration
- Updating .env secrets

**Quick backup command:**
```bash
docker exec supabase-db pg_dump -U postgres -d postgres > backup_$(date +%Y%m%d_%H%M%S).sql
```

**Windows PowerShell equivalent:**
```powershell
docker exec supabase-db pg_dump -U postgres -d postgres > "backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
```

### Rule 2: Use Migrations, Never Raw DDL in Production

- All schema changes go through migration files
- Never modify the database schema directly via Studio SQL editor for permanent changes
- Studio SQL editor is for exploration and debugging only
- Keep migrations small, atomic, and reversible

### Rule 3: Always Enable RLS on New Tables

```sql
-- IMMEDIATELY after creating any table:
ALTER TABLE your_table ENABLE ROW LEVEL SECURITY;

-- Then add at least one policy before inserting data
CREATE POLICY "describe_what_this_allows"
  ON your_table
  FOR SELECT  -- or INSERT, UPDATE, DELETE, ALL
  USING (auth.uid() = user_id);  -- adapt condition
```

A table without RLS is wide open to anyone with the anon key.

### Rule 4: Never Expose SERVICE_ROLE_KEY to the Client

- `ANON_KEY` → frontend, browser, mobile app
- `SERVICE_ROLE_KEY` → server-side only (API routes, edge functions, scripts)
- The service role key bypasses all RLS policies

### Rule 5: Test Locally Before Deploying

- Always validate migrations on local Supabase before pushing to staging/production
- Use `docker compose down -v` to get a fresh database state for testing migrations from scratch
- Keep a seed file for reproducible test data

### Rule 6: Version Control Everything

Track these files in Git:
- `migrations/` directory
- `seed.sql`
- `docker-compose.yml`
- `.env.example` (with placeholder values, NEVER the real `.env`)

Add to `.gitignore`:
```
.env
volumes/db/data/
```

---

## 3. Backup & Restore Procedures

### Full Database Backup

```bash
# Backup entire database
docker exec supabase-db pg_dump -U postgres -d postgres --clean --if-exists > backup_full.sql

# Backup specific schema only
docker exec supabase-db pg_dump -U postgres -d postgres -n public > backup_public_schema.sql

# Backup specific table
docker exec supabase-db pg_dump -U postgres -d postgres -t public.your_table > backup_table.sql

# Compressed backup (for large databases)
docker exec supabase-db pg_dump -U postgres -d postgres -Fc > backup.dump
```

### Restore

```bash
# Restore from SQL file
docker exec -i supabase-db psql -U postgres -d postgres < backup_full.sql

# Restore from compressed dump
docker exec -i supabase-db pg_restore -U postgres -d postgres --clean --if-exists backup.dump
```

### Automated Daily Backup Script (Linux/Mac)

```bash
#!/bin/bash
BACKUP_DIR="./backups"
mkdir -p "$BACKUP_DIR"
FILENAME="$BACKUP_DIR/supabase_$(date +%Y%m%d_%H%M%S).sql"
docker exec supabase-db pg_dump -U postgres -d postgres --clean --if-exists > "$FILENAME"
# Keep only last 7 days of backups
find "$BACKUP_DIR" -name "*.sql" -mtime +7 -delete
echo "Backup saved: $FILENAME"
```

### Automated Backup Script (Windows PowerShell)

```powershell
$backupDir = ".\backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
$filename = "$backupDir\supabase_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
docker exec supabase-db pg_dump -U postgres -d postgres --clean --if-exists > $filename
# Keep only last 7 days
Get-ChildItem "$backupDir\*.sql" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-7) } | Remove-Item
Write-Host "Backup saved: $filename"
```

---

## 4. Migration Workflow

### Directory Structure

```
project/
├── supabase/
│   ├── migrations/
│   │   ├── 001_create_users_profile.sql
│   │   ├── 002_create_flashcards.sql
│   │   ├── 003_add_rls_policies.sql
│   │   └── 004_create_storage_buckets.sql
│   └── seed.sql
```

### Writing a Migration

Every migration file should:
1. Be numbered sequentially
2. Have a descriptive name
3. Be idempotent when possible
4. Include a comment header

```sql
-- Migration: 001_create_users_profile
-- Description: Creates the user profiles table linked to auth.users
-- Date: 2026-04-15
-- Author: regis

-- UP
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS immediately
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Public profiles are visible to all"
  ON public.profiles FOR SELECT
  USING (true);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

### Applying Migrations

**Ce projet Mnemo a DEUX instances Supabase — toujours appliquer sur les deux.**

| Instance | Rôle | Studio |
|---|---|---|
| **CLI local** (`supabase_db_Mnemo`) | Développement, typecheck, tests | http://127.0.0.1:54323 |
| **Docker self-hosted** (`supabase-db`) | Environnement proche prod, port 8000 | http://localhost:8000 |

#### 1. CLI local

```bash
supabase db push --local --include-all
```

#### 2. Docker self-hosted (PowerShell — la redirection `<` ne marche pas en PowerShell)

```powershell
# Une migration
Get-Content .\supabase\migrations\20260415120000_initial_schema.sql | docker exec -i supabase-db psql -U postgres -d postgres

# Toutes les migrations dans l'ordre
Get-ChildItem .\supabase\migrations\*.sql | Sort-Object Name | ForEach-Object {
  Write-Host "Applying $($_.Name)..."
  Get-Content $_.FullName | docker exec -i supabase-db psql -U postgres -d postgres
}
```

> **Note :** `supabase db push --db-url` échoue avec TLS sur le Docker self-hosted.
> Le port DB du self-hosted est exposé sur `5433` (mappage 5433→5432).
> Utiliser `docker exec` via PowerShell `Get-Content | docker exec -i` est la méthode fiable.

### Seeding Data

Create a `seed.sql` for reproducible test data:

```sql
-- seed.sql - Test data for local development
-- Run after all migrations

-- Insert test user via Supabase auth (use the API instead for proper auth)
-- For direct DB seeding of public tables:
INSERT INTO public.profiles (id, username, display_name)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'testuser', 'Test User')
ON CONFLICT (id) DO NOTHING;
```

---

## 5. Table Design Best Practices

### Standard Table Template

```sql
CREATE TABLE public.your_table (
  -- Primary key: always UUID for Supabase
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Foreign key to auth user
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Business columns
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
  metadata JSONB DEFAULT '{}',

  -- Timestamps: always include both
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS: mandatory
ALTER TABLE public.your_table ENABLE ROW LEVEL SECURITY;

-- Indexes: add for columns you query/filter/sort by
CREATE INDEX idx_your_table_user_id ON public.your_table(user_id);
CREATE INDEX idx_your_table_status ON public.your_table(status);
CREATE INDEX idx_your_table_created_at ON public.your_table(created_at DESC);

-- GIN index for JSONB queries (if you query inside metadata)
CREATE INDEX idx_your_table_metadata ON public.your_table USING GIN (metadata);
```

### Naming Conventions

- Tables: `snake_case`, plural (e.g., `flashcards`, `study_sessions`)
- Columns: `snake_case` (e.g., `user_id`, `created_at`)
- Indexes: `idx_tablename_columnname`
- Policies: Descriptive English sentence (e.g., `"Users can read own flashcards"`)
- Functions: `snake_case` verb-first (e.g., `calculate_next_review`, `update_updated_at`)
- Enums: use CHECK constraints or a reference table, avoid PostgreSQL ENUM type (hard to modify)

### Data Types Guide

| Use Case              | Type                  | Why                                      |
|-----------------------|-----------------------|------------------------------------------|
| Primary key           | UUID                  | Default for Supabase, distributed-safe   |
| User reference        | UUID REFERENCES auth.users | Links to auth system                |
| Short text            | TEXT                  | No need for VARCHAR(n) in Postgres       |
| Long text             | TEXT                  | Same — Postgres treats them identically  |
| Whole numbers         | INTEGER or BIGINT     | BIGINT for IDs/counters that may grow    |
| Decimals/money        | NUMERIC(p,s)          | Never use FLOAT for money                |
| True/false            | BOOLEAN               | With NOT NULL DEFAULT false              |
| Date + time           | TIMESTAMPTZ           | Always timezone-aware                    |
| Date only             | DATE                  | For birthdays, deadlines                 |
| Flexible data         | JSONB                 | For metadata, settings, variable schemas |
| Arrays                | type[]                | Use sparingly, JSONB often better        |
| Status/category       | TEXT + CHECK           | Easier to modify than ENUM              |

---

## 6. Row Level Security (RLS) Patterns

### Pattern 1: User Owns Their Data

```sql
-- SELECT: users see only their own rows
CREATE POLICY "Users read own data"
  ON public.flashcards FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT: users can only insert as themselves
CREATE POLICY "Users insert own data"
  ON public.flashcards FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: users can only update their own rows
CREATE POLICY "Users update own data"
  ON public.flashcards FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: users can only delete their own rows
CREATE POLICY "Users delete own data"
  ON public.flashcards FOR DELETE
  USING (auth.uid() = user_id);
```

### Pattern 2: Public Read, Private Write

```sql
-- Anyone can read
CREATE POLICY "Public read access"
  ON public.shared_decks FOR SELECT
  USING (true);

-- Only owner can modify
CREATE POLICY "Owner write access"
  ON public.shared_decks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

### Pattern 3: Role-Based Access

```sql
-- Check a role stored in a profiles table
CREATE POLICY "Admins can do everything"
  ON public.content FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```

### RLS Debugging

```sql
-- Check what policies exist on a table
SELECT * FROM pg_policies WHERE tablename = 'your_table';

-- Test a query as the anon role
SET ROLE anon;
SELECT * FROM public.your_table;  -- should return nothing or filtered data
RESET ROLE;

-- Test with a specific JWT (in PostgREST context)
-- Use the Supabase client with a logged-in user to test
```

---

## 7. Connecting Your Application

### JavaScript / TypeScript (supabase-js)

```javascript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'http://localhost:8000',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.dc_X5iR_VP_qT0zsiyj_I_OZ2T9FtRU2BBNWN8Bu4GE'
)

// Auth: sign up
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'securepassword123'
})

// CRUD: insert
const { data, error } = await supabase
  .from('flashcards')
  .insert({ question: 'What is RLS?', answer: 'Row Level Security', user_id: user.id })

// CRUD: select with filters
const { data, error } = await supabase
  .from('flashcards')
  .select('*')
  .eq('user_id', user.id)
  .order('created_at', { ascending: false })
  .limit(20)

// Realtime subscription
const channel = supabase
  .channel('flashcards-changes')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'flashcards' }, (payload) => {
    console.log('Change:', payload)
  })
  .subscribe()
```

### Python (supabase-py)

```python
from supabase import create_client

supabase = create_client(
    "http://localhost:8000",
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.dc_X5iR_VP_qT0zsiyj_I_OZ2T9FtRU2BBNWN8Bu4GE"
)

# Query
response = supabase.table("flashcards").select("*").eq("user_id", uid).execute()
```

### Direct SQL (psql or any Postgres client)

```bash
docker exec -it supabase-db psql -U postgres -d postgres
```

---

## 8. Storage Management

### Create a Storage Bucket

```sql
-- Via SQL
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);
```

Or via the SDK:
```javascript
const { data, error } = await supabase.storage.createBucket('avatars', {
  public: true,
  fileSizeLimit: 5242880, // 5MB
  allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp']
})
```

### Storage RLS Policies

```sql
-- Allow users to upload to their own folder
CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow public read
CREATE POLICY "Public avatar access"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');
```

---

## 9. Edge Functions

Edge functions live in `volumes/functions/` and are written in TypeScript (Deno runtime).

### Creating a Function

Create `volumes/functions/hello/index.ts`:

```typescript
import "jsr:@supabase/functions-js/edge-runtime.d.ts"

Deno.serve(async (req) => {
  const { name } = await req.json()
  const data = { message: `Hello ${name}!` }
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json' }
  })
})
```

### Calling an Edge Function

```javascript
const { data, error } = await supabase.functions.invoke('hello', {
  body: { name: 'Regis' }
})
```

---

## 10. Common Operations Cheat Sheet

### Docker Compose Commands

```bash
# Start all services
docker compose up -d

# Stop all services (keeps data)
docker compose down

# Stop and DELETE all data (fresh start)
docker compose down -v

# Restart a single service
docker compose restart kong

# View logs
docker compose logs -f auth        # follow auth logs
docker compose logs --tail 50 kong # last 50 lines of kong

# Check health of all services
docker compose ps -a
```

### Database Quick Commands

```bash
# Open psql shell
docker exec -it supabase-db psql -U postgres -d postgres

# List all tables
docker exec supabase-db psql -U postgres -d postgres -c "\dt public.*"

# Describe a table
docker exec supabase-db psql -U postgres -d postgres -c "\d public.your_table"

# Check table size
docker exec supabase-db psql -U postgres -d postgres -c "
  SELECT relname, pg_size_pretty(pg_total_relation_size(relid))
  FROM pg_catalog.pg_statio_user_tables
  ORDER BY pg_total_relation_size(relid) DESC;
"

# Check active connections
docker exec supabase-db psql -U postgres -d postgres -c "
  SELECT count(*) FROM pg_stat_activity;
"
```

---

## 11. Troubleshooting

### Windows-Specific: CRLF Issues

Files mounted from Windows into Linux containers may have CRLF line endings that
cause `exec format error` or `unexpected token: carriage return`. Fix:

```powershell
# Convert a single file
(Get-Content path\to\file.sh -Raw) -replace "`r`n", "`n" | Set-Content -NoNewline path\to\file.sh

# Convert all files in volumes/
Get-ChildItem -Recurse volumes\* -Include *.sh,*.yml,*.yaml,*.exs,*.sql,*.conf |
  ForEach-Object {
    $content = [System.IO.File]::ReadAllText($_.FullName)
    if ($content -match "`r`n") {
      [System.IO.File]::WriteAllText($_.FullName, $content.Replace("`r`n", "`n"))
      Write-Host "Converted: $($_.FullName)"
    }
  }
```

**Prevention:** Configure Git to not convert line endings:
```bash
git config --global core.autocrlf input
```

Or add `.gitattributes` to the repo:
```
* text eol=lf
```

### Port Conflicts

If a service fails to start with "port already allocated":

```powershell
# Find what's using the port
netstat -ano | findstr :5432 | findstr LISTENING

# Identify the process
tasklist /FI "PID eq <PID_NUMBER>"

# If it's a local PostgreSQL, stop it
Stop-Service postgresql-x64-17  # run as admin
```

### Container Won't Start

```bash
# Check the container's exit code and logs
docker compose ps -a
docker compose logs <service_name> --tail 50

# Nuclear option: full reset
docker compose down -v
docker compose up -d
```

### Auth Errors (connection refused to DB)

This usually means Postgres hasn't finished starting. Auth will retry and eventually
connect. If it doesn't recover after 2-3 minutes:

```bash
docker compose restart auth
```

---

## 12. Pre-Production Checklist

Before exposing your Supabase instance to real users:

- [ ] **Change ALL default secrets** in `.env`:
  - `POSTGRES_PASSWORD` (24+ chars)
  - `JWT_SECRET` (32+ chars)
  - `DASHBOARD_USERNAME` and `DASHBOARD_PASSWORD`
  - `SECRET_KEY_BASE` (64+ chars)
  - `VAULT_ENC_KEY` (32+ chars)
  - `PG_META_CRYPTO_KEY` (32+ chars)
  - `LOGFLARE_PUBLIC_ACCESS_TOKEN` and `LOGFLARE_PRIVATE_ACCESS_TOKEN`
- [ ] **Regenerate ANON_KEY and SERVICE_ROLE_KEY** from new JWT_SECRET
- [ ] **Enable RLS on every table** — verify with:
  ```sql
  SELECT tablename, rowsecurity FROM pg_tables
  WHERE schemaname = 'public' AND rowsecurity = false;
  ```
- [ ] **Set up SMTP** for real email delivery (replace fake_mail_user)
- [ ] **Configure HTTPS** via reverse proxy (Caddy, Nginx, or Traefik)
- [ ] **Set up automated backups** (daily minimum)
- [ ] **Remove or restrict Studio access** in production
- [ ] **Set `DISABLE_SIGNUP=true`** if you don't want public registration
- [ ] **Review all RLS policies** — test as anon, authenticated, and service_role
- [ ] **Set `FUNCTIONS_VERIFY_JWT=true`** for edge functions
- [ ] **Update `SITE_URL` and `API_EXTERNAL_URL`** to your real domain
- [ ] **Never commit `.env` to Git** — only `.env.example` with placeholders

---

## 13. Useful SQL Functions for Supabase

### Get Current Authenticated User

```sql
-- Works inside RLS policies and PostgREST context
auth.uid()        -- returns UUID of current user
auth.role()       -- returns 'anon', 'authenticated', or 'service_role'
auth.email()      -- returns email of current user
auth.jwt()        -- returns full JWT claims as JSON
```

### Automatic Timestamps Trigger (Reusable)

```sql
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to any table:
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.your_table
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

### Auto-Create Profile on User Signup

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## Summary of Workflow

```
1. Start stack           → docker compose up -d  (self-hosted) + supabase start (CLI local)
2. Check health          → docker compose ps -a  /  supabase status
3. Open Studio           → http://localhost:8000 (self-hosted) / http://127.0.0.1:54323 (CLI local)
4. Write migration       → supabase/migrations/YYYYMMDDHHMMSS_description.sql
5. Backup                → pg_dump avant toute opération destructive
6. Apply migration (×2)  → supabase db push --local --include-all
                           + Get-Content migration.sql | docker exec -i supabase-db psql -U postgres -d postgres
7. Enable RLS            → ALTER TABLE ... ENABLE ROW LEVEL SECURITY
8. Add policies          → CREATE POLICY ...
9. Gen types TS          → supabase gen types typescript --local > packages/shared/src/types/database.ts
10. Connect app          → supabase-js avec localhost:8000 + ANON_KEY
11. Test                 → vérifier RLS, auth flows, requêtes
12. Commit               → git add supabase/migrations/ packages/shared/src/types/database.ts
13. Before production    → changer tous les secrets, activer HTTPS, sauvegardes automatiques
```