# Bilingual portfolio

An English-default, Spanish-language portfolio built with Astro, Supabase, and the Vercel adapter. Public pages query Supabase at request time; `/admin` is a cookie-authenticated editor for the portfolio owner.

## Local development

1. Create a Supabase project.
2. Install dependencies, authenticate the Supabase CLI, and link this repository to the project. The link command prompts for the database password:

   ```sh
   npm install
   npx supabase login
   npx supabase link --project-ref <project-ref>
   ```

3. Copy `.env.example` to `.env` and set the project URL, public anon key, and `SUPABASE_ACCESS_TOKEN`. Create an access token in [Supabase Account → Access Tokens](https://supabase.com/dashboard/account/tokens). The `db:generate` and `db:migrate` npm scripts load this file automatically; never commit `.env`.

   ```dotenv
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
   SUPABASE_ACCESS_TOKEN=your-supabase-access-token
   ```

4. Apply the initial database migration:

   ```sh
   npm run db:migrate
   ```

   This creates the tables, RLS policies, public media buckets, and starter profile/project records. If you previously applied the schema through the SQL Editor, review the initial migration against the current database first; it includes the schema's existing legacy-column cleanup.
5. In Supabase Authentication, create the owner account manually and turn off public email sign-ups. The app intentionally has no sign-up flow; authenticated users are allowed to edit portfolio data by the database policies.
6. Run the app:

   ```sh
   npm run dev
   ```

For each future schema change, create a migration with `npm run db:generate -- <descriptive_name>`, put the SQL change in the generated file under `supabase/migrations/`, then apply it with `npm run db:migrate`.

The English site uses `/` and `/projects/<slug>`; Spanish uses `/es/` and `/es/projects/<slug>`. The hidden admin portal is available directly at `/admin`; `/es/admin` redirects to it. Public pages contain no admin or login links.

## Vercel deployment

Import the repository into Vercel and add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the project's Environment Variables for each deployment environment. Deploy with the default Astro build command (`npm run build`). The Vercel adapter is configured in `astro.config.mjs`.

The anon key is intended for browser/public access and is protected by RLS. **Never add a Supabase service-role key to client code or a `PUBLIC_` variable.** Keep public sign-ups disabled so only the manually created owner account can authenticate and edit content.

## Managing content and media

Sign in at `/admin` with the owner email and password. The dashboard edits the bilingual profile, projects, and certifications. Upload separate English and Spanish résumé PDFs in the profile editor; each public-language version downloads its matching file. The dashboard uploads images, videos, and PDFs directly to the three public Supabase Storage buckets created by the SQL file. Replacing or deleting a record removes its old Storage files after the database change succeeds.

All portfolio records are stored in Supabase; the former local Markdown/JSON content collections are no longer used. Add records and upload up to 10 project images, one demo video, and one PDF from the admin dashboard. Select one project image as its cover. Public demo videos open in a modal player; the site link is shown separately. Projects and certifications can be hidden from the public site without deleting them.
