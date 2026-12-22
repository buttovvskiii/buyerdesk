import type { PageServerLoad } from './$types';
import { readStage } from '#lib/order';
import { getOrder } from '#lib/server/order';

export const load: PageServerLoad = ({ url }) => {
	return { order: getOrder(readStage(url.searchParams) ?? 'matching') };
};
