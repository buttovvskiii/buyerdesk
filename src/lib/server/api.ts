import { Elysia } from 'elysia';
import { WebStandardAdapter } from 'elysia/adapter/web-standard';
import { readStage } from '../order';
import { getOrder, orderNumber } from './order';

function failure(status: number, error: string) {
	return Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function readOrder(number: string, request: Request) {
	if (number !== orderNumber) return failure(404, 'Заявка не найдена');

	const stage = readStage(new URL(request.url).searchParams);
	if (!stage) return failure(400, 'Некорректный этап заявки');

	return getOrder(stage);
}

async function invoice(number: string, request: Request, mode: 'download' | 'inline' | 'preview') {
	const order = readOrder(number, request);
	if (order instanceof Response) return order;
	if (!order.invoice) return failure(409, 'Счёт ещё не выставлен');

	// Both assets are bundled. No part of the file path comes from the request.
	const preview = mode === 'preview';
	const filename = preview ? 'invoice-preview.png' : order.invoice.filename;
	const file = Bun.file(`data/${filename}`);
	if (!(await file.exists()) || !file.size) return failure(503, 'Счёт временно недоступен');

	const disposition = mode === 'download' ? 'attachment' : 'inline';
	return new Response(file, {
		headers: {
			'Content-Type': preview ? 'image/png' : 'application/pdf',
			'Content-Disposition': `${disposition}; filename="${filename}"`,
			'Cache-Control': 'private, no-store',
			'X-Content-Type-Options': 'nosniff'
		}
	});
}

// SvelteKit owns the HTTP listener. Elysia handles the order endpoints as Fetch requests.
export const api = new Elysia({ adapter: WebStandardAdapter, prefix: '/api/orders' })
	.onError(({ code }) =>
		code === 'NOT_FOUND' ? failure(404, 'Ресурс не найден') : failure(500, 'Не удалось обработать запрос')
	)
	.get('/:number', ({ params, request }) => readOrder(params.number, request))
	.get('/:number/invoice', ({ params, request }) => invoice(params.number, request, 'download'))
	.get('/:number/invoice/inline', ({ params, request }) => invoice(params.number, request, 'inline'))
	.get('/:number/invoice/preview', ({ params, request }) => invoice(params.number, request, 'preview'));
