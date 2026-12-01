import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import { defineMiddleware } from 'astro:middleware';
import type { Database } from './lib/supabase/database.types';

export const onRequest = defineMiddleware(async (context, next) => {
	const url = import.meta.env.SUPABASE_URL;
	const anonKey = import.meta.env.SUPABASE_PUBLISHABLE_KEY;
	const cacheHeaders: Record<string, string> = {};

	if (!url || !anonKey) {
		throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY before serving the app.');
	}

	context.locals.supabase = createServerClient<Database>(url, anonKey, {
		cookies: {
			getAll: () => {
				const cookieHeader = context.request.headers.get('cookie');
				return cookieHeader ? parseCookieHeader(cookieHeader) : [];
			},
			setAll: (cookiesToSet, headers) => {
				cookiesToSet.forEach(({ name, value, options }) => {
					context.cookies.set(name, value, options);
				});
				Object.assign(cacheHeaders, headers);
			},
		},
	});

	const response = await next();
	for (const [name, value] of Object.entries(cacheHeaders)) {
		response.headers.set(name, value);
	}
	if (context.url.pathname === '/admin' || context.url.pathname.startsWith('/api/admin/')) {
		response.headers.set('Cache-Control', 'private, no-store');
	}
	if (context.url.pathname === '/' || context.url.pathname === '/es' || context.url.pathname === '/es/') {
		response.headers.set('Cache-Control', 'private, no-store');
	}

	return response;
});
