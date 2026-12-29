create table if not exists public.profile (
	id integer primary key default 1 check (id = 1),
	name text not null,
	role_en text not null,
	role_es text not null,
	hero_bio_en text not null default '',
	hero_bio_es text not null default '',
	about_en text not null default '',
	about_es text not null default '',
	hero_note_en text not null default 'Design · Development · Details',
	hero_note_es text not null default 'Diseño · Desarrollo · Detalles',
	location text not null default '',
	email text not null,
	avatar_url text,
	resume_pdf_url text,
	socials jsonb not null default '[]'::jsonb check (jsonb_typeof(socials) = 'array'),
	updated_at timestamptz not null default now()
);

-- Migrate existing installations that only had the shared bio fields.
alter table public.profile add column if not exists hero_bio_en text;
alter table public.profile add column if not exists hero_bio_es text;
alter table public.profile add column if not exists about_en text;
alter table public.profile add column if not exists about_es text;
alter table public.profile add column if not exists resume_pdf_es_url text;

do $$
begin
	if exists (
		select 1
		from information_schema.columns
		where table_schema = 'public'
			and table_name = 'profile'
			and column_name = 'bio_en'
	) then
		update public.profile
		set
			hero_bio_en = coalesce(nullif(hero_bio_en, ''), bio_en),
			hero_bio_es = coalesce(nullif(hero_bio_es, ''), bio_es),
			about_en = coalesce(nullif(about_en, ''), bio_en),
			about_es = coalesce(nullif(about_es, ''), bio_es);
	end if;
end
$$;

alter table public.profile
	alter column hero_bio_en set default '',
	alter column hero_bio_en set not null,
	alter column hero_bio_es set default '',
	alter column hero_bio_es set not null,
	alter column about_en set default '',
	alter column about_en set not null,
	alter column about_es set default '',
	alter column about_es set not null;

alter table public.profile drop column if exists bio_en;
alter table public.profile drop column if exists bio_es;

create table if not exists public.projects (
	id uuid primary key default gen_random_uuid(),
	slug text not null unique,
	title_en text not null,
	title_es text not null,
	summary_en text not null,
	summary_es text not null,
	description_en text not null default '',
	description_es text not null default '',
	tags text[] not null default '{}',
	image_urls text[] not null default '{}',
	cover_image_url text not null default '',
	video_url text,
	pdf_url text,
	repo_url text,
	live_url text,
	show_live_url boolean not null default true,
	show_repo_url boolean not null default true,
	show_pdf_url boolean not null default true,
	is_visible boolean not null default true,
	is_featured boolean not null default false,
	display_order integer not null default 0,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create table if not exists public.certifications (
	id uuid primary key default gen_random_uuid(),
	title_en text not null,
	title_es text not null,
	issuer text not null,
	issue_date date not null default current_date,
	expiration_date date,
	credential_id text,
	credential_url text,
	image_url text,
	pdf_url text,
	is_visible boolean not null default true,
	is_featured boolean not null default false,
	display_order integer not null default 0,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

alter table public.profile
	add column if not exists hero_note_en text not null default 'Design · Development · Details',
	add column if not exists hero_note_es text not null default 'Diseño · Desarrollo · Detalles';

alter table public.projects
	add column if not exists image_urls text[] not null default '{}',
	add column if not exists is_visible boolean not null default true,
	add column if not exists is_featured boolean not null default false,
	add column if not exists show_live_url boolean not null default true,
	add column if not exists show_repo_url boolean not null default true,
	add column if not exists show_pdf_url boolean not null default true;

alter table public.projects drop column if exists featured;

update public.projects
set image_urls = array[cover_image_url]
where cardinality(image_urls) = 0 and coalesce(cover_image_url, '') <> '';

alter table public.certifications
	add column if not exists is_visible boolean not null default true,
	add column if not exists is_featured boolean not null default false;

do $$
begin
	if not exists (
		select 1 from pg_constraint
		where conrelid = 'public.projects'::regclass and conname = 'projects_image_urls_limit'
	) then
		alter table public.projects
			add constraint projects_image_urls_limit check (cardinality(image_urls) <= 10);
	end if;

	if not exists (
		select 1 from pg_constraint
		where conrelid = 'public.projects'::regclass and conname = 'projects_cover_must_be_gallery_image'
	) then
		alter table public.projects
			add constraint projects_cover_must_be_gallery_image
			check (cover_image_url = '' or cover_image_url = any(image_urls));
	end if;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
	new.updated_at = now();
	return new;
end;
$$;

create or replace function public.enforce_featured_limit()
returns trigger
language plpgsql
set search_path = public
as $$
declare
	featured_count integer;
begin
	if new.is_featured is true and (tg_op = 'INSERT' or old.is_featured is distinct from true) then
		perform pg_advisory_xact_lock(hashtext(tg_table_schema || '.' || tg_table_name || '.is_featured'));
		execute format('select count(*) from %I.%I where is_featured = true and id is distinct from $1', tg_table_schema, tg_table_name)
			into featured_count
			using new.id;
		if featured_count >= 5 then
			raise exception 'You can select up to 5 featured items in %.', tg_table_name;
		end if;
	end if;
	return new;
end;
$$;

drop trigger if exists profile_set_updated_at on public.profile;
create trigger profile_set_updated_at
	before update on public.profile
	for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
	before update on public.projects
	for each row execute function public.set_updated_at();

drop trigger if exists projects_enforce_featured_limit on public.projects;
create trigger projects_enforce_featured_limit
	before insert or update of is_featured on public.projects
	for each row execute function public.enforce_featured_limit();

drop trigger if exists certifications_set_updated_at on public.certifications;
create trigger certifications_set_updated_at
	before update on public.certifications
	for each row execute function public.set_updated_at();

drop trigger if exists certifications_enforce_featured_limit on public.certifications;
create trigger certifications_enforce_featured_limit
	before insert or update of is_featured on public.certifications
	for each row execute function public.enforce_featured_limit();

alter table public.profile enable row level security;
alter table public.projects enable row level security;
alter table public.certifications enable row level security;

grant usage on schema public to anon, authenticated;
revoke all privileges on public.profile, public.projects, public.certifications from public, anon, authenticated;
grant select on public.profile, public.projects, public.certifications to anon, authenticated;
grant insert, update, delete on public.profile, public.projects, public.certifications to authenticated;

create index if not exists projects_display_order_idx on public.projects (display_order, created_at);
create index if not exists projects_featured_idx on public.projects (is_featured, is_visible, display_order, created_at);
create index if not exists certifications_display_order_idx on public.certifications (display_order, issue_date desc);
create index if not exists certifications_featured_idx on public.certifications (is_featured, is_visible, display_order, issue_date desc);

drop policy if exists "Public can read profile" on public.profile;
create policy "Public can read profile"
	on public.profile for select to anon, authenticated
	using (true);

drop policy if exists "Authenticated users can insert profile" on public.profile;
create policy "Authenticated users can insert profile"
	on public.profile for insert to authenticated
	with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update profile" on public.profile;
create policy "Authenticated users can update profile"
	on public.profile for update to authenticated
	using (auth.uid() is not null)
	with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete profile" on public.profile;
create policy "Authenticated users can delete profile"
	on public.profile for delete to authenticated
	using (auth.uid() is not null);

drop policy if exists "Public can read projects" on public.projects;
drop policy if exists "Authenticated can read all projects" on public.projects;
create policy "Public can read projects"
	on public.projects for select to anon
	using (is_visible);
create policy "Authenticated can read all projects"
	on public.projects for select to authenticated
	using (true);

drop policy if exists "Authenticated users can insert projects" on public.projects;
create policy "Authenticated users can insert projects"
	on public.projects for insert to authenticated
	with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update projects" on public.projects;
create policy "Authenticated users can update projects"
	on public.projects for update to authenticated
	using (auth.uid() is not null)
	with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete projects" on public.projects;
create policy "Authenticated users can delete projects"
	on public.projects for delete to authenticated
	using (auth.uid() is not null);

drop policy if exists "Public can read certifications" on public.certifications;
drop policy if exists "Authenticated can read all certifications" on public.certifications;
create policy "Public can read certifications"
	on public.certifications for select to anon
	using (is_visible);
create policy "Authenticated can read all certifications"
	on public.certifications for select to authenticated
	using (true);

drop policy if exists "Authenticated users can insert certifications" on public.certifications;
create policy "Authenticated users can insert certifications"
	on public.certifications for insert to authenticated
	with check (auth.uid() is not null);

drop policy if exists "Authenticated users can update certifications" on public.certifications;
create policy "Authenticated users can update certifications"
	on public.certifications for update to authenticated
	using (auth.uid() is not null)
	with check (auth.uid() is not null);

drop policy if exists "Authenticated users can delete certifications" on public.certifications;
create policy "Authenticated users can delete certifications"
	on public.certifications for delete to authenticated
	using (auth.uid() is not null);

insert into public.profile (
	id, name, role_en, role_es, hero_bio_en, hero_bio_es, about_en, about_es, hero_note_en, hero_note_es, location, email, socials
) values (
	1,
	'Crysthel Aparicio',
	'Independent developer & QA engineer',
	'Desarrollador independiente y ingeniera de calidad',
	'I turn thoughtful ideas into useful, expressive digital products. I enjoy working across the stack, sweating the small details, and building tools that make everyday work feel a little better.',
	'Convierto ideas bien pensadas en productos digitales útiles y expresivos. Disfruto trabajar en todo el stack, cuidar cada detalle y crear herramientas que hacen que el trabajo diario sea un poco mejor.',
	'I turn thoughtful ideas into useful, expressive digital products. I enjoy working across the stack, sweating the small details, and building tools that make everyday work feel a little better.',
	'Convierto ideas bien pensadas en productos digitales útiles y expresivos. Disfruto trabajar en todo el stack, cuidar cada detalle y crear herramientas que hacen que el trabajo diario sea un poco mejor.',
	'Design · Development · Details',
	'Diseño · Desarrollo · Detalles',
	'Tegucigalpa, Honduras',
	'email@example.com',
	'[{"label":"GitHub","url":"https://github.com/CrysthelAparicio"}]'::jsonb
)
on conflict (id) do nothing;

insert into public.projects (
	slug, title_en, title_es, summary_en, summary_es, description_en, description_es,
	tags, repo_url, live_url, display_order
) values
(
	'field-notes',
	'Fieldnotes — a calmer way to plan',
	'Fieldnotes — una forma más tranquila de planificar',
	'A lightweight planning workspace that helps small teams turn scattered ideas into a clear, shared next step.',
	'Un espacio de planificación ligero que ayuda a equipos pequeños a convertir ideas dispersas en un siguiente paso claro y compartido.',
	'## The challenge' || E'\n\n' || 'Small teams often have good ideas spread across chat threads, documents, and half-finished task lists. Fieldnotes brings that work into one quiet, focused space without adding another complicated process.' || E'\n\n' ||
	'## The approach' || E'\n\n' || 'I designed a simple flow around capturing an idea, giving it just enough context, and agreeing on one next action. The interface uses clear hierarchy and restrained color so the work stays in focus on both desktop and mobile.' || E'\n\n' ||
	'## The outcome' || E'\n\n' || 'The result is a responsive prototype with a compact project overview, searchable notes, and a clear path from idea to action. The content model is intentionally flexible, so teams can adapt it to the way they already work.',
	'## El reto' || E'\n\n' || 'Los equipos pequeños suelen repartir sus buenas ideas entre conversaciones, documentos y listas de tareas a medio terminar. Fieldnotes reúne ese trabajo en un espacio tranquilo y enfocado, sin añadir otro proceso complicado.' || E'\n\n' ||
	'## El enfoque' || E'\n\n' || 'Diseñé un flujo sencillo para capturar una idea, darle el contexto necesario y acordar una próxima acción. La interfaz usa una jerarquía clara y colores sobrios para mantener el foco tanto en escritorio como en móvil.' || E'\n\n' ||
	'## El resultado' || E'\n\n' || 'El resultado es un prototipo adaptable con una vista general compacta, notas fáciles de buscar y un camino claro de la idea a la acción. El modelo de contenido es flexible para que cada equipo lo adapte a su forma de trabajar.',
	array['Astro', 'TypeScript', 'Content design'],
	'https://github.com/example/fieldnotes',
	'https://example.com/fieldnotes',
	1
),
(
	'slow-roast',
	'Slow Roast — coffee with a little more care',
	'Slow Roast — café preparado con más cuidado',
	'A warm storefront and editorial identity for an independent roaster, built to make discovering a new coffee feel personal.',
	'Una tienda cálida con identidad editorial para una tostadora independiente, creada para que descubrir un nuevo café se sienta personal.',
	'## The challenge' || E'\n\n' || 'Independent roasters have a story behind every bag, but online storefronts can make those stories hard to find. Slow Roast gives origin, process, and flavor the same care as the product itself.' || E'\n\n' ||
	'## The approach' || E'\n\n' || 'I paired an editorial layout with concise tasting notes, clear product details, and a guided route for choosing a roast. The design prioritizes legibility and makes the experience feel welcoming rather than transactional.' || E'\n\n' ||
	'## The outcome' || E'\n\n' || 'The storefront prototype brings the catalog and the roaster''s voice together, with responsive product pages and a focused path to purchase. Its reusable content patterns make new coffees easy to introduce.',
	'## El reto' || E'\n\n' || 'Cada bolsa de una tostadora independiente tiene una historia, pero las tiendas en línea pueden hacer que sea difícil encontrarla. Slow Roast da al origen, al proceso y al sabor el mismo cuidado que al producto.' || E'\n\n' ||
	'## El enfoque' || E'\n\n' || 'Combiné una composición editorial con notas de cata concisas, detalles claros del producto y una guía para elegir el tueste. El diseño prioriza la legibilidad y ofrece una experiencia acogedora, no transaccional.' || E'\n\n' ||
	'## El resultado' || E'\n\n' || 'El prototipo reúne el catálogo y la voz de la tostadora, con páginas de producto adaptables y un recorrido de compra enfocado. Sus patrones de contenido reutilizables facilitan presentar nuevos cafés.',
	array['Astro', 'E-commerce', 'Art direction'],
	'https://github.com/example/slow-roast',
	'https://example.com/slow-roast',
	2
),
(
	'zzz',
	'ZZZ — Pruebita',
	'ZZZ — Pruebita',
	'A warm storefront and editorial identity for an independent roaster, built to make discovering a new coffee feel personal.',
	'Una tienda cálida con identidad editorial para una tostadora independiente, creada para que descubrir un nuevo café se sienta personal.',
	'## Section 1' || E'\n\n' || 'Independent roasters have a story behind every bag, but online storefronts can make those stories hard to find. Slow Roast gives origin, process, and flavor the same care as the product itself.' || E'\n\n' ||
	'## Section 2' || E'\n\n' || 'I paired an editorial layout with concise tasting notes, clear product details, and a guided route for choosing a roast. The design prioritizes legibility and makes the experience feel welcoming rather than transactional.' || E'\n\n' ||
	'## Section 3' || E'\n\n' || 'The storefront prototype brings the catalog and the roaster''s voice together, with responsive product pages and a focused path to purchase. Its reusable content patterns make new coffees easy to introduce.' || E'\n\n' ||
	'## Section 4' || E'\n\n' || 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
	'## Seccion 1' || E'\n\n' || 'Cada bolsa de una tostadora independiente tiene una historia, pero las tiendas en línea pueden hacer que sea difícil encontrarla. Slow Roast da al origen, al proceso y al sabor el mismo cuidado que al producto.' || E'\n\n' ||
	'## Seccion 2' || E'\n\n' || 'Combiné una composición editorial con notas de cata concisas, detalles claros del producto y una guía para elegir el tueste. El diseño prioriza la legibilidad y ofrece una experiencia acogedora, no transaccional.' || E'\n\n' ||
	'## Seccion 3' || E'\n\n' || 'El prototipo reúne el catálogo y la voz de la tostadora, con páginas de producto adaptables y un recorrido de compra enfocado. Sus patrones de contenido reutilizables facilitan presentar nuevos cafés.' || E'\n\n' ||
	'## Seccion 4' || E'\n\n' || 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
	array['Astro', 'E-commerce', 'Art direction'],
	null,
	null,
	3
)
on conflict (slug) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
	('portfolio-images', 'portfolio-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
	('portfolio-videos', 'portfolio-videos', true, 104857600, array['video/mp4', 'video/webm', 'video/quicktime']),
	('portfolio-pdfs', 'portfolio-pdfs', true, 20971520, array['application/pdf'])
on conflict (id) do update set
	public = excluded.public,
	file_size_limit = excluded.file_size_limit,
	allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read portfolio media" on storage.objects;
create policy "Public can read portfolio media"
	on storage.objects for select to public
	using (bucket_id in ('portfolio-images', 'portfolio-videos', 'portfolio-pdfs'));

drop policy if exists "Authenticated users can upload portfolio media" on storage.objects;
create policy "Authenticated users can upload portfolio media"
	on storage.objects for insert to authenticated
	with check (
		bucket_id in ('portfolio-images', 'portfolio-videos', 'portfolio-pdfs')
		and auth.uid() is not null
	);

drop policy if exists "Authenticated users can update portfolio media" on storage.objects;
create policy "Authenticated users can update portfolio media"
	on storage.objects for update to authenticated
	using (
		bucket_id in ('portfolio-images', 'portfolio-videos', 'portfolio-pdfs')
		and auth.uid() is not null
	)
	with check (
		bucket_id in ('portfolio-images', 'portfolio-videos', 'portfolio-pdfs')
		and auth.uid() is not null
	);

drop policy if exists "Authenticated users can delete portfolio media" on storage.objects;
create policy "Authenticated users can delete portfolio media"
	on storage.objects for delete to authenticated
	using (
		bucket_id in ('portfolio-images', 'portfolio-videos', 'portfolio-pdfs')
		and auth.uid() is not null
	);
