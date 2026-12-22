# Forge CMS

A local headless content management prototype with an editorial interface and real JSON API backed by SQLite. Create and edit drafts, publish entries, inspect revision history and query published content.

## Run

Requires Node.js 24 (built-in SQLite), no package installation.

```sh
npm test
npm start
# http://127.0.0.1:4311
```

## Architecture

- Native browser UI; HTTP JSON interface; transactional SQLite repository.
- Content validation, unique generated slugs and append-only revision records.
- Optimistic concurrency: stale revisions return HTTP 409; failed changes leave state unchanged.
- Draft and published states. Editing a published entry returns it to draft and removes it from the published endpoint until republished.
- Automated tests exercise persistence, state transitions, stale writes, routing and public content boundaries.

## Scope

Loopback-only prototype with fictional content. No authentication, authorization, multi-tenant support, media uploads, production deployment or real client data. Not a PHP or React implementation.
