-- ============================================================
-- СУПЕРБАЗА УРАЛЬСК ОНЛАЙН — PostgreSQL миграция
-- ============================================================
-- Вставить в SQL Editor на https://supabase.com/dashboard/project/kunqvrhuaiophtcatfja
-- Нажать Run. Таблицы создадутся автоматически.
-- ============================================================

-- Расширение для UUID
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pgcrypto;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Пользователи
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  password text NOT NULL,
  roles text[] DEFAULT '{}',
  department text,
  status text DEFAULT 'pending',
  avatar text DEFAULT '',
  notes text DEFAULT '',
  reports_count integer DEFAULT 0,
  tests_passed integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  last_login timestamptz
);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_roles ON users USING gin(roles);

-- Новости
CREATE TABLE IF NOT EXISTS news (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text DEFAULT 'general',
  author uuid REFERENCES users(id),
  author_name text,
  image text DEFAULT '',
  pinned boolean DEFAULT false,
  views integer DEFAULT 0,
  department text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_news_pinned ON news(pinned);
CREATE INDEX IF NOT EXISTS idx_news_created ON news(created_at DESC);

-- Голосования
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  options jsonb DEFAULT '[]',
  created_by uuid REFERENCES users(id),
  created_by_name text,
  status text DEFAULT 'active',
  eligible_roles text[] DEFAULT '{}',
  results_visible_to text DEFAULT 'all',
  allow_multiple_votes boolean DEFAULT false,
  deadline timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Собрания
CREATE TABLE IF NOT EXISTS meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  datetime timestamptz NOT NULL,
  location text DEFAULT 'Онлайн',
  created_by uuid REFERENCES users(id),
  created_by_name text,
  attendees uuid[] DEFAULT '{}',
  invited_roles text[] DEFAULT '{}',
  status text DEFAULT 'scheduled',
  protocol text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Вопросы тестов
CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  options text[] NOT NULL,
  correct_answer_index integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Шаблоны тестов
CREATE TABLE IF NOT EXISTS tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  passing_score integer DEFAULT 70,
  time_limit_minutes integer DEFAULT 30,
  questions uuid[] DEFAULT '{}',
  created_by uuid REFERENCES users(id),
  created_by_name text,
  is_mandatory boolean DEFAULT false,
  for_roles text[] DEFAULT '{}',
  department text,
  created_at timestamptz DEFAULT now()
);

-- Попытки прохождения тестов
CREATE TABLE IF NOT EXISTS test_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  user_name text,
  test_id uuid REFERENCES tests(id),
  test_name text,
  answers jsonb DEFAULT '[]',
  score_percent integer,
  passed boolean,
  started_at timestamptz DEFAULT now(),
  submitted_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_attempts_user ON test_attempts(user_id);

-- Отчёты
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  category text DEFAULT 'daily',
  user_id uuid REFERENCES users(id),
  user_name text,
  role text,
  department text,
  files jsonb DEFAULT '[]',
  attachments jsonb DEFAULT '[]',
  status text DEFAULT 'pending',
  reviewed_by uuid REFERENCES users(id),
  reviewed_at timestamptz,
  review_comment text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reports_user ON reports(user_id);

-- Уведомления
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  title text NOT NULL,
  content text NOT NULL,
  link text DEFAULT '',
  icon text DEFAULT '🔔',
  read boolean DEFAULT false,
  priority text DEFAULT 'info',
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notif_user_read ON notifications(user_id, read);

-- ============================================================
-- Индексы для оптимизации запросов
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
