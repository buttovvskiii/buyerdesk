import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-bun';
import { defineConfig } from 'vite';

import type { Adapter } from '@sveltejs/kit';
import { copyFileSync, writeFileSync } from 'node:fs';

// Publish only the client and the rendered demo. The API stays on the Bun host.
const pages: Adapter = {
	name: 'buyerdesk-pages',
	async adapt(builder) {
		const out = 'build-pages';
		builder.rimraf(out);
		builder.writeClient(out);
		builder.writePrerendered(out);
		for (const name of ['invoice-demo.pdf', 'invoice-preview.png']) {
			copyFileSync('data/' + name, out + '/' + name);
		}
		writeFileSync(out + '/.nojekyll', '');
	}
};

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
			paths: { base: process.env.VITE_PAGES === '1' ? '/buyerdesk' : '' },
			prerender: { crawl: false },
			adapter:
				process.env.VITE_PAGES === '1'
					? pages
					: adapter({ precompress: true, serverOptions: { maxRequestBodySize: 65536 } })
		})
	]
}));
