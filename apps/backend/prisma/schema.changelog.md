# Schema Changelog

## 0001_initial — Initial schema
- Created all core tables: users, artists, albums, genres, themes, songs, song_themes
- Created lyrics and lyrics_translations with async translation status
- Created playlists, playlist_songs, events, event_songs
- Created donations, likes, shares, sessions, announcements, audit_logs
- UUIDs via gen_random_uuid() (pgcrypto), all DateTime fields UTC
- tsvector column on songs for PostgreSQL FTS (populated by DB trigger)
- Added all required indexes per architecture document
