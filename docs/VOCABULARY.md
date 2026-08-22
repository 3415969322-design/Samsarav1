# Smart Vocabulary

Samsara Smart Vocabulary turns user-owned English TXT material into a personal, context-aware word library. It reuses the existing account, AppShell, PostgreSQL database, Prisma client, and responsive design system.

## Routes

- `/vocabulary`: daily plan and learning overview
- `/vocabulary/import`: TXT upload, extraction preview, and import confirmation
- `/vocabulary/library`: search, filtering, notes, favorites, difficulty, mastery, and source context
- `/vocabulary/review`: spaced-repetition flashcards with keyboard and touch controls
- `/vocabulary/test`: English-to-definition, definition-to-English, and spelling tests
- `/vocabulary/reading`: original-text reading with vocabulary highlighting
- `/vocabulary/stats`: review, accuracy, mastery, difficulty, and source statistics
- `/vocabulary/settings`: daily goals, review priority, pronunciation, and test preferences

## Data Model

- `VocabularySource`: private uploaded text and extraction metadata
- `VocabularyCandidate`: user-specific extraction preview rows
- `VocabularyLexeme`: shared normalized dictionary facts cached once per term
- `UserVocabulary`: per-user learning state and spaced-repetition schedule
- `VocabularyOccurrence`: source context and original inflected form
- `VocabularyReview`: immutable answer and scheduling history
- `VocabularySetting`: per-user learning preferences

Every private query and mutation is filtered through the authenticated `userId`. Source text is never sent to the dictionary service; enrichment requests contain only one normalized term at a time.

## Text Processing

The server accepts `.txt` files up to 2 MB. It decodes UTF-8, UTF-16LE, and GB18030-compatible text, removes control characters, URLs, email addresses, code-like fragments, and null bytes, then extracts words and common two-part phrases. Candidates preserve frequency, original form, first context, difficulty estimate, CEFR estimate, and common/proper-name flags.

Extraction is deterministic and does not require an AI key. Users review candidates before importing them.

## Dictionary Enrichment

The optional dictionary provider is server-only and configured with:

```env
VOCABULARY_DICTIONARY_BASE_URL="https://api.dictionaryapi.dev/api/v2/entries/en"
VOCABULARY_DICTIONARY_TIMEOUT_MS="5000"
```

The provider supplies reliable English definitions, phonetics, audio, parts of speech, examples, synonyms, and antonyms. Requests run in small batches and failures do not block import. Browser speech synthesis is the pronunciation fallback.

## Review Scheduling

The scheduler uses four ratings: Again, Hard, Good, and Easy. Each result updates mastery, repetitions, ease factor, interval, next review time, difficulty status, and immutable review history. All progress is stored in PostgreSQL, so learning resumes after refresh and across Mac and iPhone sessions.

## Current Limits

- A source preview shows and imports up to 500 candidates at once; extraction itself is capped at 1,500 candidates.
- Chinese definitions and AI-generated comparisons require a future configured language or AI provider. English dictionary facts and deterministic memory hints remain available without one.
- Reminder preference is persisted, but push/email vocabulary reminders are not sent in this release.
