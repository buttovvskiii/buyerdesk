export const stages = ['received', 'matching', 'offered', 'shipped'] as const;
export type Stage = (typeof stages)[number];

export function isStage(value: unknown): value is Stage {
	return stages.some((stage) => stage === value);
}

// Missing stage selects the fixture. The API rejects malformed requests,
// while the demonstration page falls back to the original order.
export function readStage(params: Pick<URLSearchParams, 'getAll'>): Stage | undefined {
	const values = params.getAll('stage');
	if (!values.length) return 'matching';
	return values.length === 1 && isStage(values[0]) ? values[0] : undefined;
}

type RequestedItem = {
	id: number;
	clientName: string;
	quantity: number;
	unit: string;
};

export type OrderItem = RequestedItem &
	(
		| {
				status: 'matched';
				supplierName: string;
				supplierSku: string;
				unitPriceKopecks: number;
				lineTotalKopecks: number;
				shippingEta: string | null;
		  }
		| {
				status: 'pending' | 'unavailable';
				supplierName: null;
				supplierSku: null;
				unitPriceKopecks: null;
				lineTotalKopecks: null;
				shippingEta: null;
		  }
	);

export type Order = {
	number: string;
	stage: Stage;
	paymentStatus: 'unpaid' | 'paid' | 'not_issued';
	processedCount: number;
	totalCount: number;
	currency: 'RUB';
	totalKopecks: number;
	payer: {
		name: string;
		inn: string;
		kpp: string;
		address: string;
		email: string;
		isFictional: boolean;
		note: string;
	};
	invoice: {
		number: string;
		filename: string;
		url: string;
		isTraining: boolean;
		note: string;
	} | null;
	items: OrderItem[];
	processingNote: string;
};
