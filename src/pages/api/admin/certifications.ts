import type { APIRoute } from 'astro';
import { ensureFeaturedLimit, nullableUrl, optionalText, readJsonObject, requireAdminSession, requiredInteger, requiredText, storageUrl } from '../../../lib/supabase/admin';
import type { CertificationRow } from '../../../lib/supabase/database.types';

export const prerender = false;

export const POST: APIRoute = async ({ locals, request }) => {
	const session = await requireAdminSession(locals.supabase);
	if (!session.authenticated) return session.response;

	const body = await readJsonObject(request);
	const payload = body && toCertificationPayload(body);
	if (!payload) return Response.json({ error: 'Certification fields are invalid or incomplete.' }, { status: 400 });

	if (payload.is_featured) {
		const limitError = await ensureFeaturedLimit(locals.supabase, 'certifications');
		if (limitError) return limitError;
	}

	const { data, error } = await locals.supabase.from('certifications').insert(payload).select('*').single();
	if (error) return Response.json({ error: `Could not create certification: ${error.message}` }, { status: 400 });
	return Response.json({ data });
};

export const PATCH: APIRoute = async ({ locals, request }) => {
	const session = await requireAdminSession(locals.supabase);
	if (!session.authenticated) return session.response;

	const body = await readJsonObject(request);
	const id = body && requiredText(body.id);
	if (body?.action === 'set_visibility') {
		if (!id || typeof body.is_visible !== 'boolean') {
			return Response.json({ error: 'Certification ID and visibility are required.' }, { status: 400 });
		}
		const { data, error } = await locals.supabase.from('certifications').update({ is_visible: body.is_visible }).eq('id', id).select('id, is_visible').maybeSingle();
		if (error) return Response.json({ error: `Could not update certification visibility: ${error.message}` }, { status: 400 });
		return data ? Response.json({ data }) : Response.json({ error: 'Certification not found.' }, { status: 404 });
	}
	if (body?.action === 'set_featured') {
		if (!id || typeof body.is_featured !== 'boolean') {
			return Response.json({ error: 'Certification ID and featured state are required.' }, { status: 400 });
		}
		if (body.is_featured) {
			const limitError = await ensureFeaturedLimit(locals.supabase, 'certifications', id);
			if (limitError) return limitError;
		}
		const { data, error } = await locals.supabase.from('certifications').update({ is_featured: body.is_featured }).eq('id', id).select('id, is_featured').maybeSingle();
		if (error) return Response.json({ error: `Could not update featured certification: ${error.message}` }, { status: 400 });
		return data ? Response.json({ data }) : Response.json({ error: 'Certification not found.' }, { status: 404 });
	}
	if (body?.action === 'reorder') {
		if (!Array.isArray(body.orders)) return Response.json({ error: 'Certification display order is invalid.' }, { status: 400 });
		for (const order of body.orders) {
			if (!order || typeof order !== 'object') return Response.json({ error: 'Certification display order is invalid.' }, { status: 400 });
			const record = order as Record<string, unknown>;
			const recordId = requiredText(record.id);
			const displayOrder = requiredInteger(record.display_order);
			if (!recordId || displayOrder === undefined) return Response.json({ error: 'Certification display order is invalid.' }, { status: 400 });
		}
		for (const order of body.orders as Array<{ id: string; display_order: number }>) {
			const { error } = await locals.supabase.from('certifications').update({ display_order: order.display_order }).eq('id', order.id);
			if (error) return Response.json({ error: `Could not reorder certifications: ${error.message}` }, { status: 400 });
		}
		return Response.json({ data: { reordered: true } });
	}
	const payload = body && toCertificationPayload(body);
	if (!id || !payload) return Response.json({ error: 'Certification ID or fields are invalid.' }, { status: 400 });

	if (payload.is_featured) {
		const limitError = await ensureFeaturedLimit(locals.supabase, 'certifications', id);
		if (limitError) return limitError;
	}

	const { data, error } = await locals.supabase.from('certifications').update(payload).eq('id', id).select('*').maybeSingle();
	if (error) return Response.json({ error: `Could not update certification: ${error.message}` }, { status: 400 });
	if (!data) return Response.json({ error: 'Certification not found.' }, { status: 404 });
	return Response.json({ data });
};

export const DELETE: APIRoute = async ({ locals, request }) => {
	const session = await requireAdminSession(locals.supabase);
	if (!session.authenticated) return session.response;

	const body = await readJsonObject(request);
	const id = body && requiredText(body.id);
	if (!id) return Response.json({ error: 'A certification ID is required.' }, { status: 400 });

	const { data, error } = await locals.supabase.from('certifications').delete().eq('id', id).select('id').maybeSingle();
	if (error) return Response.json({ error: `Could not delete certification: ${error.message}` }, { status: 400 });
	if (!data) return Response.json({ error: 'Certification not found.' }, { status: 404 });
	return Response.json({ data });
};

function toCertificationPayload(body: Record<string, unknown>): Omit<CertificationRow, 'id' | 'created_at' | 'updated_at'> | null {
	const titleEn = requiredText(body.title_en);
	const titleEs = requiredText(body.title_es);
	const issuer = requiredText(body.issuer);
	const issueDate = requiredText(body.issue_date);
	const expirationDate = optionalText(body.expiration_date);
	const credentialId = optionalText(body.credential_id);
	const credentialUrl = nullableUrl(body.credential_url);
	const imageUrl = storageUrl(body.image_url, 'portfolio-images');
	const pdfUrl = storageUrl(body.pdf_url, 'portfolio-pdfs');
	const displayOrder = requiredInteger(body.display_order);
	const isFeatured = body.is_featured === undefined ? false : body.is_featured;

	if (
		!titleEn ||
		!titleEs ||
		!issuer ||
		!issueDate ||
		Number.isNaN(Date.parse(`${issueDate}T00:00:00`)) ||
		expirationDate === undefined ||
		(expirationDate !== null && Number.isNaN(Date.parse(`${expirationDate}T00:00:00`))) ||
		credentialId === undefined ||
		credentialUrl === undefined ||
		imageUrl === undefined ||
		pdfUrl === undefined ||
		displayOrder === undefined ||
		typeof body.is_visible !== 'boolean' ||
		typeof isFeatured !== 'boolean'
	) {
		return null;
	}

	return {
		title_en: titleEn,
		title_es: titleEs,
		issuer,
		issue_date: issueDate,
		expiration_date: expirationDate,
		credential_id: credentialId,
		credential_url: credentialUrl,
		image_url: imageUrl,
		pdf_url: pdfUrl,
		is_visible: body.is_visible,
		is_featured: isFeatured,
		display_order: displayOrder,
	};
}
