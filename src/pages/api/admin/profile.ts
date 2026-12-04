import type { APIRoute } from 'astro';
import { isRecord, isWebUrl, readJsonObject, requireAdminSession, requiredText, storageUrl } from '../../../lib/supabase/admin';
import type { SocialLink } from '../../../lib/supabase/database.types';

export const prerender = false;

export const POST: APIRoute = async ({ locals, request }) => {
	const session = await requireAdminSession(locals.supabase);
	if (!session.authenticated) return session.response;

	const body = await readJsonObject(request);
	if (!body) return Response.json({ error: 'Expected a JSON object.' }, { status: 400 });

	const name = requiredText(body.name);
	const roleEn = requiredText(body.role_en);
	const roleEs = requiredText(body.role_es);
	const heroBioEn = requiredText(body.hero_bio_en);
	const heroBioEs = requiredText(body.hero_bio_es);
	const aboutEn = requiredText(body.about_en);
	const aboutEs = requiredText(body.about_es);
	const heroNoteEn = requiredText(body.hero_note_en);
	const heroNoteEs = requiredText(body.hero_note_es);
	const location = requiredText(body.location);
	const email = requiredText(body.email);
	const avatarUrl = storageUrl(body.avatar_url, 'portfolio-images');
	const resumeUrl = storageUrl(body.resume_pdf_url, 'portfolio-pdfs');
	const resumeEsUrl = storageUrl(body.resume_pdf_es_url, 'portfolio-pdfs');
	const socialsValue = body.socials;

	if (!name || !roleEn || !roleEs || !heroBioEn || !heroBioEs || !aboutEn || !aboutEs || !heroNoteEn || !heroNoteEs || location === undefined || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		return Response.json({ error: 'Complete all required profile fields with a valid email address.' }, { status: 400 });
	}

	if (avatarUrl === undefined || resumeUrl === undefined || resumeEsUrl === undefined) {
		return Response.json({ error: 'Profile media URLs must be valid HTTP or HTTPS URLs.' }, { status: 400 });
	}

	if (!Array.isArray(socialsValue) || !socialsValue.every(isValidSocial)) {
		return Response.json({ error: 'Social links must include valid labels and HTTP or HTTPS URLs.' }, { status: 400 });
	}

	const socials: SocialLink[] = socialsValue.map((social) => ({
		label: social.label.trim(),
		url: social.url.trim(),
	}));
	const { data, error } = await locals.supabase
		.from('profile')
		.upsert(
			{
				id: 1,
				name,
				role_en: roleEn,
				role_es: roleEs,
				hero_bio_en: heroBioEn,
				hero_bio_es: heroBioEs,
				about_en: aboutEn,
				about_es: aboutEs,
				hero_note_en: heroNoteEn,
				hero_note_es: heroNoteEs,
				location,
				email,
				avatar_url: avatarUrl,
				resume_pdf_url: resumeUrl,
				resume_pdf_es_url: resumeEsUrl,
				socials,
			},
			{ onConflict: 'id' },
		)
		.select('*')
		.single();

	if (error) return Response.json({ error: `Could not save profile: ${error.message}` }, { status: 400 });
	return Response.json({ data });
};

function isValidSocial(value: unknown): value is SocialLink {
	if (!isRecord(value)) return false;
	return (
		typeof value.label === 'string' &&
		value.label.trim().length > 0 &&
		typeof value.url === 'string' &&
		isWebUrl(value.url)
	);
}
