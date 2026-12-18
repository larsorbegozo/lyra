// Schema migrations, applied in order. Never edit a migration that has shipped: add a new one (additive first,
// removals in a later release). The database version is the number of the last applied migration.
//
// Conventions (CLAUDE.md):
//  - timestamps are `*_at` columns holding UTC ISO 8601; calendar dates are `local_date` as YYYY-MM-DD
//  - rows that can sync have a UUIDv7 `id` made on the device; content rows keep the stable id from the word pack
//  - no hard deletes from the app: mutable rows carry `deleted_at`; review events are append-only
//  - languages are BCP 47 codes stored as data

export interface Migration {
  version: number;
  sql: string;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    sql: `
      -- One row per (target language, learner's language) pair. A new pack version updates the row in place;
      -- word ids stay stable, so events recorded against an older version remain valid.
      CREATE TABLE word_packs (
        id TEXT PRIMARY KEY NOT NULL,
        target_language TEXT NOT NULL,
        learner_language TEXT NOT NULL,
        version INTEGER NOT NULL CHECK (version >= 1),
        title TEXT NOT NULL,
        -- JSON: source and license of every word list, recording, image and translation (CLAUDE.md, Content).
        sources TEXT NOT NULL,
        imported_at TEXT NOT NULL,
        deleted_at TEXT,
        UNIQUE (target_language, learner_language)
      );

      CREATE TABLE words (
        id TEXT PRIMARY KEY NOT NULL,
        pack_id TEXT NOT NULL REFERENCES word_packs (id),
        term TEXT NOT NULL,
        -- JSON array of strings, in the learner's language.
        translations TEXT NOT NULL,
        example TEXT,
        example_translation TEXT,
        audio_uri TEXT,
        image_uri TEXT,
        deleted_at TEXT
      );
      CREATE INDEX words_pack_id ON words (pack_id);

      -- Derived scheduling state, one row per word. Rebuildable from review_events at any time; never the source
      -- of truth, and not synced (a new device replays events).
      CREATE TABLE cards (
        word_id TEXT PRIMARY KEY NOT NULL REFERENCES words (id),
        phase TEXT NOT NULL CHECK (phase IN ('new', 'learning', 'review', 'relearning')),
        due_at TEXT NOT NULL,
        last_review_at TEXT,
        reps INTEGER NOT NULL,
        lapses INTEGER NOT NULL,
        -- JSON: the scheduler's memory numbers (SchedulerMemory).
        memory TEXT NOT NULL
      );
      CREATE INDEX cards_due_at ON cards (due_at);

      CREATE TABLE review_events (
        id TEXT PRIMARY KEY NOT NULL,
        word_id TEXT NOT NULL REFERENCES words (id),
        exercise_type TEXT NOT NULL,
        rating TEXT NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
        correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
        hints_used INTEGER NOT NULL CHECK (hints_used >= 0),
        response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
        answered_at TEXT NOT NULL,
        local_date TEXT NOT NULL CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        device_id TEXT NOT NULL,
        target_language TEXT NOT NULL,
        learner_language TEXT NOT NULL,
        pack_version INTEGER NOT NULL
      );
      CREATE INDEX review_events_word_answered ON review_events (word_id, answered_at);
      CREATE INDEX review_events_local_date ON review_events (local_date);

      -- Append-only is enforced by the database, not only by convention.
      CREATE TRIGGER review_events_no_update BEFORE UPDATE ON review_events
      BEGIN SELECT RAISE(ABORT, 'review_events is append-only'); END;
      CREATE TRIGGER review_events_no_delete BEFORE DELETE ON review_events
      BEGIN SELECT RAISE(ABORT, 'review_events is append-only'); END;
    `,
  },
  {
    version: 2,
    sql: `
      -- Tells the learner which sense of a word a card means (pack words that share a term or a translation).
      ALTER TABLE words ADD COLUMN hint TEXT;
    `,
  },
  {
    version: 3,
    sql: `
      -- Path of the recording of the example sentence, relative to the pack (audio_uri is the term's recording).
      ALTER TABLE words ADD COLUMN example_audio_uri TEXT;
    `,
  },
  {
    version: 4,
    sql: `
      -- Facts about this install that never sync, such as the device id stamped on every review event.
      -- Rows are written once and never changed or removed.
      CREATE TABLE device_meta (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `,
  },
  {
    version: 5,
    sql: `
      -- Chapters: the groups of words a pack teaches together, in the order the pack lists them. A chapter's id is
      -- '<pack id>/<the pack's own chapter id>', so it is unique across packs like a word id. A chapter dropped from a
      -- newer pack version is soft-deleted.
      CREATE TABLE chapters (
        id TEXT PRIMARY KEY NOT NULL,
        pack_id TEXT NOT NULL REFERENCES word_packs (id),
        title TEXT NOT NULL,
        position INTEGER NOT NULL CHECK (position >= 0),
        deleted_at TEXT
      );
      CREATE INDEX chapters_pack_position ON chapters (pack_id, position);

      -- Where a word is taught: its chapter, and its place in the pack's whole teaching order (0 is first). Both are
      -- set by every pack import; before a pack with chapters is imported a word has no chapter, and keeps the place
      -- it was installed in.
      ALTER TABLE words ADD COLUMN chapter_id TEXT REFERENCES chapters (id);
      ALTER TABLE words ADD COLUMN position INTEGER;
      UPDATE words SET position = rowid;
      CREATE INDEX words_pack_position ON words (pack_id, position);
    `,
  },
  {
    version: 6,
    sql: `
      -- Which review events the server has received. review_events can never be updated, so "uploaded" lives here, not
      -- on the event: a row means the server has that event, and uploading again is harmless because the server
      -- ignores an id it already has. Events written before anyone signed in have no row until the first upload.
      CREATE TABLE event_uploads (
        event_id TEXT PRIMARY KEY NOT NULL REFERENCES review_events (id),
        uploaded_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 7,
    sql: `
      -- How far this phone has read an account's events from the server, so a restore only asks for what is new.
      -- 'received_at' is the server's own timestamp, kept exactly as sent, and with the event id it marks the last event
      -- read. Local only; unlike the events it is updated as the restore goes on.
      CREATE TABLE download_cursors (
        user_id TEXT PRIMARY KEY NOT NULL,
        received_at TEXT NOT NULL,
        event_id TEXT NOT NULL
      );
    `,
  },
  {
    version: 8,
    sql: `
      -- The terms and privacy notice an account accepted on this phone: which version and when. A row waits here until
      -- the server has it ('uploaded_at' is then set). It belongs to one account and is only ever sent as that account.
      CREATE TABLE terms_acceptances (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        terms_version TEXT NOT NULL,
        accepted_at TEXT NOT NULL,
        uploaded_at TEXT
      );
    `,
  },
  {
    version: 9,
    sql: `
      -- The learner's choices for this phone, such as the session size. Local only and never synced; unlike
      -- device_meta, a row is overwritten when the choice changes. A key with no row means the app's default.
      CREATE TABLE local_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `,
  },
  {
    version: 10,
    sql: `
      -- Onboarding is for people who have not started: a phone that already holds answers counts as done.
      INSERT OR IGNORE INTO local_settings (key, value, updated_at)
      SELECT 'onboarding_completed_at', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE EXISTS (SELECT 1 FROM review_events);
    `,
  },
  {
    version: 11,
    sql: `
      -- The terms that sound like a word, as a JSON list, or NULL. Filled when a newer pack version is installed.
      ALTER TABLE words ADD COLUMN sounds_like TEXT;
    `,
  },
  {
    version: 12,
    sql: `
      -- A review event's rating may be NULL: a placement test answer is stored like any answer but schedules nothing
      -- (docs/ARCHITECTURE.md, Placement test). SQLite cannot drop NOT NULL, so the table is rebuilt with every row
      -- copied unchanged. event_uploads points at review_events and foreign keys cannot be switched off inside a
      -- transaction, so its rows are set aside while the old table is dropped and put back once the new one has its
      -- name. The append-only triggers are the same as in migration 1.
      CREATE TEMP TABLE event_uploads_v12 AS SELECT event_id, uploaded_at FROM event_uploads;
      DELETE FROM event_uploads;
      CREATE TABLE review_events_v12 (
        id TEXT PRIMARY KEY NOT NULL,
        word_id TEXT NOT NULL REFERENCES words (id),
        exercise_type TEXT NOT NULL,
        rating TEXT CHECK (rating IS NULL OR rating IN ('again', 'hard', 'good', 'easy')),
        correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
        hints_used INTEGER NOT NULL CHECK (hints_used >= 0),
        response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
        answered_at TEXT NOT NULL,
        local_date TEXT NOT NULL CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        device_id TEXT NOT NULL,
        target_language TEXT NOT NULL,
        learner_language TEXT NOT NULL,
        pack_version INTEGER NOT NULL
      );
      INSERT INTO review_events_v12 SELECT id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
        answered_at, local_date, device_id, target_language, learner_language, pack_version FROM review_events;
      DROP TABLE review_events;
      ALTER TABLE review_events_v12 RENAME TO review_events;
      INSERT INTO event_uploads (event_id, uploaded_at) SELECT event_id, uploaded_at FROM event_uploads_v12;
      DROP TABLE event_uploads_v12;
      CREATE INDEX review_events_word_answered ON review_events (word_id, answered_at);
      CREATE INDEX review_events_local_date ON review_events (local_date);
      CREATE TRIGGER review_events_no_update BEFORE UPDATE ON review_events
      BEGIN SELECT RAISE(ABORT, 'review_events is append-only'); END;
      CREATE TRIGGER review_events_no_delete BEFORE DELETE ON review_events
      BEGIN SELECT RAISE(ABORT, 'review_events is append-only'); END;
    `,
  },
  {
    version: 13,
    sql: `
      -- Where teaching starts in a pack, each time it was decided: by the placement test, by choosing a chapter or by
      -- starting from zero (docs/ARCHITECTURE.md, Placement test). A decision, not a statistic, so it cannot be derived
      -- from events. A row is added and never changed except 'uploaded_at' (set once the server has it); the latest row
      -- of a pack wins. No foreign keys: a restored row may be about a pack this phone does not have installed.
      CREATE TABLE placements (
        id TEXT PRIMARY KEY NOT NULL,
        pack_id TEXT NOT NULL,
        pack_version INTEGER NOT NULL,
        start_chapter_id TEXT NOT NULL,
        source TEXT NOT NULL CHECK (source IN ('test', 'manual', 'from-zero')),
        decided_at TEXT NOT NULL,
        local_date TEXT NOT NULL CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        device_id TEXT NOT NULL,
        uploaded_at TEXT
      );
      CREATE INDEX placements_pack_decided ON placements (pack_id, decided_at);
    `,
  },
  {
    version: 14,
    sql: `
      -- Each study session the learner finished: what the streak counts (docs/ARCHITECTURE.md, Streak and daily goal).
      -- A row is added and never changed except 'uploaded_at' (set once the server has it), and never deleted.
      CREATE TABLE study_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        started_at TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        local_date TEXT NOT NULL CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        answers INTEGER NOT NULL CHECK (answers >= 1),
        device_id TEXT NOT NULL,
        target_language TEXT NOT NULL,
        learner_language TEXT NOT NULL,
        uploaded_at TEXT
      );
      CREATE INDEX study_sessions_local_date ON study_sessions (local_date);
      CREATE TRIGGER study_sessions_no_update BEFORE UPDATE OF id, started_at, completed_at, local_date, answers,
        device_id, target_language, learner_language ON study_sessions
      BEGIN SELECT RAISE(ABORT, 'study_sessions is append-only'); END;
      CREATE TRIGGER study_sessions_no_delete BEFORE DELETE ON study_sessions
      BEGIN SELECT RAISE(ABORT, 'study_sessions is append-only'); END;

      -- A restore now reads more than one server table, so each keeps its own cursor ('stream' is the table's name).
      CREATE TABLE download_cursors_v14 (
        user_id TEXT NOT NULL,
        stream TEXT NOT NULL,
        received_at TEXT NOT NULL,
        row_id TEXT NOT NULL,
        PRIMARY KEY (user_id, stream)
      );
      INSERT INTO download_cursors_v14 (user_id, stream, received_at, row_id)
        SELECT user_id, 'review_events', received_at, event_id FROM download_cursors;
      DROP TABLE download_cursors;
      ALTER TABLE download_cursors_v14 RENAME TO download_cursors;
    `,
  },
  {
    version: 15,
    sql: `
      -- Word groups and the parts they open in (docs/ARCHITECTURE.md, Word groups and keys). Content, filled when a pack
      -- with groups is installed.
      CREATE TABLE word_groups (
        id TEXT PRIMARY KEY NOT NULL,
        pack_id TEXT NOT NULL REFERENCES word_packs (id),
        title TEXT NOT NULL,
        position INTEGER NOT NULL,
        -- 1 for the groups the pack suggests to a new learner.
        suggested INTEGER NOT NULL CHECK (suggested IN (0, 1)),
        deleted_at TEXT
      );
      CREATE TABLE word_parts (
        id TEXT PRIMARY KEY NOT NULL,
        group_id TEXT NOT NULL REFERENCES word_groups (id),
        pack_id TEXT NOT NULL REFERENCES word_packs (id),
        position INTEGER NOT NULL,
        deleted_at TEXT
      );
      ALTER TABLE words ADD COLUMN part_id TEXT REFERENCES word_parts (id);
      CREATE INDEX words_part_id ON words (part_id);

      -- Each part the learner opened. A decision, so it cannot be derived from events. A row is added and never changed
      -- except 'uploaded_at', and never deleted. No foreign keys: a restored row may be about a pack not installed here.
      CREATE TABLE part_unlocks (
        id TEXT PRIMARY KEY NOT NULL,
        pack_id TEXT NOT NULL,
        pack_version INTEGER NOT NULL,
        part_id TEXT NOT NULL,
        source TEXT NOT NULL CHECK (source IN ('starter', 'key', 'placement')),
        unlocked_at TEXT NOT NULL,
        local_date TEXT NOT NULL CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
        device_id TEXT NOT NULL,
        uploaded_at TEXT
      );
      CREATE INDEX part_unlocks_pack ON part_unlocks (pack_id);
      CREATE TRIGGER part_unlocks_no_update BEFORE UPDATE OF id, pack_id, pack_version, part_id, source, unlocked_at,
        local_date, device_id ON part_unlocks
      BEGIN SELECT RAISE(ABORT, 'part_unlocks is append-only'); END;
      CREATE TRIGGER part_unlocks_no_delete BEFORE DELETE ON part_unlocks
      BEGIN SELECT RAISE(ABORT, 'part_unlocks is append-only'); END;
    `,
  },
  {
    version: 16,
    sql: `
      -- A line that describes a group when the learner chooses where to start (in the learner's language, like its
      -- title). Content: filled when a pack is installed; a pack installed before this version has none until its next
      -- version, and the chooser then shows the title alone.
      ALTER TABLE word_groups ADD COLUMN subtitle TEXT;
    `,
  },
  {
    version: 17,
    sql: `
      -- What kind of word it is ('noun', 'verb' ...), so games offer wrong answers of the same kind. Content: filled when
      -- a pack is installed; a pack installed before this version has none until its next version.
      ALTER TABLE words ADD COLUMN part_of_speech TEXT;
    `,
  },
  {
    version: 18,
    sql: `
      -- How a word is named on its own when that differs from its term ('to eat'). Content: filled when a pack is
      -- installed.
      ALTER TABLE words ADD COLUMN citation_form TEXT;
    `,
  },
  {
    version: 19,
    sql: `
      -- The recording of a word's example said slowly. Content: filled when a pack is installed.
      ALTER TABLE words ADD COLUMN example_slow_audio_uri TEXT;
    `,
  },
  {
    version: 20,
    sql: `
      -- Contrarreloj (docs/ARCHITECTURE.md): the timed run an answer belongs to, null for every other answer. There is no
      -- foreign key: a run left early has answers and no row.
      ALTER TABLE review_events ADD COLUMN run_id TEXT;

      -- A finished run is a study session with these set, all three or none. They are as unchangeable as the rest.
      ALTER TABLE study_sessions ADD COLUMN timed_clock TEXT CHECK (timed_clock IN ('fixed-60', 'refill'));
      ALTER TABLE study_sessions ADD COLUMN timed_format TEXT;
      ALTER TABLE study_sessions ADD COLUMN timed_seed TEXT;
      DROP TRIGGER study_sessions_no_update;
      CREATE TRIGGER study_sessions_no_update BEFORE UPDATE OF id, started_at, completed_at, local_date, answers,
        device_id, target_language, learner_language, timed_clock, timed_format, timed_seed ON study_sessions
      BEGIN SELECT RAISE(ABORT, 'study_sessions is append-only'); END;
    `,
  },
  {
    version: 21,
    sql: `
      -- How a group looks in Palabras: a category color key and a group icon key. Content: filled when a pack is installed.
      ALTER TABLE word_groups ADD COLUMN color TEXT;
      ALTER TABLE word_groups ADD COLUMN icon TEXT;
    `,
  },
  {
    version: 22,
    sql: `
      -- The key of the flag the language menu shows for a pack's language. Content: filled when a pack is installed;
      -- null for a pack that names none, which then shows a plain mark.
      ALTER TABLE word_packs ADD COLUMN flag TEXT;
    `,
  },
  {
    version: 23,
    sql: `
      -- What a word means, in the learner's language, for the definition games. Content: filled when a pack is installed;
      -- null for a word that has none.
      ALTER TABLE words ADD COLUMN definition TEXT;
    `,
  },
  {
    version: 24,
    sql: `
      -- Whether a person checked that the words of the example go in one right order ('one') or also in another
      -- ('free'), for Ordena la frase. Content: filled when a pack is installed; null for an example nobody has checked.
      ALTER TABLE words ADD COLUMN example_order TEXT CHECK (example_order IN ('one', 'free'));
    `,
  },
  {
    version: 25,
    sql: `
      -- Mis mazos (docs/ARCHITECTURE.md): the learner's own decks and their cards. They are content the learner edits, so
      -- unlike events a row changes; 'dirty' is 1 while the server does not have this version of it.
      CREATE TABLE decks (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        target_language TEXT NOT NULL,
        learner_language TEXT NOT NULL,
        new_per_day INTEGER NOT NULL CHECK (new_per_day >= 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        dirty INTEGER NOT NULL CHECK (dirty IN (0, 1))
      );
      CREATE TABLE deck_cards (
        id TEXT PRIMARY KEY NOT NULL,
        deck_id TEXT NOT NULL REFERENCES decks (id),
        term TEXT NOT NULL,
        translations TEXT NOT NULL,
        hint TEXT,
        example TEXT,
        example_translation TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        dirty INTEGER NOT NULL CHECK (dirty IN (0, 1))
      );
      CREATE INDEX deck_cards_deck ON deck_cards (deck_id, id);
    `,
  },
  {
    version: 26,
    sql: `
      -- The answers to the cards of the learner's own decks: append-only, like review_events. No foreign key to
      -- deck_cards: the server removes a trashed card for good, and its answers still arrive on a new phone.
      CREATE TABLE deck_review_events (
        id TEXT PRIMARY KEY NOT NULL,
        card_id TEXT NOT NULL,
        exercise_type TEXT NOT NULL,
        rating TEXT CHECK (rating IN ('again', 'hard', 'good', 'easy')),
        correct INTEGER NOT NULL CHECK (correct IN (0, 1)),
        hints_used INTEGER NOT NULL CHECK (hints_used >= 0),
        response_time_ms INTEGER NOT NULL CHECK (response_time_ms >= 0),
        answered_at TEXT NOT NULL,
        local_date TEXT NOT NULL,
        device_id TEXT NOT NULL,
        target_language TEXT NOT NULL,
        learner_language TEXT NOT NULL,
        uploaded_at TEXT
      );
      CREATE INDEX deck_review_events_card ON deck_review_events (card_id, answered_at);
      CREATE INDEX deck_review_events_local_date ON deck_review_events (local_date);
      CREATE TRIGGER deck_review_events_no_update BEFORE UPDATE OF id, card_id, exercise_type, rating, correct,
        hints_used, response_time_ms, answered_at, local_date, device_id, target_language, learner_language
        ON deck_review_events
      BEGIN SELECT RAISE(ABORT, 'deck_review_events is append-only'); END;
      CREATE TRIGGER deck_review_events_no_delete BEFORE DELETE ON deck_review_events
      BEGIN SELECT RAISE(ABORT, 'deck_review_events is append-only'); END;

      -- The deck a finished session studied, null for the path's own sessions.
      ALTER TABLE study_sessions ADD COLUMN deck_id TEXT;
      DROP TRIGGER study_sessions_no_update;
      CREATE TRIGGER study_sessions_no_update BEFORE UPDATE OF id, started_at, completed_at, local_date, answers,
        device_id, target_language, learner_language, timed_clock, timed_format, timed_seed, deck_id ON study_sessions
      BEGIN SELECT RAISE(ABORT, 'study_sessions is append-only'); END;
    `,
  },
  {
    version: 27,
    sql: `
      -- The pictures on the learner's cards, as base64 JPEG. A picture never changes; a card points at the one it shows.
      CREATE TABLE deck_images (
        id TEXT PRIMARY KEY NOT NULL,
        data TEXT NOT NULL,
        uploaded_at TEXT
      );
      ALTER TABLE deck_cards ADD COLUMN image_id TEXT;
    `,
  },
];
