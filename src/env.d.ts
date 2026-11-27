/// <reference types="astro/client" />

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './lib/supabase/database.types';

declare global {
	namespace App {
		interface Locals {
			supabase: SupabaseClient<Database>;
		}
	}
}

interface ImportMetaEnv {
	readonly SUPABASE_URL: string;
	readonly SUPABASE_PUBLISHABLE_KEY: string;
}

export {};
