-- =====================================================
-- GLOSEPRØVE DATABASE SCHEMA
-- Spaced Repetition Language Learning App
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- PROFILES (extends Supabase auth.users)
-- =====================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE,
  native_language TEXT DEFAULT 'no', -- Morsmål
  learning_languages TEXT[] DEFAULT '{}', -- Språk de lærer
  daily_goal INTEGER DEFAULT 10, -- Ord per dag
  weekly_goal INTEGER DEFAULT 50,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  streak_current INTEGER DEFAULT 0,
  streak_longest INTEGER DEFAULT 0,
  streak_last_date DATE,
  streak_freeze_available INTEGER DEFAULT 1, -- Frikort per uke
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- WORD LISTS (collections/sets of words)
-- =====================================================
CREATE TABLE word_lists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  source_language TEXT NOT NULL, -- f.eks. 'en'
  target_language TEXT NOT NULL, -- f.eks. 'no'
  is_public BOOLEAN DEFAULT FALSE,
  word_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- WORDS (individual vocabulary items)
-- =====================================================
CREATE TYPE learning_status AS ENUM ('new', 'learning', 'almost_mastered', 'mastered');

CREATE TABLE words (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  list_id UUID REFERENCES word_lists(id) ON DELETE SET NULL,
  
  -- Word content
  word TEXT NOT NULL, -- Original word
  translation TEXT NOT NULL, -- Translation
  example_sentence TEXT,
  notes TEXT,
  
  -- Language info
  source_language TEXT NOT NULL,
  target_language TEXT NOT NULL,
  
  -- Learning status
  status learning_status DEFAULT 'new',
  
  -- Spaced repetition data (SM-2 algorithm based)
  ease_factor REAL DEFAULT 2.5, -- Difficulty multiplier
  interval_days INTEGER DEFAULT 0, -- Days until next review
  repetitions INTEGER DEFAULT 0, -- Successful reviews in a row
  
  -- Statistics
  times_correct INTEGER DEFAULT 0,
  times_incorrect INTEGER DEFAULT 0,
  times_almost INTEGER DEFAULT 0, -- Nesten riktig
  
  -- Timestamps
  last_reviewed_at TIMESTAMPTZ,
  next_review_at TIMESTAMPTZ DEFAULT NOW(), -- Due for review
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- TRAINING SESSIONS
-- =====================================================
CREATE TYPE session_type AS ENUM ('write', 'spaced', 'quiz', 'listen');

CREATE TABLE training_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  list_id UUID REFERENCES word_lists(id) ON DELETE SET NULL,
  
  session_type session_type NOT NULL,
  
  -- Session stats
  words_total INTEGER DEFAULT 0,
  words_correct INTEGER DEFAULT 0,
  words_almost INTEGER DEFAULT 0,
  words_incorrect INTEGER DEFAULT 0,
  
  -- Quiz specific
  grade REAL, -- Karakter 1-6
  time_limit_seconds INTEGER,
  
  -- XP earned
  xp_earned INTEGER DEFAULT 0,
  
  -- Timestamps
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_seconds INTEGER
);

-- =====================================================
-- SESSION ANSWERS (individual word attempts)
-- =====================================================
CREATE TYPE answer_result AS ENUM ('correct', 'almost', 'incorrect');

CREATE TABLE session_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
  word_id UUID NOT NULL REFERENCES words(id) ON DELETE CASCADE,
  
  user_answer TEXT,
  correct_answer TEXT NOT NULL,
  result answer_result NOT NULL,
  
  time_spent_ms INTEGER, -- Milliseconds to answer
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- DAILY PROGRESS (for streaks and goals)
-- =====================================================
CREATE TABLE daily_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  words_practiced INTEGER DEFAULT 0,
  words_learned INTEGER DEFAULT 0, -- New words mastered
  xp_earned INTEGER DEFAULT 0,
  sessions_completed INTEGER DEFAULT 0,
  goal_reached BOOLEAN DEFAULT FALSE,
  
  UNIQUE(user_id, date)
);

-- =====================================================
-- INDEXES for performance
-- =====================================================
CREATE INDEX idx_words_user_id ON words(user_id);
CREATE INDEX idx_words_next_review ON words(user_id, next_review_at);
CREATE INDEX idx_words_status ON words(user_id, status);
CREATE INDEX idx_words_list_id ON words(list_id);
CREATE INDEX idx_sessions_user_id ON training_sessions(user_id);
CREATE INDEX idx_daily_progress_user_date ON daily_progress(user_id, date);

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE word_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE words ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_progress ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can only access their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Word lists: Users can CRUD their own lists
CREATE POLICY "Users can view own lists" ON word_lists
  FOR SELECT USING (auth.uid() = user_id OR is_public = TRUE);
CREATE POLICY "Users can insert own lists" ON word_lists
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own lists" ON word_lists
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own lists" ON word_lists
  FOR DELETE USING (auth.uid() = user_id);

-- Words: Users can CRUD their own words
CREATE POLICY "Users can view own words" ON words
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own words" ON words
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own words" ON words
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own words" ON words
  FOR DELETE USING (auth.uid() = user_id);

-- Training sessions: Users can access their own sessions
CREATE POLICY "Users can view own sessions" ON training_sessions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions" ON training_sessions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sessions" ON training_sessions
  FOR UPDATE USING (auth.uid() = user_id);

-- Session answers: Access through session ownership
CREATE POLICY "Users can view own answers" ON session_answers
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM training_sessions WHERE id = session_id AND user_id = auth.uid())
  );
CREATE POLICY "Users can insert own answers" ON session_answers
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM training_sessions WHERE id = session_id AND user_id = auth.uid())
  );

-- Daily progress: Users can access their own progress
CREATE POLICY "Users can view own progress" ON daily_progress
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own progress" ON daily_progress
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own progress" ON daily_progress
  FOR UPDATE USING (auth.uid() = user_id);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, username)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Update word count on word list
CREATE OR REPLACE FUNCTION update_word_list_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE word_lists SET word_count = word_count + 1, updated_at = NOW()
    WHERE id = NEW.list_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE word_lists SET word_count = word_count - 1, updated_at = NOW()
    WHERE id = OLD.list_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_word_change
  AFTER INSERT OR DELETE ON words
  FOR EACH ROW EXECUTE FUNCTION update_word_list_count();

-- Update timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_words_updated_at
  BEFORE UPDATE ON words
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_word_lists_updated_at
  BEFORE UPDATE ON word_lists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
