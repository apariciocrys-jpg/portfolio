import type { APIRoute } from 'astro';
import { ensureFeaturedLimit, nullableUrl, readJsonObject, requireAdminSession, requiredInteger, requiredText, storageUrl, storageUrlArray } from '../../../lib/supabase/admin';
import type { ProjectRow } from '../../../lib/supabase/database.types';

export const prerender = false;

export const POST: APIRoute = async ({ locals, request }) => {
	const session = await requireAdminSession(locals.supabase);
	if (!session.authenticated) return session.response;

	const body = await readJsonObject(request);
	const payload = body && toProjectPayload(body);
	if (!payload) return Response.json({ error: 'Project fields are invalid or incomplete.' }, { status: 400 });

	if (payload.is_featured) {
		const limitError = await ensureFeaturedLimit(locals.supabase, 'projects');
		if (limitError) return limitError;
	}

	const { data, error } = await locals.supabase.from('projects').insert(payload).select('*').single();
	if (error) return Response.json({ error: `Could not create project: ${error.message}` }, { status: 400 });
	return Response.json({ data });
};

export const PATCH: APIRoute = async ({ locals, request }) => {
	const session = await requireAdminSession(locals.supabase);
	if (!session.authenticated) return session.response;

	const body = await readJsonObject(request);
	const id = body && requiredText(body.id);
	if (body?.action === 'set_visibility') {
		if (!id || typeof body.is_visible !== 'boolean') {
			return Response.json({ error: 'Project ID and visibility are required.' }, { status: 400 });
		}
		const { data, error } = await locals.supabase.from('projects').update({ is_visible: body.is_visible }).eq('id', id).select('id, is_visible').maybeSingle();
		if (error) return Response.json({ error: `Could not update project visibility: ${error.message}` }, { status: 400 });
		return data ? Response.json({ data }) : Response.json({ error: 'Project not found.' }, { status: 404 });
	}
	if (body?.action === 'set_featured') {
		if (!id || typeof body.is_featured !== 'boolean') {
			return Response.json({ error: 'Project ID and featured state are required.' }, { status: 400 });
		}
		if (body.is_featured) {
			const limitError = await ensureFeaturedLimit(locals.supabase, 'projects', id);
			if (limitError) return limitError;
		}
		const { data, error } = await locals.supabase.from('projects').update({ is_featured: body.is_featured }).eq('id', id).select('id, is_featured').maybeSingle();
		if (error) return Response.json({ error: `Could not update featured project: ${error.message}` }, { status: 400 });
		return data ? Response.json({ data }) : Response.json({ error: 'Project not found.' }, { status: 404 });
	}
	if (body?.action === 'reorder') {
		if (!Array.isArray(body.orders)) return Response.json({ error: 'Project display order is invalid.' }, { status: 400 });
		for (const order of body.orders) {
			if (!order || typeof order !== 'object') return Response.json({ error: 'Project display order is invalid.' }, { status: 400 });
			const record = order as Record<string, unknown>;
			const recordId = requiredText(record.id);
			const displayOrder = requiredInteger(record.display_order);
			if (!recordId || displayOrder === undefined) return Response.json({ error: 'Project display order is invalid.' }, { status: 400 });
		}
		for (const order of body.orders as Array<{ id: string; display_order: number }>) {
			const { error } = await locals.supabase.from('projects').update({ display_order: order.display_order }).eq('id', order.id);
			if (error) return Response.json({ error: `Could not reorder projects: ${error.message}` }, { status: 400 });
		}
		return Response.json({ data: { reordered: true } });
	}
	const payload = body && toProjectPayload(body);
	if (!id || !payload) return Response.json({ error: 'Project ID or fields are invalid.' }, { status: 400 });

	if (payload.is_featured) {
		const limitError = await ensureFeaturedLimit(locals.supabase, 'projects', id);
		if (limitError) return limitError;
	}

	const { data, error } = await locals.supabase.from('projects').update(payload).eq('id', id).select('*').maybeSingle();
	if (error) return Response.json({ error: `Could not update project: ${error.message}` }, { status: 400 });
	if (!data) return Response.json({ error: 'Project not found.' }, { status: 404 });
	return Response.json({ data });
};

export const DELETE: APIRoute = async ({ locals, request }) => {
	const session = await requireAdminSession(locals.supabase);
	if (!session.authenticated) return session.response;

	const body = await readJsonObject(request);
	const id = body && requiredText(body.id);
	if (!id) return Response.json({ error: 'A project ID is required.' }, { status: 400 });

	const { data, error } = await locals.supabase.from('projects').delete().eq('id', id).select('id').maybeSingle();
	if (error) return Response.json({ error: `Could not delete project: ${error.message}` }, { status: 400 });
	if (!data) return Response.json({ error: 'Project not found.' }, { status: 404 });
	return Response.json({ data });
};

function toProjectPayload(body: Record<string, unknown>): Omit<ProjectRow, 'id' | 'created_at' | 'updated_at'> | null {
	const slug = requiredText(body.slug);
	const titleEn = requiredText(body.title_en);
	const titleEs = requiredText(body.title_es);
	const summaryEn = requiredText(body.summary_en);
	const summaryEs = requiredText(body.summary_es);
	const descriptionEn = requiredText(body.description_en);
	const descriptionEs = requiredText(body.description_es);
	const imageUrls = storageUrlArray(body.image_urls, 'portfolio-images', 10);
	const coverUrl = storageUrl(body.cover_image_url, 'portfolio-images');
	const videoUrl = storageUrl(body.video_url, 'portfolio-videos');
	const pdfUrl = storageUrl(body.pdf_url, 'portfolio-pdfs');
	const repoUrl = nullableUrl(body.repo_url);
	const liveUrl = nullableUrl(body.live_url);
	const displayOrder = requiredInteger(body.display_order);
	const tags = body.tags;
	const showLiveUrl = typeof body.show_live_url === 'boolean' ? body.show_live_url : true;
	const showRepoUrl = typeof body.show_repo_url === 'boolean' ? body.show_repo_url : true;
	const showPdfUrl = typeof body.show_pdf_url === 'boolean' ? body.show_pdf_url : true;
	const isFeatured = body.is_featured === undefined ? false : body.is_featured;

	if (
		!slug ||
		!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
		!titleEn ||
		!titleEs ||
		!summaryEn ||
		!summaryEs ||
		descriptionEn === undefined ||
		descriptionEs === undefined ||
		imageUrls === undefined ||
		coverUrl === undefined ||
		(imageUrls.length > 0 && (!coverUrl || !imageUrls.includes(coverUrl))) ||
		(imageUrls.length === 0 && coverUrl !== null) ||
		videoUrl === undefined ||
		pdfUrl === undefined ||
		repoUrl === undefined ||
		liveUrl === undefined ||
		displayOrder === undefined ||
		!Array.isArray(tags) ||
		!tags.every((tag) => typeof tag === 'string') ||
		typeof body.is_visible !== 'boolean' ||
		typeof isFeatured !== 'boolean'
	) {
		return null;
	}

	return {
		slug,
		title_en: titleEn,
		title_es: titleEs,
		summary_en: summaryEn,
		summary_es: summaryEs,
		description_en: descriptionEn,
		description_es: descriptionEs,
		tags: tags.map((tag) => tag.trim()).filter(Boolean),
		image_urls: imageUrls,
		cover_image_url: coverUrl ?? '',
		video_url: videoUrl,
		pdf_url: pdfUrl,
		repo_url: repoUrl,
		live_url: liveUrl,
		show_live_url: showLiveUrl,
		show_repo_url: showRepoUrl,
		show_pdf_url: showPdfUrl,
		is_visible: body.is_visible,
		is_featured: isFeatured,
		display_order: displayOrder,
	};
}
