import source from '../../../data/order.json';
import type { Order, OrderItem, Stage } from '../order';

export const orderNumber = source.number;

const processingNotes: Record<Stage, string> = {
	received: 'Заявка принята. Начнём подбор товаров и уточним цены.',
	matching: 'Подбор продолжается. В сумму входят только позиции с ценой.',
	offered: 'Предложение готово. Недоступные товары в счёт не включены.',
	shipped: 'Товары из оплаченного счёта переданы в доставку.'
};

function unpriced(item: OrderItem, status: 'pending' | 'unavailable'): OrderItem {
	return {
		id: item.id,
		clientName: item.clientName,
		quantity: item.quantity,
		unit: item.unit,
		status,
		supplierName: null,
		supplierSku: null,
		unitPriceKopecks: null,
		lineTotalKopecks: null,
		shippingEta: null
	};
}

type SourceItem = (typeof source.items)[number];

// Validate the local fixture once, before serving any prices or invoices.
function validateItem(item: SourceItem): asserts item is SourceItem & OrderItem {
	if (
		!Number.isSafeInteger(item.id) ||
		item.id <= 0 ||
		!item.clientName.trim() ||
		!item.unit.trim() ||
		!Number.isSafeInteger(item.quantity) ||
		item.quantity <= 0
	) {
		throw new Error('Некорректная строка заявки');
	}

	const { status, supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta } = item;
	if (status === 'pending') {
		if (
			[supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks, shippingEta].every(
				(v) => v === null
			)
		) {
			return;
		}
	} else if (
		status === 'matched' &&
		supplierName?.trim() &&
		supplierSku?.trim() &&
		unitPriceKopecks !== null &&
		Number.isSafeInteger(unitPriceKopecks) &&
		unitPriceKopecks > 0 &&
		Number.isSafeInteger(lineTotalKopecks) &&
		item.quantity * unitPriceKopecks === lineTotalKopecks
	) {
		return;
	}
	throw new Error(`Некорректное предложение для позиции ${item.id}`);
}

function summarize(items: OrderItem[]) {
	const priced = items.filter((item) => item.status === 'matched');
	const totalKopecks = priced.reduce((sum, item) => sum + item.lineTotalKopecks, 0);
	return { totalCount: items.length, processedCount: priced.length, totalKopecks };
}

const initialItems = source.items.map((item) => {
	validateItem(item);
	return item;
});

const summary = summarize(initialItems);
if (
	source.currency !== 'RUB' ||
	source.paymentStatus !== 'unpaid' ||
	!source.invoice.isTraining ||
	!source.payer.isFictional ||
	new Set(initialItems.map((item) => item.id)).size !== source.totalCount ||
	summary.processedCount !== source.processedCount ||
	summary.totalCount !== source.totalCount ||
	!Number.isSafeInteger(summary.totalKopecks) ||
	summary.totalKopecks !== source.totalKopecks
) {
	throw new Error('Проверьте учебные данные и итог заявки');
}

// Each demo stage is a new snapshot. Browsing it cannot change another visitor's order.
export function getOrder(stage: Stage): Order {
	const items = initialItems.map((item) => {
		if (stage === 'received') return unpriced(item, 'pending');
		if (stage !== 'matching' && item.status === 'pending') return unpriced(item, 'unavailable');
		return { ...item };
	});

	return {
		number: orderNumber,
		stage,
		paymentStatus: stage === 'received' ? 'not_issued' : stage === 'shipped' ? 'paid' : 'unpaid',
		...summarize(items),
		currency: 'RUB',
		payer: { ...source.payer },
		invoice:
			stage === 'received'
				? null
				: {
						...source.invoice,
						url: `/api/orders/${orderNumber}/invoice?stage=${stage}`
					},
		items,
		processingNote: processingNotes[stage]
	};
}
