import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-bun';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
	// Keep the build self-contained. Vite merges this list with SvelteKit's own patterns.
	ssr: { noExternal: command === 'build' ? [/./] : [] },
	plugins: [
		sveltekit({
			csp: {
				directives: {
					'script-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['none'],
					'frame-ancestors': ['none']
				}
			},
			adapter: adapter({ precompress: true, serverOptions: { maxRequestBodySize: 65536 } })
		})
	]
}));
