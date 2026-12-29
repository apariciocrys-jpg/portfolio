import { isAuthSessionMissingError } from '@supabase/supabase-js';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type AdminSessionResult =
	| { kind: 'authenticated'; user: User }
	| { kind: 'anonymous' }
	| { kind: 'invalid' }
	| { kind: 'error'; message: string };

export function isInvalidAuthSessionError(error: { name: string; message: string; status?: number; code?: string }): boolean {
	return (
		error.name === 'AuthInvalidJwtError' ||
		error.message === 'User from sub claim in JWT does not exist' ||
		error.code === 'user_not_found' ||
		(error.name === 'AuthApiError' && [400, 401, 403].includes(error.status ?? 0))
	);
}

export async function readAdminSession(supabase: SupabaseClient<Database>): Promise<AdminSessionResult> {
	const { data, error } = await supabase.auth.getUser();

	if (!error) return data.user ? { kind: 'authenticated', user: data.user } : { kind: 'anonymous' };
	if (isAuthSessionMissingError(error)) return { kind: 'anonymous' };
	if (!isInvalidAuthSessionError(error)) return { kind: 'error', message: error.message };

	const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
	if (signOutError) return { kind: 'error', message: `Could not clear invalid admin session: ${signOutError.message}` };

	return { kind: 'invalid' };
}
