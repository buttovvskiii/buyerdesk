import type { RequestHandler } from './$types';
import { api } from '#lib/server/api';

export const GET: RequestHandler = ({ request }) => api.handle(request);
