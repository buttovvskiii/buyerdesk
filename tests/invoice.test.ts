import { describe, expect, test } from 'bun:test';
import { api } from '../src/lib/server/api';

const path = '/api/orders/853933/invoice';
const request = (url: string) => api.handle(new Request('https://demo.test' + url));

test('при замене PDF нужно заново создать PNG и обновить обе контрольные суммы', async () => {
	const sha256 = async (name: string) =>
		new Bun.CryptoHasher('sha256').update(await Bun.file('data/' + name).bytes()).digest('hex');
	expect(await sha256('invoice-demo.pdf')).toBe(
		'2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd'
	);
	expect(await sha256('invoice-preview.png')).toBe(
		'00191cb44956da709fc81c3acd0c98ad9ad9f45807388b460a8ebd0dc3572f24'
	);
});

for (const [mode, filename, mime] of [
	['preview', 'invoice-preview.png', 'image/png'],
	['inline', 'invoice-demo.pdf', 'application/pdf']
] as const) {
	describe('Счёт /' + mode, () => {
		const url = path + '/' + mode;

		test('браузер получает исходный файл для показа без принудительного скачивания', async () => {
			const original = await Bun.file('data/' + filename).bytes();
			for (const query of ['', '?stage=matching', '?stage=offered', '?stage=shipped']) {
				const response = await request(url + query);
				expect(response.status).toBe(200);
				expect(response.headers.get('content-type')).toBe(mime);
				expect(response.headers.get('content-disposition')).toBe(`inline; filename="${filename}"`);
				expect(response.headers.get('x-content-type-options')).toBe('nosniff');
				expect(await response.bytes()).toEqual(original);
			}
		});

		test.each([
			[url.replace('853933', '999999'), 404],
			[url + '?stage=unknown', 400],
			[url + '?stage=received&stage=matching', 400],
			[url + '?stage=received', 409]
		] as const)('%s возвращает ошибку %d', async (target, status) => {
			const response = await request(target);
			expect(response.status).toBe(status);
			expect(response.headers.get('content-disposition')).toBeNull();
			expect(await response.json()).toHaveProperty('error');
		});
	});
}
