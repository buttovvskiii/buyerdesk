import { describe, expect, test } from 'bun:test';
import fixture from '../data/order.json';
import { isStage, readStage, stages, type Order } from '../src/lib/order';
import { api } from '../src/lib/server/api';
import { getOrder } from '../src/lib/server/order';

const path = '/api/orders/853933';
const request = (url: string) => api.handle(new Request('https://demo.test' + url));

describe('Параметр stage для страницы и API', () => {
	test.each([
		['', 'matching'],
		['stage=offered', 'offered'],
		['stage=shipped&stage=matching', undefined],
		['stage=', undefined],
		['stage=paid', undefined]
	] as const)('параметры %s', (query, expected) => {
		expect(readStage(new URLSearchParams(query))).toBe(expected);
	});
});

describe('Заявка 853933', () => {
	test('без stage возвращает исходные данные и сумму девяти оценённых строк', async () => {
		const response = await request(path);
		expect(response.status).toBe(200);
		const order: Order = await response.json();
		expect(order).toEqual(getOrder('matching'));
		expect(order.payer).toEqual(fixture.payer);
		expect<unknown[]>(order.items).toEqual(fixture.items);
		expect(order.paymentStatus).toBe('unpaid');
		expect(order.processedCount).toBe(9);
		expect(order.totalCount).toBe(10);
		expect(order.totalKopecks).toBe(13_178_600);
		expect(order.items[9]).toMatchObject({
			id: 10,
			status: 'pending',
			unitPriceKopecks: null,
			lineTotalKopecks: null
		});
	});

	test('данные совпадают с учебным CSV, включая пустые поля и запятые в названиях', async () => {
		const csv = await Bun.file('data/positions.csv').text();
		const [header, ...lines] = csv
			.replace(/^\uFEFF/, '')
			.trimEnd()
			.split(/\r?\n/);
		const keys = header.split(',');
		const toCell = (value: unknown) => {
			const s = String(value ?? '');
			return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
		};
		const rendered = getOrder('matching').items.map((item) => {
			const values: Record<string, unknown> = item;
			return keys.map((key) => toCell(values[key])).join(',');
		});
		expect(rendered).toEqual(lines);
	});

	test('принятая заявка ещё не содержит предложений, цен и счёта', () => {
		const order = getOrder('received');
		expect(order.invoice).toBeNull();
		expect(order.paymentStatus).toBe('not_issued');
		expect(order.processedCount).toBe(0);
		expect(order.items).toHaveLength(10);
		for (const row of order.items) {
			expect(row).toMatchObject({
				status: 'pending',
				supplierName: null,
				supplierSku: null,
				unitPriceKopecks: null,
				lineTotalKopecks: null,
				shippingEta: null
			});
		}
	});

	test('завершение подбора не меняет сумму счёта и не означает оплату', () => {
		for (const stage of ['offered', 'shipped'] as const) {
			const order = getOrder(stage);
			expect(order.items[9].status).toBe('unavailable');
			expect(order.processedCount).toBe(9);
			expect(order.totalKopecks).toBe(13_178_600);
			expect(order.paymentStatus).toBe(stage === 'offered' ? 'unpaid' : 'paid');
		}
	});

	test('каждый запрос изолирован и все суммы вычислены в целых копейках', async () => {
		await Promise.all(
			stages.map(async (stage) => {
				expect(isStage(stage)).toBe(true);
				const response = await request(path + '?stage=' + stage);
				const order: Order = await response.json();
				expect(order.stage).toBe(stage);
				let total = 0;
				for (const item of order.items) {
					if (item.status !== 'matched') continue;
					expect(Number.isSafeInteger(item.unitPriceKopecks)).toBe(true);
					const sum = item.quantity * item.unitPriceKopecks;
					expect(item.lineTotalKopecks).toBe(sum);
					total += sum;
				}
				expect(order.totalKopecks).toBe(total);
			})
		);
		expect<unknown[]>(getOrder('matching').items).toEqual(fixture.items);
	});
});

describe('HTTP API', () => {
	test.each([
		['/api/orders/999999', 404],
		['/api/orders/999999/invoice', 404],
		[path + '/unknown', 404],
		[path + '?stage=unknown', 400],
		[path + '?stage=', 400],
		[path + '?stage=shipped&stage=matching', 400],
		[path + '/invoice?stage=paid', 400],
		[path + '/invoice?stage=received', 409]
	] as const)('%s возвращает ошибку %d', async (url, status) => {
		const response = await request(url);
		expect(response.status).toBe(status);
		expect(response.headers.get('content-disposition')).toBeNull();
		expect(await response.json()).toHaveProperty('error');
	});

	test('PDF по ссылке из API байт в байт совпадает с учебным документом', async () => {
		const original = await Bun.file('data/invoice-demo.pdf').bytes();
		expect(new TextDecoder().decode(original.subarray(0, 5))).toBe('%PDF-');
		for (const stage of ['matching', 'offered', 'shipped'] as const) {
			const invoice = getOrder(stage).invoice!;
			const response = await request(invoice.url);
			expect(response.status).toBe(200);
			expect(response.headers.get('content-type')).toBe('application/pdf');
			expect(response.headers.get('content-disposition')).toBe('attachment; filename="invoice-demo.pdf"');
			expect(await response.bytes()).toEqual(original);
		}
	});
});
