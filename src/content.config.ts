import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
	schema: z.object({
		title: z.string(),
		summary: z.string(),
		tags: z.array(z.string()),
		coverImage: z.string().url(),
		youtubeId: z.string().optional(),
		repoUrl: z.string().url().optional(),
		liveUrl: z.string().url().optional(),
		featured: z.boolean().default(false),
		order: z.number(),
	}),
});

const profile = defineCollection({
	loader: glob({ pattern: '*.json', base: './src/content/profile' }),
	schema: z.object({
		name: z.string(),
		role: z.string(),
		bio: z.string(),
		location: z.string().optional(),
		email: z.string().email(),
		socials: z.array(z.object({ label: z.string(), url: z.string().url() })),
	}),
});

export const collections = { projects, profile };
