-- DomControl: схема базы данных Neon PostgreSQL
-- Сгенерировано автоматически из рабочей базы (14 таблиц)

BEGIN;

CREATE TABLE IF NOT EXISTS "users" (
  "id" text NOT NULL,
  "email" text NOT NULL,
  "password_hash" text NOT NULL,
  "salt" text NOT NULL,
  "first_name" text NOT NULL DEFAULT ''::text,
  "last_name" text NOT NULL DEFAULT ''::text,
  "phone" text DEFAULT ''::text,
  "role" text NOT NULL DEFAULT 'resident'::text,
  "complex_id" text,
  "apartment" text,
  "position" text DEFAULT ''::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "users_pkey" PRIMARY KEY (id),
  CONSTRAINT "users_email_key" UNIQUE (email)
);

CREATE TABLE IF NOT EXISTS "requests" (
  "id" text NOT NULL,
  "number" text,
  "resident_id" text,
  "resident_name" text NOT NULL,
  "resident_phone" text DEFAULT ''::text,
  "complex_id" text,
  "apartment" text DEFAULT ''::text,
  "address" text DEFAULT ''::text,
  "category" text NOT NULL,
  "title" text NOT NULL,
  "description" text DEFAULT ''::text,
  "priority" text NOT NULL DEFAULT 'medium'::text,
  "status" text NOT NULL DEFAULT 'new'::text,
  "assignee_id" text,
  "assignee_name" text DEFAULT ''::text,
  "due_at" text DEFAULT ''::text,
  "photos" jsonb DEFAULT '[]'::jsonb,
  "comments" jsonb DEFAULT '[]'::jsonb,
  "history" jsonb DEFAULT '[]'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "requests_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "bills" (
  "id" text NOT NULL,
  "user_id" text,
  "complex_id" text,
  "apartment" text DEFAULT ''::text,
  "resident_name" text DEFAULT ''::text,
  "period" text NOT NULL,
  "period_key" text NOT NULL,
  "amount" numeric NOT NULL,
  "paid" boolean NOT NULL DEFAULT false,
  "paid_date" text,
  "method" text,
  "services" jsonb DEFAULT '[]'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "bills_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "payments" (
  "id" text NOT NULL,
  "user_id" text,
  "apartment" text DEFAULT ''::text,
  "resident" text DEFAULT ''::text,
  "complex_id" text,
  "type" text NOT NULL DEFAULT 'payment'::text,
  "amount" numeric NOT NULL,
  "date" text NOT NULL,
  "status" text NOT NULL DEFAULT 'paid'::text,
  "period" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "payments_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "meters" (
  "id" text NOT NULL,
  "user_id" text NOT NULL,
  "period" text NOT NULL,
  "cold" numeric,
  "hot" numeric,
  "power" numeric,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "meters_pkey" PRIMARY KEY (id),
  CONSTRAINT "meters_user_id_period_key" UNIQUE (user_id, period)
);

CREATE TABLE IF NOT EXISTS "notifications" (
  "id" text NOT NULL,
  "user_id" text,
  "title" text NOT NULL,
  "text" text DEFAULT ''::text,
  "kind" text DEFAULT 'info'::text,
  "read" boolean NOT NULL DEFAULT false,
  "target" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "notifications_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "feedback" (
  "id" text NOT NULL,
  "user_id" text,
  "author_name" text DEFAULT ''::text,
  "contact" text DEFAULT ''::text,
  "kind" text DEFAULT 'other'::text,
  "text" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "feedback_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "parking_spaces" (
  "id" text NOT NULL,
  "complex_id" text,
  "number" text NOT NULL,
  "apartment" text DEFAULT ''::text,
  "owner" text DEFAULT ''::text,
  "car" text DEFAULT ''::text,
  "status" text NOT NULL DEFAULT 'free'::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "parking_spaces_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "cleaning_tasks" (
  "id" text NOT NULL,
  "complex_id" text,
  "zone" text NOT NULL,
  "employee" text DEFAULT ''::text,
  "date" text DEFAULT ''::text,
  "time" text DEFAULT ''::text,
  "work" text DEFAULT ''::text,
  "status" text NOT NULL DEFAULT 'planned'::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "cleaning_tasks_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "announcements" (
  "id" text NOT NULL,
  "complex_id" text,
  "title" text NOT NULL,
  "text" text NOT NULL DEFAULT ''::text,
  "kind" text DEFAULT 'work'::text,
  "published" boolean NOT NULL DEFAULT true,
  "author_name" text DEFAULT ''::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "announcements_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "conversations" (
  "id" text NOT NULL,
  "complex_id" text,
  "resident_id" text,
  "title" text NOT NULL,
  "subtitle" text DEFAULT ''::text,
  "resident_title" text,
  "resident_subtitle" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  "is_general" boolean NOT NULL DEFAULT false,
  CONSTRAINT "conversations_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "messages" (
  "id" text NOT NULL,
  "conversation_id" text NOT NULL,
  "sender_id" text,
  "sender_name" text DEFAULT ''::text,
  "text" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "messages_pkey" PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS "role_permissions" (
  "role" text NOT NULL,
  "permission" text NOT NULL,
  "allowed" boolean NOT NULL DEFAULT false,
  CONSTRAINT "role_permissions_pkey" PRIMARY KEY (role, permission)
);

CREATE TABLE IF NOT EXISTS "app_meta" (
  "key" text NOT NULL,
  "value" text,
  CONSTRAINT "app_meta_pkey" PRIMARY KEY (key)
);

COMMIT;
