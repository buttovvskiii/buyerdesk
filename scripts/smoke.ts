import assert from 'node:assert/strict';
import { stages, type Order } from '../src/lib/order';
import { steps } from '../src/lib/view';
import source from '../data/order.json';

const site = new URL(process.argv[2] ?? 'http://127.0.0.1:3000');
assert.ok(['http:', 'https:'].includes(site.protocol) && !site.username && !site.password);
const path = '/api/orders/' + source.number;
const pdf = await Bun.file('data/invoice-demo.pdf').bytes();

async function get(url: string, mime: string, status = 200) {
	const target = new URL(url, site);
	assert.equal(target.origin, site.origin);
	const response = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(15000) });
	assert.equal(response.status, status, url);
	assert.ok(response.headers.get('content-type')?.includes(mime), url);
	return response;
}
for (const stage of stages) {
	const query = stage === 'matching' ? '' : '?stage=' + stage;
	const html = await (await get('/' + query, 'text/html')).text();
	assert.ok(html.includes(steps[stage].title) && html.includes(source.number));
	const order = (await (await get(path + query, 'application/json')).json()) as Order;
	assert.equal(order.stage, stage);
	assert.equal(order.number, source.number);
	assert.deepEqual(order.payer, source.payer);
	assert.equal(order.items.length, 10);
	assert.equal(
		order.paymentStatus,
		stage === 'received' ? 'not_issued' : stage === 'shipped' ? 'paid' : 'unpaid'
	);
	assert.equal(order.processedCount, stage === 'received' ? 0 : 9);
	assert.equal(order.totalKopecks, stage === 'received' ? 0 : 13178600);
	if (stage === 'matching') assert.deepEqual(order.items, source.items);
	if (stage === 'received') {
		assert.equal(order.invoice, null);
		await (await get(path + '/invoice' + query, 'application/json', 409)).json();
	} else {
		assert.ok(order.invoice);
		const download = await get(order.invoice.url, 'application/pdf');
		assert.equal(download.headers.get('content-disposition'), 'attachment; filename="invoice-demo.pdf"');
		assert.ok(Buffer.from(await download.bytes()).equals(pdf), 'PDF отличается от оригинала');
	}
	console.log('✓', stage, order.processedCount, order.totalKopecks / 100, '₽');
}
const preview = await get(path + '/invoice/preview', 'image/png');
assert.ok(Buffer.from(await preview.bytes()).equals(await Bun.file('data/invoice-preview.png').bytes()));
const inline = await get(path + '/invoice/inline', 'application/pdf');
assert.match(inline.headers.get('content-disposition') ?? '', /^inline;/);
assert.ok(Buffer.from(await inline.bytes()).equals(pdf));
for (const [url, code] of [
	[path + '?stage=wrong', 400],
	[path + '?stage=received&stage=shipped', 400],
	['/api/orders/999999', 404]
] as const) {
	const error = await (await get(url, 'application/json', code)).json();
	assert.ok(error && typeof error === 'object' && 'error' in error);
}
for (const item of source.items) {
	for (const dir of ['drawings', 'products']) {
		const image = await (await get('/' + dir + '/' + item.id + '.svg', 'image/svg+xml')).text();
		assert.ok(image.includes('<title>' + item.clientName + '</title>'));
	}
}
console.log('✓', site.origin, 'HTML, API, 20 SVG, PDF, PNG, 400/404/409');
