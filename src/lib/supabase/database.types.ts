export type SocialLink = {
	label: string;
	url: string;
};

export type ProfileRow = {
	id: number;
	name: string;
	role_en: string;
	role_es: string;
	hero_bio_en: string;
	hero_bio_es: string;
	about_en: string;
	about_es: string;
	hero_note_en: string;
	hero_note_es: string;
	location: string;
	email: string;
	avatar_url: string | null;
	resume_pdf_url: string | null;
	resume_pdf_es_url: string | null;
	socials: SocialLink[];
	updated_at: string;
};

export type ProjectRow = {
	id: string;
	slug: string;
	title_en: string;
	title_es: string;
	summary_en: string;
	summary_es: string;
	description_en: string;
	description_es: string;
	tags: string[];
	image_urls: string[];
	cover_image_url: string;
	video_url: string | null;
	pdf_url: string | null;
	repo_url: string | null;
	live_url: string | null;
	show_live_url: boolean;
	show_repo_url: boolean;
	show_pdf_url: boolean;
	is_visible: boolean;
	is_featured: boolean;
	display_order: number;
	created_at: string;
	updated_at: string;
};

export type CertificationRow = {
	id: string;
	title_en: string;
	title_es: string;
	issuer: string;
	issue_date: string;
	expiration_date: string | null;
	credential_id: string | null;
	credential_url: string | null;
	image_url: string | null;
	pdf_url: string | null;
	is_visible: boolean;
	is_featured: boolean;
	display_order: number;
	created_at: string;
	updated_at: string;
};

type ProfileInsert = Omit<ProfileRow, 'updated_at'> & { updated_at?: string };
type ProjectInsert = Omit<ProjectRow, 'id' | 'created_at' | 'updated_at'> & {
	id?: string;
	created_at?: string;
	updated_at?: string;
};
type CertificationInsert = Omit<CertificationRow, 'id' | 'created_at' | 'updated_at'> & {
	id?: string;
	created_at?: string;
	updated_at?: string;
};

export type Database = {
	__InternalSupabase: {
		PostgrestVersion: '14.0';
	};
	public: {
		Tables: {
			profile: {
				Row: ProfileRow;
				Insert: ProfileInsert;
				Update: Partial<ProfileInsert>;
				Relationships: [];
			};
			projects: {
				Row: ProjectRow;
				Insert: ProjectInsert;
				Update: Partial<ProjectInsert>;
				Relationships: [];
			};
			certifications: {
				Row: CertificationRow;
				Insert: CertificationInsert;
				Update: Partial<CertificationInsert>;
				Relationships: [];
			};
		};
		Views: { [_ in never]: never };
		Functions: { [_ in never]: never };
		Enums: { [_ in never]: never };
		CompositeTypes: { [_ in never]: never };
	};
};
