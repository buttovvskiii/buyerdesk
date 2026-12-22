import type { Stage, Order, OrderItem } from './order';

export const steps = {
	received: {
		label: 'Принята',
		title: 'Заявка принята',
		note: 'Получили все 10 позиций. Проверим наличие и цены у поставщиков. Пока от вас ничего не требуется.'
	},
	matching: {
		label: 'Подбор',
		title: 'Подбираем товары',
		note: 'Пока от вас ничего не требуется.'
	},
	offered: {
		label: 'Предложение',
		title: 'Предложение готово',
		note: 'Сверьте 9 подобранных позиций со счётом.'
	},
	shipped: {
		label: 'Отгрузка',
		title: 'Заказ отгружен',
		note: 'Передали в доставку все 9 оплаченных позиций. При получении сверьте их со счётом.'
	}
} satisfies Record<Stage, { label: string; title: string; note: string }>;

export const payLabel = {
	unpaid: 'Не оплачен',
	paid: 'Оплачен',
	not_issued: 'Не выставлен'
} satisfies Record<Order['paymentStatus'], string>;

const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
export const price = (kopecks: number) =>
	numberFormat.format(kopecks / 100).replace(/^(\d)(\d{3})(?=,|$)/, '$1\u00a0$2') + '\u00a0₽';
export const shortETA = (eta: string) =>
	eta
		.replace(' рабочих дня после оплаты', ' раб. дня')
		.replace(' рабочих дней после оплаты', ' раб. дней')
		.replace('-', '–');
export const keepUnits = (s: string) => s.replace(/(\d) (мм|м)(?=\s|,|$)/gi, '$1\u00a0$2');

export type Filter = 'all' | 'matched' | 'other';
export type Sort = 0 | 1 | -1;

const normalize = (s: string) =>
	s
		.toLowerCase()
		.replace(/ё/g, 'е')
		.replace(/[×хx]/gi, 'x')
		.replace(/[.,\s\-/]/g, '');

export function selectItems(items: OrderItem[], filter: Filter, query: string, sort: Sort) {
	const term = normalize(query);
	const list = items.filter((row) => {
		if (filter === 'matched' && row.status !== 'matched') return false;
		if (filter === 'other' && row.status === 'matched') return false;
		return (
			!term ||
			[row.clientName, row.supplierName, row.supplierSku].some(
				(name) => name && normalize(name).includes(term)
			)
		);
	});
	if (sort !== 0)
		list.sort((a, b) => {
			// Pending and unavailable rows always follow the priced items.
			if (a.lineTotalKopecks === null) return b.lineTotalKopecks === null ? 0 : 1;
			if (b.lineTotalKopecks === null) return -1;
			return (a.lineTotalKopecks - b.lineTotalKopecks) * sort;
		});
	return list;
}

export type Panel = 'profile' | 'documents' | 'help' | 'orders' | 'item';
