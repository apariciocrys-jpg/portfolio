export type Locale = 'en' | 'es';

const ui = {
	en: {
		navProjects: 'Projects',
		navAbout: 'About',
		navContact: 'Contact',
		projectsHeading: 'Selected work',
		aboutHeading: 'A little about me',
		contactHeading: "Let's build something",
		viewCaseStudy: 'View details',
		liveDemo: 'Live demo',
		sourceCode: 'Source code',
		backToProjects: 'Back to projects',
		languageLabel: 'Language',
		switchLanguage: 'Español',
		themeLight: 'Light',
		themeDark: 'Dark',
		featuredLabel: 'Featured project',
		contactPrompt: 'Have a project in mind or want to say hello?',
		footerNote: 'Designed and built with care.',
		videoLabel: 'Project walkthrough',
		carouselLabel: 'Featured projects',
		carouselPrevious: 'Previous projects',
		carouselNext: 'Next projects',
	},
	es: {
		navProjects: 'Proyectos',
		navAbout: 'Sobre mí',
		navContact: 'Contacto',
		projectsHeading: 'Proyectos destacados',
		aboutHeading: 'Un poco sobre mí',
		contactHeading: 'Construyamos algo',
		viewCaseStudy: 'Ver detalles',
		liveDemo: 'Ver demo',
		sourceCode: 'Código fuente',
		backToProjects: 'Volver a proyectos',
		languageLabel: 'Idioma',
		switchLanguage: 'English',
		themeLight: 'Claro',
		themeDark: 'Oscuro',
		featuredLabel: 'Proyecto destacado',
		contactPrompt: '¿Tienes un proyecto en mente o quieres saludar?',
		footerNote: 'Diseñado y construido con dedicación.',
		videoLabel: 'Recorrido del proyecto',
		carouselLabel: 'Proyectos destacados',
		carouselPrevious: 'Proyectos anteriores',
		carouselNext: 'Proyectos siguientes',
	},
} satisfies Record<Locale, Record<string, string>>;

export type TranslationKey = keyof typeof ui.en;

export function useTranslations(lang: Locale) {
	return (key: TranslationKey): string => ui[lang][key] ?? ui.en[key] ?? key;
}
