import { describe, expect, test } from 'bun:test';
import { selectItems, price, shortETA, keepUnits } from '../src/lib/view';
import { getOrder } from '../src/lib/server/order';

describe('Каталог позиций', () => {
	const { items } = getOrder('matching');

	test('схема и миниатюра каждой строки соответствуют товару из исходной заявки', async () => {
		for (const item of items) {
			for (const folder of ['drawings', 'products']) {
				const svg = await Bun.file('static/' + folder + '/' + item.id + '.svg').text();
				expect(svg).toContain('<title>' + item.clientName + '</title>');
			}
		}
	});
	test('в карточке можно пролистать только отфильтрованные строки в порядке сортировки', () => {
		const selection = selectItems(items, 'matched', 'отвод', 1);
		expect(selection.map((item) => item.id)).toEqual([4, 3]);
		expect(selectItems(getOrder('offered').items, 'other', '', 0).map((row) => row.id)).toEqual([10]);
	});
	test('поиск по названию покупателя, предложению и артикулу', () => {
		for (const text of ['Ду110, 3 м', 'sinikon', '110х3.2', 'DEMO-001', 'demo 001']) {
			expect(selectItems(items, 'all', text, 0)).toEqual([items[0]]);
		}
	});
	test('фильтр и поиск учитываются одновременно', () => {
		expect(selectItems(items, 'matched', 'тройник', 0)).toEqual([items[4]]);
		expect(selectItems(items, 'other', 'тройник', 0)).toEqual([items[9]]);
		expect(selectItems(items, 'other', 'sinikon', 0)).toHaveLength(0);
		expect(selectItems(getOrder('received').items, 'other', '', 0)).toHaveLength(10);
	});
	test('сортировка оставляет строку без суммы последней и не меняет исходную заявку', () => {
		const asc = selectItems(items, 'all', '', 1);
		const desc = selectItems(items, 'all', '', -1);
		expect(asc[0].id).toBe(7);
		expect(desc[0].id).toBe(8);
		expect(asc.at(-1)?.id).toBe(10);
		expect(desc.at(-1)?.id).toBe(10);
		expect(items.map((i) => i.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
	});
	test('денежные суммы, сроки и единицы измерения', () => {
		expect(price(13178600)).toBe('131\u00a0786\u00a0₽');
		expect(price(203825)).toBe('2\u00a0038,25\u00a0₽');
		expect(keepUnits('3 м, 3000 мм')).toBe('3\u00a0м, 3000\u00a0мм');
		expect(shortETA('2-3 рабочих дня после оплаты')).toBe('2–3 раб. дня');
		expect(shortETA('5-7 рабочих дней после оплаты')).toBe('5–7 раб. дней');
	});
});
