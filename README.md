# Passed On

Live at https://passed-on.amplify.app

![The loud blue guitar with six patches, beside the notes of its owners. The story is invented.](docs/guitar.png)

Give a thing its life story. Tie a paper tag to something you are giving away. Whoever holds it next scans the tag, adds a line about their time with it and sews on a patch they drew themselves. Then they pass it on, and the story goes along.

- **No accounts.** The code on the tag is the way in. The maker gets a separate keeper link for hiding a rude stop or ending the story.
- **No server code.** A static page talks to Postgres functions through the AWS Amplify Gen 3 Data API.
- **No photos and no exact places.** Patches are drawn in the browser and stored as a short list of points. Phone numbers, e-mail addresses and web links are refused.

"The loud blue guitar" (`/t/oldguitar`) is an invented story that shows how it works.

## How it is put together

| Part | Where |
| --- | --- |
| Tables, limits and all rules | `migrations/` |
| The calls the page makes | `src/api.ts` |
| Fabric, stamps, things and patches, all SVG | `src/art.tsx` |
| Pages | `src/home.tsx`, `tag.tsx`, `story.tsx`, `add.tsx`, `keeper.tsx` |
| Square picture of a story, made in the browser | `src/picture.tsx` |

The tables have no grants for visitors. They can only call eight functions, and each one checks its own input, so nobody can list tags or read a story without its code. Keeper and author keys are stored as hashes. Three reports hide a stop until the keeper has looked at it.

## Run it

You need Node 22, Docker and AWS CLI v2 with Amplify Gen 3.

```sh
npm ci
aws amplifygen3 local run
```

Check it:

```sh
# the rules, as a stranger would meet them; add --slow for two people writing at once
AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... npm run test:backend
# the whole journey in a browser, desktop and phone (needs Playwright)
node scripts/check-pages.mjs http://localhost:5173
```

Deploy with `aws amplifygen3 deploy`, to `preview` first.

## Made with

Designed and written with Claude Code and the AWS Amplify skill from the AWS Agent Toolkit ([how it was used](docs/AMPLIFY-SKILL.md)). Preact, Vite, `qrcode-generator`, and the typeface Bricolage Grotesque (SIL Open Font License). Code: MIT.
