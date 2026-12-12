# Solenne: interactive 3D real-estate site

A pre-sale website for a fictional two-tower lakeside project: orbit the site, choose a floor, inspect apartments,
open a dimensioned plan, look around the rooms in 360° and request a viewing by email.

- `web/`: Next.js (App Router), React Three Fiber, drei
- `api/`: Bun + Elysia, Nodemailer over SMTP

## Run locally

Needs Node 20+ and Bun 1.3+.

```bash
# terminal 1
cd api
cp .env.example .env      # add your SMTP details
bun install
bun run dev               # http://localhost:4000

# terminal 2
cd web
cp .env.example .env.local
npm install
npm run dev               # http://localhost:3000
```

Tests (they use a throwaway local SMTP server, so no real email is sent): `cd api && bun test`

## Environment variables

| Where | Name | Purpose |
|---|---|---|
| api | `SMTP_HOST`, `SMTP_PORT` | Defaults: `smtp.gmail.com`, `465` |
| api | `SMTP_USER`, `SMTP_PASS` | Sending address and its app password (secret) |
| api | `SALES_TO` | Inbox for booking requests; defaults to `SMTP_USER` |
| api | `ALLOWED_ORIGINS` | Comma-separated site URLs allowed to call the API |
| api | `PORT` | Local server only, default `4000` |
| web | `NEXT_PUBLIC_API_URL` | Public URL of the API (not a secret) |

## Deploy (two Vercel projects from this one repository)

1. **API:** import the repo, set Root Directory to `api`, add the SMTP variables, deploy. `vercel.json` selects the Bun runtime.
2. **Site:** import the repo again, set Root Directory to `web`, set `NEXT_PUBLIC_API_URL` to the API URL, deploy.
3. Set `ALLOWED_ORIGINS` on the API to the site URL (no trailing slash) and redeploy the API.
4. Check `<api-url>/health` shows `smtpConfigured: true`, then send a test booking from the live site.

Why not Render: its free web services block outbound SMTP ports 25, 465 and 587.

## How it works

- **One data file** (`web/lib/data.ts`) describes rooms in metres. The 3D floor, the SVG plan and the tour room sizes all read from it.
- **Floor view:** the floors above the chosen level lift away and the camera moves overhead onto the cut-open floor.
- **360° tour:** rooms are real 3D geometry viewed from eye height, so there are no large panorama downloads and the lighting switch applies indoors too.
- **Performance:** shared geometry and materials, instanced trees, capped pixel ratio, and the main scene stops rendering behind the plan and tour.

## How the email works

The form posts JSON to `POST /api/bookings`. Elysia validates the body, rejects past dates, drops honeypot hits and
rate limits by IP. Nodemailer then sends the request to the sales inbox (with Reply-To set to the visitor) and a
confirmation to the visitor. Emails are plain text, and the confirmation never repeats the visitor's message.

## Assets and tools

- All buildings, landscape, furniture and views are built from Three.js primitives in this repo. No downloaded models or photos.
- Fonts: Marcellus and Jost (SIL Open Font License), via Fontsource.
- AI tools: built with help from Claude.

## Limitations and next steps

- Availability and areas are illustrative; there is no database or admin screen.
- The rate limit is held in memory per server instance.
- Rooms are stylised. Photorealistic panoramas or modelled furniture would be the next visual upgrade.
- The tour shows a representative living room, bedroom and balcony for each apartment type.
