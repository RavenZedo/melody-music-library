# Melody – Music Library & Playlist Manager

A full-stack MERN (MongoDB, Express.js, React, Node.js) music library, discovery, and playlist management application featuring internet-wide Creative Commons audio streaming via the **Jamendo API v3.0**, supplementary recording metadata via the **MusicBrainz API**, and a persistent HTML5 bottom music player.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Project Folder Structure](#6-project-folder-structure)
7. [Backend API Endpoints](#7-backend-api-endpoints)
8. [MongoDB Database Design](#8-mongodb-database-design)
9. [Authentication and Security](#9-authentication-and-security)
10. [Jamendo API Integration](#10-jamendo-api-integration)
11. [MusicBrainz Metadata Integration](#11-musicbrainz-metadata-integration)
12. [Music Playback Implementation](#12-music-playback-implementation)
13. [Installation Instructions](#13-installation-instructions)
14. [Environment Configuration](#14-environment-configuration)
15. [How to Run Locally](#15-how-to-run-locally)
16. [Testing Instructions](#16-testing-instructions)
17. [Screenshots](#17-screenshots)
18. [Known Limitations](#18-known-limitations)
19. [Future Improvements](#19-future-improvements)
20. [Credits and Third-Party API Attribution](#20-credits-and-third-party-api-attribution)
21. [Honest Development Process & Code0 Assessment Documentation](#21-honest-development-process--code0-assessment-documentation)

---

## 1. Project Overview

**Melody – Music Library & Playlist Manager** lets registered users browse trending tracks, search across internet-wide open catalogs and local demo tracks by song title, artist, album, or genre, stream playable audio across route changes, organize custom playlists, save liked songs, and monitor listening statistics from a personal dashboard.

Melody is designed as an independent, locally runnable, and production-deployable MERN application. **Runtime usage of Antigravity, Google Gemini/Cloud, OpenAI, or any AI API is zero** — all authentication, search, playlists, and HTML5 audio playback run purely on standard JavaScript, React, Express, MongoDB Atlas, Jamendo, and MusicBrainz.

---

## 2. Problem Statement

Developers and listeners building personal music library managers often face two opposite constraints:
- Small static demo apps limit discovery to a handful of hardcoded songs stored in a local database.
- Commercial streaming platforms lock playback behind DRM, subscriptions, and restricted scraping policies.

Melody resolves this cleanly by uniting:
- A structured Express + MongoDB Atlas backend with JWT authentication and strict ownership rules.
- **Jamendo API v3.0** for legally streamable, Creative Commons-licensed independent music across hundreds of thousands of tracks.
- **MusicBrainz Web Service v2** for encyclopedic metadata on commercial and archival recordings, clearly marked as **metadata-only / playback unavailable** so users are never misled by fake audio links.
- A self-hosted demo catalog (`12` locally synthesized WAV tracks and SVG covers) ensuring local playback works even offline or when external APIs are unconfigured.

---

## 3. Key Features

- **User Authentication & Protected Library**: Registration, login, `bcryptjs` password hashing, JWT tokens, protected routes, and automatic `401` session-expiry handling.
- **Internet-Wide Music Search**: Search by title, artist, album, keyword, genre, and provider source (`all`, `jamendo`, `local`, `musicbrainz`) with multi-page pagination.
- **Explore & Discovery**: Browse worldwide trending tracks from Jamendo, combined playable catalog, or local library in Grid or List view, with genre filter pills.
- **Clear Commercial Metadata Separation**: MusicBrainz results display verified artist, album, duration, and Cover Art Archive thumbnails in a separate *Metadata Encyclopedia Results (Playback Unavailable)* section without fabricating playable URLs.
- **Persistent HTML5 Audio Player**: Play, pause, previous, next, shuffle, repeat (`off`, `all`, `one`), seek bar, volume/mute persistence, queue drawer, and error fallback for failed/expired streams.
- **Custom Playlists (Full CRUD)**: Create, edit, and delete playlists; add and remove both local and Jamendo tracks; enforce owner-only authorization (`403` for non-owners).
- **Liked Songs & Listening History**: Optimistic like/unlike toggling synced with MongoDB, playback history tracking, and personal dashboard analytics.

---

## 4. Technology Stack

### Frontend (`client/`)
- **React 19** & **Vite 8**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM v7**
- **Axios** (request JWT injection + `401` expiry interceptor)
- **React Hot Toast**
- **Lucide React**
- **Vitest**, **React Testing Library**, **jsdom**, & **ESLint**

### Backend (`server/`)
- **Node.js** & **Express 5**
- **MongoDB Atlas** & **Mongoose 8**
- **JSON Web Tokens (`jsonwebtoken`)** & **`bcryptjs`**
- **Helmet**, **CORS**, & **`dotenv`**
- **Node.js Built-in Test Runner (`node:test`)**, **Supertest**, & **`mongodb-memory-server`**

---

## 5. System Architecture

```text
+-------------------------------------------------------------------------+
|                         Frontend (React + Vite)                         |
|  Pages: Login, Register, Home, Explore, Search, Liked, Playlists, 404   |
|  Context: AuthContext (JWT + Liked Keys) | PlayerContext (HTML5 Audio)  |
|  Services: Axios REST client (/api/*) + Media URL Resolver              |
+------------------------------------+------------------------------------+
                                     |
                        HTTP / JSON + Static Media
                  (Vite dev proxy in dev; CORS in prod)
                                     |
                                     v
+-------------------------------------------------------------------------+
|                       Backend (Node.js + Express 5)                     |
|  Middleware: Helmet, CORS, dbReadyMiddleware, protect (JWT), validators |
|  Music Provider Layer:                                                  |
|    - musicProvider.service.js (Aggregator & normalizer)                 |
|    - jamendo.service.js (Jamendo v3.0 + TTL cache)                      |
|    - musicbrainz.service.js (MusicBrainz ws/2 + 1 req/s throttle)       |
|  Static Assets: /audio/*.wav & /covers/*.svg                            |
+------------------+-----------------------------------+------------------+
                   |                                   |
             Mongoose ODM                        HTTPS / JSON
                   |                                   |
                   v                                   v
+----------------------------------+   +----------------------------------+
|          MongoDB Atlas           |   |      External Music APIs         |
|  users | songs | playlists |     |   |  - Jamendo API v3.0 (Playable)   |
|  listeninghistories              |   |  - MusicBrainz ws/2 (Metadata)   |
+----------------------------------+   +----------------------------------+
```

---

## 6. Project Folder Structure

```text
melody/
├── client/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── assets/
│   │   │   └── melody-logo.svg
│   │   ├── components/
│   │   │   ├── AddToPlaylistModal.jsx
│   │   │   ├── AppLayout.jsx
│   │   │   ├── ConfirmModal.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── ErrorState.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── LoadingState.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── MusicPlayer.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── PlaylistCard.jsx
│   │   │   ├── PlaylistFormModal.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── QueueDrawer.jsx
│   │   │   ├── SearchBar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── SongCard.jsx
│   │   │   └── SongDetailsModal.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   ├── PlayerContext.jsx
│   │   │   └── contexts.js
│   │   ├── hooks/
│   │   │   ├── useAuth.js
│   │   │   ├── useDebounce.js
│   │   │   └── usePlayer.js
│   │   ├── pages/
│   │   │   ├── ExplorePage.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── LikedSongsPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── PlaylistDetailsPage.jsx
│   │   │   ├── PlaylistsPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── SearchPage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── musicService.js
│   │   │   ├── playlistService.js
│   │   │   ├── songService.js
│   │   │   └── userService.js
│   │   ├── test/
│   │   │   ├── app.test.jsx
│   │   │   └── setup.js
│   │   ├── utilities/
│   │   │   ├── formatTime.js
│   │   │   ├── mediaUrl.js
│   │   │   ├── trackKey.js
│   │   │   └── validators.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   └── vitest.config.js
├── server/
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── healthController.js
│   │   ├── musicController.js
│   │   ├── playlistController.js
│   │   ├── songController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── AppError.js
│   │   ├── authMiddleware.js
│   │   ├── dbReadyMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── validateMiddleware.js
│   ├── models/
│   │   ├── ListeningHistory.js
│   │   ├── Playlist.js
│   │   ├── Song.js
│   │   └── User.js
│   ├── public/
│   │   ├── audio/              # 12 locally synthesized WAV demo tracks
│   │   ├── covers/             # 12 matching SVG album covers
│   │   └── uploads/
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── healthRoutes.js
│   │   ├── musicRoutes.js
│   │   ├── playlistRoutes.js
│   │   ├── songRoutes.js
│   │   └── userRoutes.js
│   ├── scripts/
│   │   ├── demoTracks.js
│   │   ├── generateDemoAssets.js
│   │   └── seed.js
│   ├── services/
│   │   ├── musicProviders/
│   │   │   ├── cache.js
│   │   │   ├── jamendo.service.js
│   │   │   ├── musicProvider.service.js
│   │   │   └── musicbrainz.service.js
│   │   ├── authService.js
│   │   ├── playlistService.js
│   │   ├── songService.js
│   │   └── userService.js
│   ├── tests/
│   │   ├── api.test.js
│   │   └── musicProviders.test.js
│   ├── validators/
│   │   ├── authValidator.js
│   │   ├── common.js
│   │   ├── musicValidator.js
│   │   ├── playlistValidator.js
│   │   ├── songValidator.js
│   │   └── userValidator.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── screenshots/
│   ├── 01-home-dashboard.png
│   ├── 02-explore-catalog.png
│   └── 03-explore-electronic.png
├── .gitignore
├── LICENSE
└── README.md
```

---

## 7. Backend API Endpoints

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns server status (`running`, uptime) and MongoDB status (`connected` / `disconnected`) separately (`200` or `503`). |

### Unified Music Discovery (`/api/music`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/music/search` | Public | Search Jamendo, Local DB, and MusicBrainz metadata (`q`, `title`, `artist`, `album`, `genre`, `source`, `page`, `limit`). |
| `GET` | `/api/music/trending` | Public | Trending tracks from Jamendo sorted by `popularity_total` (falls back to local catalog if unconfigured). |
| `GET` | `/api/music/recommendations` | Public | Weekly recommended Jamendo selections combined with local tracks. |
| `GET` | `/api/music/genres` | Public | Combined list of Jamendo and local genres. |
| `GET` | `/api/music/track/:id` | Public | Fetch track details by Mongo ObjectId, `local:<id>`, `jamendo:<id>`, or `musicbrainz:<mbid>`. |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register user (`name`, `email`, `password`). Returns `{ user, token }`. |
| `POST` | `/api/auth/login` | Public | Login user (`email`, `password`). Returns `{ user, token }`. |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user profile. |

### Local Catalog (`/api/songs`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/songs` | Public | Paginated local songs (`page`, `limit`, `genre`, `search`). |
| `GET` | `/api/songs/search` | Public | Search local songs by title, artist, album, or genre. |
| `GET` | `/api/songs/genres` | Public | Local genres with track counts. |
| `GET` | `/api/songs/:id` | Public | Local song details by ObjectId. |

### Playlists (`/api/playlists`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/playlists` | Bearer JWT | Get all playlists owned by the authenticated user. |
| `POST` | `/api/playlists` | Bearer JWT | Create playlist (`name`, `description`). |
| `GET` | `/api/playlists/:id` | Bearer JWT | Get playlist details (owner-only). |
| `PUT` | `/api/playlists/:id` | Bearer JWT | Update playlist name/description (owner-only). |
| `DELETE` | `/api/playlists/:id` | Bearer JWT | Delete playlist (owner-only). |
| `POST` | `/api/playlists/:id/songs` | Bearer JWT | Add `{ songId }` or playable external `{ track }` to playlist (owner-only). |
| `DELETE` | `/api/playlists/:id/songs/:songId` | Bearer JWT | Remove track from playlist (owner-only). |

### User Library & Stats (`/api/users`)
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/liked-songs` | Bearer JWT | Get populated liked songs (`likedSongs`, `likedSongIds`, `likedTrackKeys`). |
| `POST` | `/api/users/liked-songs` | Bearer JWT | Like an external playable `{ track }` (or `{ songId }`). |
| `POST` | `/api/users/liked-songs/:songId` | Bearer JWT | Like a saved song by ObjectId. |
| `DELETE` | `/api/users/liked-songs/:songId` | Bearer JWT | Unlike a song by ObjectId. |
| `DELETE` | `/api/users/liked-songs/external/:provider/:externalId` | Bearer JWT | Unlike an external track by provider and externalId. |
| `GET` | `/api/users/history` | Bearer JWT | Get recent listening history (`?limit=20`). |
| `POST` | `/api/users/history` | Bearer JWT | Record playback (`{ songId }` or `{ track }`). |
| `GET` | `/api/users/dashboard` | Bearer JWT | Get stats (`likedSongsCount`, `playlistsCount`, `totalPlays`, `topGenre`), recent history, and playlists. |

---

## 8. MongoDB Database Design

### `User`
- `name`: `String` (required, 2–60 chars)
- `email`: `String` (required, unique, lowercase, validated)
- `password`: `String` (required, min 6 chars, `select: false`, `bcryptjs`-hashed)
- `likedSongs`: `[ObjectId]` referencing `Song`
- `createdAt`, `updatedAt`: timestamps

### `Song`
- `provider`: `'local' | 'jamendo' | 'musicbrainz'` (indexed, default `'local'`)
- `externalId`: `String | null`
- `title`, `artist`, `album`, `genre`
- `coverImage`, `audioUrl` (nullable for metadata-only records)
- `duration`: `Number` (seconds, `>= 0`)
- `playable`: `Boolean`
- `licenseUrl`, `shareUrl`, `releaseDate`
- Indexes: text index on `{ title, artist, album, genre }`, `{ genre: 1, createdAt: -1 }`, partial unique index on `{ provider: 1, externalId: 1 }`, partial unique index on `{ title: 1, artist: 1, provider: 1 }` for local tracks.

### `Playlist`
- `name`, `description`
- `owner`: `ObjectId` referencing `User` (indexed)
- `songs`: `[ObjectId]` referencing `Song`
- Index: `{ owner: 1, updatedAt: -1 }`

### `ListeningHistory`
- `user`: `ObjectId` referencing `User`
- `song`: `ObjectId` referencing `Song`
- `playedAt`: `Date`
- Index: `{ user: 1, playedAt: -1 }`

When a user likes, plays, or adds a Jamendo track to a playlist, `resolveOrUpsertSong()` stores the provider identifier (`provider`, `externalId`) and metadata in `songs` without downloading or duplicating remote audio files.

---

## 9. Authentication and Security

- **Password Security**: `bcryptjs` salting and hashing in `User` pre-save hook; passwords are excluded from queries (`select: false`) and JSON serialization.
- **JWT Verification**: `protect` middleware verifies Bearer tokens (`401` on missing, invalid, or expired tokens); Axios automatically signs out and notifies the user if a session expires.
- **Ownership Enforcement**: `playlistService.js` verifies `playlist.owner` matches `req.user._id` on read, edit, delete, add-song, and remove-song requests (`403 Forbidden` otherwise).
- **HTTP & Database Hardening**: `helmet` security headers, origin-restricted `cors` (`CLIENT_URL`), strict input validation middleware, `dbReadyMiddleware` returning `503` if MongoDB disconnects, and production error sanitization hiding stack traces when `NODE_ENV=production`.
- **Secrets Isolation**: `MONGODB_URI`, `JWT_SECRET`, and `JAMENDO_CLIENT_ID` live strictly in `server/.env` (excluded via `.gitignore`) and are never exposed in `client/`.

---

## 10. Jamendo API Integration

Implemented in `server/services/musicProviders/jamendo.service.js`:
- Queries `https://api.jamendo.com/v3.0/tracks/` using server-side `JAMENDO_CLIENT_ID`.
- Supports `search` (broad keyword), `namesearch` (title), `artist_name`, `album_name`, `fuzzytags` (genre), `order=popularity_total` / `popularity_week`, `audioformat=mp32`, `imagesize=400`, `include=musicinfo+licenses`, and `fullcount=true` for pagination.
- Normalizes tracks into a uniform schema preserving `license_ccurl` and `shareurl` attribution links, handles missing artwork gracefully, caches responses for 2 minutes (`TtlCache`), and translates timeouts (`504`) and rate limits (`429`) cleanly.

---

## 11. MusicBrainz Metadata Integration

Implemented in `server/services/musicProviders/musicbrainz.service.js`:
- Queries `https://musicbrainz.org/ws/2/recording/` with a descriptive `User-Agent` header (`MUSICBRAINZ_USER_AGENT`) and `fmt=json`.
- Enforces MusicBrainz's 1-request/second rate limit via a serialized queue and retries transient `503`/`429` responses with backoff alongside a 5-minute TTL cache.
- Quotes multi-word Lucene queries and enriches results with release titles, durations, tags, and Cover Art Archive front cover URLs where `cover-art-archive.front === true`.
- **Strict Non-Playable Policy**: Every MusicBrainz item is marked `playable: false`, `playbackStatus: 'metadata_only'`, and `audioUrl: null`. Play, queue, like, and playlist-add actions are disabled for metadata-only results.

---

## 12. Music Playback Implementation

Implemented in `client/src/context/PlayerContext.jsx` and `client/src/components/MusicPlayer.jsx`:
- Maintains a single HTML5 `Audio` instance across all routes.
- Supports play, pause, next, previous, shuffle, repeat (`off`, `all`, `one`), seek slider, current time / total duration display, persisted volume/mute state (`localStorage`), and interactive queue drawer (`QueueDrawer.jsx`).
- Plays both locally hosted WAV demo tracks (`/audio/*.wav`) and Jamendo MP3 stream URLs.
- Validates `isTrackPlayable(track)` before playback and handles browser autoplay restrictions (`NotAllowedError`) and stream load failures (`error` event) with clear UI status instead of pretending a broken stream is playing.

---

## 13. Installation Instructions

Prerequisites: **Node.js v20+**, **npm**, **Git**, a **MongoDB Atlas** cluster (or local MongoDB), and a free **Jamendo Client ID** from [Jamendo Developer Portal](https://developer.jamendo.com/v3.0).

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd melody-music-library

# 2. Install backend dependencies
cd server
npm install

# 3. Install frontend dependencies
cd ../client
npm install
```

---

## 14. Environment Configuration

Create `server/.env` from `server/.env.example` and `client/.env` (optional in dev) from `client/.env.example`. **Never commit `.env` files to Git.**

### `server/.env`
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/melody?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
JAMENDO_CLIENT_ID=your_jamendo_client_id
JAMENDO_API_BASE_URL=https://api.jamendo.com/v3.0
MUSICBRAINZ_API_BASE_URL=https://musicbrainz.org/ws/2
MUSICBRAINZ_USER_AGENT=MelodyMusicLibrary/1.0 (your-email@example.com)
```

> **MongoDB Atlas Note**: Ensure your Atlas database user has `readWrite` permissions on the `melody` database with the Collection field left **blank** (not `*`), so Mongoose can access `users`, `songs`, `playlists`, and `listeninghistories`.

### `client/.env`
```env
VITE_API_URL=/api
```
*(In development, Vite proxies `/api`, `/audio`, and `/covers` to `http://localhost:5000`. In production, set `VITE_API_URL` to your deployed backend `/api` URL.)*

---

## 15. How to Run Locally

1. **Seed local demo audio & database records** (from `server/`):
   ```bash
   cd server
   npm run seed
   ```
2. **Start the backend server** (from `server/`):
   ```bash
   cd server
   npm run dev
   ```
3. **Start the frontend dev server** (in a second terminal, from `client/`):
   ```bash
   cd client
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.

---

## 16. Testing Instructions

### Backend Tests (`node --test` + Supertest + `mongodb-memory-server`)
```bash
cd server
npm test
```
Runs `tests/api.test.js` and `tests/musicProviders.test.js` (`18` tests across `11` suites).

### Frontend Tests, Linting & Production Build
```bash
cd client
npm test
npm run lint
npm run build
```

---

## 17. Screenshots

Verified screenshots captured from the live running Melody application (`http://localhost:5173`) connected to MongoDB Atlas and Jamendo:

| Screen | Screenshot |
| --- | --- |
| **Home Dashboard (Authenticated)** | ![Home Dashboard](screenshots/01-home-dashboard.png) |
| **Explore Catalog (Trending Jamendo)** | ![Explore Catalog](screenshots/02-explore-catalog.png) |
| **Explore Genre Filtering (Electronic)** | ![Explore Electronic Genre](screenshots/03-explore-electronic.png) |

*Note: During automated browser verification, the `/login` screenshot was withheld by the browser host privacy rule (password input protection), and further automated capture of `/search`, active playback bar, `/playlists`, and `/liked` stopped when browser control returned to the user. Additional screenshots can be saved into `screenshots/` directly from the running app.*

---

## 18. Known Limitations

- **Commercial Catalog Playback**: Mainstream commercial tracks returned via MusicBrainz do not include legal streaming audio URLs and are displayed strictly as metadata-only records.
- **MusicBrainz Rate Limit**: MusicBrainz limits unauthenticated IPs to 1 request/second and may return transient HTTP `503` under heavy public load.
- **In-Memory Provider Cache**: `TtlCache` runs in Node.js memory and clears on server restart.
- **Private Playlists**: Playlists are scoped to their authenticated creator (`owner`) with no multi-user collaborative editing yet.

---

## 19. Future Improvements

- Infinite scrolling option alongside page-based pagination on Explore and Search.
- Shared/public playlist links with read-only playback views.
- Drag-and-drop track reordering inside `PlaylistDetailsPage` and `QueueDrawer`.
- Redis-backed API caching for horizontal backend scaling.
- Automated Playwright end-to-end browser test suite in CI.

---

## 20. Credits and Third-Party API Attribution

- **[Jamendo API v3.0](https://developer.jamendo.com/v3.0)**: Creative Commons-licensed independent music catalog, artwork, and streaming URLs. Track license terms and share links are surfaced in `SongDetailsModal`.
- **[MusicBrainz API](https://musicbrainz.org/doc/MusicBrainz_API)** & **[Cover Art Archive](https://coverartarchive.org/)**: Open music encyclopedia metadata and release cover thumbnails.
- Local demo audio tracks (`server/public/audio/*.wav`) and geometric covers (`server/public/covers/*.svg`) were procedurally generated within the project repository for offline demo playback.

---

## 21. Honest Development Process & Code0 Assessment Documentation

The Frigga Cloud assessment required documenting usage of the **Code0 VS Code extension**. Code0 was used during initial project planning and workspace setup before reaching its usage limit; remaining implementation, integration, testing, and cleanup were completed using **Antigravity**, alongside manual credential configuration and live testing by the developer.

> **Runtime Independence Note**: Both tools were used strictly during development. The running Melody application has **zero runtime usage or dependencies** on Antigravity or any AI service and continues operating independently offline or on any Node.js/static hosting platform.

### Verifiable Development Activities

| # | Task | Tool Used | What Was Implemented | Verification Performed | Outcome |
| --- | --- | --- | --- | --- | --- |
| 1 | Initial project scaffolding & client template setup | **Code0 VS Code Extension** | Bootstrapped `client/` React + Vite + ESLint template (`package.json`, `vite.config.js`, `eslint.config.js`, `index.html`), installed initial React/Vite dependencies, and created initial `client/src/*` and `server/*` directory skeletons (plus a temporary `_writetest.txt` check file later removed). | Verified by initial repository directory audit (`client/` starter files, `package-lock.json`, and empty directory timestamps predating Antigravity edits). | Provided the initial MERN folder skeleton before Code0's usage limit was reached. |
| 2 | Core MERN backend, local demo catalog & frontend UI | **Antigravity** | Implemented Express 5 API, Mongoose models (`User`, `Song`, `Playlist`, `ListeningHistory`), JWT/`bcryptjs` auth, validators, error/DB-disconnection middleware, local WAV/SVG asset generator + seed script, and the 9-page React + Tailwind v4 frontend with HTML5 `PlayerContext`. | Ran `node --test` (`11/11` initially), `vitest` (`6/6`), `eslint`, and `vite build`. | Delivered a complete locally runnable MERN music library application. |
| 3 | Environment provisioning, Atlas permissions & live testing | **Developer (Manual)** | Created `server/.env` with MongoDB Atlas URI, JWT secret, Jamendo Client ID, and MusicBrainz User-Agent; corrected Atlas `readWrite` collection scope (`*` -> blank) and seeded/saved initial tracks (`12` local + `4` Jamendo) while verifying the running UI in the browser. | Verified via `Song.countDocuments()` (`16` tracks in Atlas) and `GET /api/health` (`200 connected`). | Enabled live MongoDB Atlas persistence and real Jamendo API access. |
| 4 | Internet-wide Jamendo + MusicBrainz search & playback upgrade | **Antigravity** | Built `server/services/musicProviders/*`, `/api/music/*` routes, external-track upsert/like/playlist/history support, non-playable MusicBrainz distinction, shuffle/repeat player controls, multi-page pagination, and expanded tests. | Ran `server` `npm test` (`18/18`), `client` `npm test` (`6/6`), `npm run lint`, `npm run build`, and live Jamendo/MusicBrainz API checks (`76,984` piano results, HTTP `206` MP3 stream). | Removed the 4-song limitation and integrated legal internet-wide search and playback. |
| 5 | Submission audit, security check, screenshots & Git prep | **Antigravity** | Audited files for secrets, added `LICENSE`, refined `.gitignore` rules, captured verified live screenshots into `screenshots/`, cleaned `client/README.md`, updated `README.md`, and prepared `main` branch staging. | Checked `git check-ignore`, scanned source for secrets/AI keys, and re-ran all test/lint/build checks. | Clean, secure, assessment-ready public repository staging. |
