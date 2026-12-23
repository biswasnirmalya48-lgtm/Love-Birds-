# LoveBirds

**Live app:** https://love-birds-phi.vercel.app

LoveBirds is a conversation-first dating app. It helps two people talk first, then reveal more over time. It is not a swipe app.

## What you can do

- **5-minute blind date rooms** — join a timed room and chat with another person.
- **Slow photo reveal** — the other person's photo starts blurred and becomes clear as the date goes on.
- **Voice vibe clips** — record a short voice intro so people hear your tone, not just your text.
- **Compatibility dilemmas** — answer quick question games to see how your views match.
- **Sparks** — send a spark to someone. It fades after 24 hours unless both people keep it alive.
- **Wingman vouches** — friends can vouch for you with a private code.
- **Discover** — browse profiles that are open to meeting.

## Tech stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion
- **Sign-in:** Clerk
- **Database and realtime:** Supabase (Postgres, Realtime, Row Level Security)
- **Hosting:** Vercel

Clerk handles login. Supabase stores profiles, sparks, blind date rooms, messages, and vouches. Supabase row level security checks the Clerk user ID from the session token.

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file:

   ```env
   VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. In Clerk, create a JWT template named `supabase` for Supabase third-party auth.
4. In Supabase, run `supabase/schema.sql` in the SQL editor. This creates the tables and row level security rules.
5. Start the app:

   ```bash
   npm run dev
   ```

6. Build for production:

   ```bash
   npm run build
   ```

## Deploy

The app is a static Vite build and runs on Vercel. Add the three `VITE_` variables in Vercel Project Settings, then deploy. Add the Vercel domain to Clerk's allowed origins.

## Project layout

```text
src/
  App.tsx                    App shell and tab routing
  components/                Discover, Sparks, Blind Date Studio, Wingman Hub, profile, voice player
  services/
    supabaseClient.ts        Supabase client with Clerk token auth
    firestoreService.ts      Data functions for profiles, rooms, messages, sparks, vouches
  data/dilemmas.ts           Compatibility questions
  types.ts                   Shared types and limits
supabase/schema.sql          Database schema and row level security
```

## Safety

- Emails are kept private and are not shown on public profiles.
- Rooms and sparks are visible only to their participants.
- Wingman vouches cannot be written for yourself.
- This is a student project. Meet new people in public places and use your own judgment.

## License

MIT License. Copyright (c) 2026 Nirmalya Biswas. See [LICENSE](LICENSE) for the full text.
