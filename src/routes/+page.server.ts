import type { PageServerLoad } from './$types';
import { readStage, stages } from '#lib/order';
import { getOrder } from '#lib/server/order';

export const prerender = import.meta.env.VITE_PAGES === '1';
export const trailingSlash = 'always';

export const load = (({ url }) => {
	if (prerender) {
		const scenarios = stages.map((stage) => {
			const snapshot = getOrder(stage);
			if (snapshot.invoice) snapshot.invoice.url = './' + snapshot.invoice.filename;
			return snapshot;
		});
		return { order: scenarios.find((s) => s.stage === 'matching')!, scenarios };
	}
	return { order: getOrder(readStage(url.searchParams) ?? 'matching'), scenarios: null };
}) satisfies PageServerLoad;
