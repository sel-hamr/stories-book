# 5. Public Stories are indexable, but children's faces and real names stay out of search and share previews

Status: accepted (2026-12-22, ticket #23, spec open question 4)

## Context

Public Stories should be discoverable: the library is the product's showcase and a source of sign-ups. But every illustration shows a real child's Avatar, a Parent may choose to show a real first name, and a single "my child without consent" Report must hide a Story at once. Anything copied out of the app (search engine image caches, WhatsApp and Facebook link previews) can't be recalled by hiding the Story.

General publishing platforms (Wattpad, Medium, Storybird) index story pages and use the cover as the share image. Products built around real children's photos keep faces out of search engines and previews. We take the first approach for the text and the second for the faces.

## Decision

- **Indexable**: `/library` and each visible Public Story (`/library/<seriesId>`) are indexable. `sitemap.xml` lists only visible ones (published, not hidden, owner not banned). A hidden, unpublished or deleted Story answers 404, so it drops out of the index on the next crawl. `robots.txt` disallows the private areas (`/stories`, `/account`, `/admin`, `/api`).
- **No image indexing**: Public Story pages carry `noimageindex`, and the illustration responses carry `X-Robots-Tag: noindex` with a short `max-age` (5 minutes), so a hide reaches every cache quickly.
- **Share previews**: Open Graph and Twitter cards use a **generated branded card** (title, language, Theme on the Stories Book background), never an illustration or an Avatar.
- **Names in metadata**: page titles, descriptions and the share card use the display text, where each child appears by their **Pseudonym** unless the Parent chose the real first name. The library search runs on the display title only, so searching for a real name never finds a Story that hides it.
- **Pseudonym substitution** is plain text replacement with no AI: whole words, ignoring case and Arabic vowel marks and tatweel, keeping Arabic one-letter prefixes (و ف ب ك ل). The AI may write a name in another script (a Latin profile name in an Arabic Story), so the publish form lets the Parent add other spellings per child, and those spellings are replaced too.
- **Remix attribution** shows on the page only, not in the metadata.

## Consequences

Share previews get fewer clicks than an illustrated cover would. In exchange, nothing a moderator hides stays visible on a social network or in image search. A spelling of a child's name the Parent didn't list stays in the text: the publish form shows the substituted first page as a preview so the Parent can catch it.
