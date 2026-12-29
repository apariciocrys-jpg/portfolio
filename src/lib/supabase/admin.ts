import type { SupabaseClient, User } from '@supabase/supabase-js';
import { isAuthSessionMissingError } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { isInvalidAuthSessionError } from './session';

type AdminSessionResult =
	| { authenticated: true; user: User }
	| { authenticated: false; response: Response };

export async function requireAdminSession(
	supabase: SupabaseClient<Database>,
): Promise<AdminSessionResult> {
	const { data, error } = await supabase.auth.getUser();

	if (error && !isAuthSessionMissingError(error)) {
		if (isInvalidAuthSessionError(error)) {
			const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
			if (signOutError) {
				return {
					authenticated: false,
					response: Response.json({ error: 'Could not clear the invalid session.' }, { status: 500 }),
				};
			}
			return {
				authenticated: false,
				response: Response.json({ error: 'Authentication required.' }, { status: 401 }),
			};
		}
		return {
			authenticated: false,
			response: Response.json({ error: 'Could not verify the current session.' }, { status: 500 }),
		};
	}

	if (error || !data.user) {
		return {
			authenticated: false,
			response: Response.json({ error: 'Authentication required.' }, { status: 401 }),
		};
	}

	return { authenticated: true, user: data.user };
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
	try {
		const value: unknown = await request.json();
		return isRecord(value) ? value : null;
	} catch {
		return null;
	}
}

export function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isWebUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === 'https:' || url.protocol === 'http:';
	} catch {
		return false;
	}
}

export function nullableUrl(value: unknown): string | null | undefined {
	if (value === null) return null;
	if (typeof value !== 'string') return undefined;
	if (value === '') return null;
	return isWebUrl(value) ? value : undefined;
}

export function storageUrl(value: unknown, bucket: string): string | null | undefined {
	if (value === null || value === '') return null;
	if (typeof value !== 'string' || !import.meta.env.SUPABASE_URL) return undefined;

	try {
		const actual = new URL(value);
		const project = new URL(import.meta.env.SUPABASE_URL);
		const expectedPath = `/storage/v1/object/public/${bucket}/`;
		return actual.origin === project.origin && actual.pathname.startsWith(expectedPath) ? value : undefined;
	} catch {
		return undefined;
	}
}

export function storageUrlArray(value: unknown, bucket: string, maximum: number): string[] | undefined {
	if (!Array.isArray(value) || value.length > maximum) return undefined;
	const urls = value.map((item) => storageUrl(item, bucket));
	return urls.every((url): url is string => typeof url === 'string') && new Set(urls).size === urls.length
		? urls
		: undefined;
}

export function requiredText(value: unknown): string | undefined {
	return typeof value === 'string' ? value.trim() : undefined;
}

export function optionalText(value: unknown): string | null | undefined {
	if (value === null) return null;
	if (typeof value !== 'string') return undefined;
	return value.trim() || null;
}

export const MAX_FEATURED_ITEMS = 5;

export async function ensureFeaturedLimit(
	supabase: SupabaseClient<Database>,
	table: 'projects' | 'certifications',
	excludeId?: string,
): Promise<Response | null> {
	let query = supabase
		.from(table)
		.select('id', { count: 'exact', head: true })
		.eq('is_featured', true);
	if (excludeId) query = query.neq('id', excludeId);

	const { count, error } = await query;
	if (error) {
		return Response.json(
			{ error: `Could not verify featured ${table} limit: ${error.message}` },
			{ status: 400 },
		);
	}
	if ((count ?? 0) >= MAX_FEATURED_ITEMS) {
		return Response.json(
			{ error: `You can select up to ${MAX_FEATURED_ITEMS} featured ${table} for the home page.` },
			{ status: 400 },
		);
	}
	return null;
}

export function requiredInteger(value: unknown): number | undefined {
	const number = typeof value === 'number' ? value : Number(value);
	return Number.isSafeInteger(number) ? number : undefined;
}
