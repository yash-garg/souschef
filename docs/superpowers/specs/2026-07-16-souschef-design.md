# SousChef — Design Spec

## What It Is

A Cloudflare Workers app that accepts a raw text recipe, uses Workers AI (Llama 3.1 8B) to parse it into a valid [schema.org/Recipe](https://schema.org/Recipe) JSON-LD document, stores that document ephemerally in Workers KV (24 h TTL), and returns a shareable URL whose HTML page embeds the JSON-LD. That URL can be fed directly into Mealie or any recipe scraper.

## User Flow

1. User visits `/` — sees a textarea and a "Parse Recipe" button.
2. User pastes raw recipe text and submits.
3. Worker calls Workers AI with a structured prompt, gets back a JSON-LD object.
4. JSON-LD is stored in KV under a random 8-char ID with a 24 h TTL.
5. User is redirected to `/r/{id}`.
6. `/r/{id}` renders an HTML page with:
   - `<script type="application/ld+json">` containing the full JSON-LD (makes the URL scrapeable by Mealie)
   - A pretty-printed `<pre>` block showing the JSON for manual copy-paste
7. The URL expires after 24 h; visiting an expired URL shows a friendly 404.

## Routes

| Method | Path       | Description                                      |
|--------|------------|--------------------------------------------------|
| GET    | `/`        | Home page — recipe input form                    |
| POST   | `/parse`   | Accept form body, call AI, store, redirect       |
| GET    | `/r/:id`   | Render scrapeable recipe page from KV            |

## schema.org/Recipe Fields Extracted

```
@context, @type, name, description, recipeIngredient,
recipeInstructions (HowToStep array), recipeYield,
prepTime, cookTime, totalTime, recipeCategory, recipeCuisine, keywords
```
Times in ISO 8601 duration format (e.g. `PT30M`). Fields the AI cannot
infer are omitted (not null/empty) to keep the JSON-LD clean.

## Stack

| Layer     | Choice                                        |
|-----------|-----------------------------------------------|
| Runtime   | Cloudflare Workers                            |
| Router    | Hono (tiny, fast, first-class Workers support)|
| AI        | Workers AI — `@cf/meta/llama-3.1-8b-instruct` |
| Storage   | Workers KV (24 h TTL)                         |
| Frontend  | Plain HTML/CSS served inline from the Worker  |
| Language  | TypeScript                                    |

## Auth

- `/` and `/r/:id` are fully public (Mealie needs to scrape them).
- The whole site will be put behind Cloudflare Access SSO by the operator.
  No in-app auth logic needed.

## Error Cases

- AI returns malformed / non-JSON → respond 422 with an error page.
- KV `id` not found (expired or invalid) → 404 with friendly message.
- AI call fails (network/quota) → 502 with retry message.

## Non-Goals

- Permanent storage
- User accounts / history
- Image extraction
- Direct Mealie API push (user does it via Mealie's "Import from URL")
