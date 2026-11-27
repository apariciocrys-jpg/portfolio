# Bilingual developer portfolio

An English-default, Spanish-language static portfolio built with Astro, Astro Content Collections, and Tailwind CSS.

## Development

```sh
npm install
npm run dev
npm run build
```

English pages are served from `/` and `/projects/<slug>`. Spanish pages are served from `/es/` and `/es/projects/<slug>`.

## Content

- Add or update profile details in `src/content/profile/en.json` and `src/content/profile/es.json`.
- Add translated Markdown project entries under matching `src/content/projects/en/` and `src/content/projects/es/` folders. Keep the filename the same in both folders so the language switcher can preserve the project route.
- Project frontmatter is validated against the schema in `src/content.config.ts`. Cover images should use public Cloudinary URLs; optional videos use YouTube video IDs.

The site is statically rendered. The light/dark theme switch is CSS-only and does not add client-side JavaScript.
