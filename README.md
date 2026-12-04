# Bilingual portfolio

An English-default, Spanish-language portfolio built with Astro, Supabase, and the Vercel adapter. Public pages query Supabase at request time; `/admin` is a cookie-authenticated editor for the portfolio owner.

## Local development

1. Create a Supabase project.
2. Open the Supabase SQL Editor and run [`supabase/schema.sql`](./supabase/schema.sql). This creates the tables, public-read/authenticated-write RLS policies, public media buckets, and starter profile/project records.
   If you already ran an earlier version of this schema, run the updated file again to add the Spanish résumé field, hero-note fields, project image gallery, and project/certification visibility fields.
3. In Supabase Authentication, create the owner account manually and turn off public email sign-ups. The app intentionally has no sign-up flow; authenticated users are allowed to edit portfolio data by the database policies.
4. Copy `.env.example` to `.env` and set the project URL and public anon key from Supabase **Project Settings → API**:

   ```dotenv
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
   ```

5. Install dependencies and run the app:

   ```sh
   npm install
   npm run dev
   ```

The English site uses `/` and `/projects/<slug>`; Spanish uses `/es/` and `/es/projects/<slug>`. The hidden admin portal is available directly at `/admin`; `/es/admin` redirects to it. Public pages contain no admin or login links.

## Vercel deployment

Import the repository into Vercel and add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the project's Environment Variables for each deployment environment. Deploy with the default Astro build command (`npm run build`). The Vercel adapter is configured in `astro.config.mjs`.

The anon key is intended for browser/public access and is protected by RLS. **Never add a Supabase service-role key to client code or a `PUBLIC_` variable.** Keep public sign-ups disabled so only the manually created owner account can authenticate and edit content.

## Managing content and media

Sign in at `/admin` with the owner email and password. The dashboard edits the bilingual profile, projects, and certifications. Upload separate English and Spanish résumé PDFs in the profile editor; each public-language version downloads its matching file. The dashboard uploads images, videos, and PDFs directly to the three public Supabase Storage buckets created by the SQL file. Replacing or deleting a record removes its old Storage files after the database change succeeds.

All portfolio records are stored in Supabase; the former local Markdown/JSON content collections are no longer used. Add records and upload up to 10 project images, one demo video, and one PDF from the admin dashboard. Select one project image as its cover. Public demo videos open in a modal player; the site link is shown separately. Projects and certifications can be hidden from the public site without deleting them.
