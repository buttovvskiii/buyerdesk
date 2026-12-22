<script lang="ts">
	import { flushSync } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import {
		Building2,
		ChevronRight,
		ChevronLeft,
		CircleHelp,
		CircleSlash,
		Clock3,
		FileText,
		Inbox,
		Info,
		Package,
		X
	} from '@lucide/svelte';
	import type { Order, OrderItem } from '#lib/order';
	import { steps, price, keepUnits, type Panel } from '#lib/view';
	import Copy from './Copy.svelte';
	import Invoice from './Invoice.svelte';

	let { order }: { order: Order } = $props();
	let panel = $state<Panel>('profile');
	let list = $state.raw<OrderItem[]>([]);
	let cursor = $state(0);
	let direction = $state(1);
	let item = $derived(list[cursor]);
	let showInvoice = $derived(panel === 'documents' && order.invoice !== null);
	let showPosition = $derived(panel === 'item' && item !== undefined);

	function step(delta: -1 | 1) {
		const next = cursor + delta;
		if (closing || !list[next]) return;
		direction = delta;
		cursor = next;
		dialog.scrollTop = 0;
	}
	function navigate(e: KeyboardEvent) {
		if (
			!showPosition ||
			!dialog.open ||
			e.defaultPrevented ||
			e.altKey ||
			e.ctrlKey ||
			e.metaKey ||
			e.shiftKey
		)
			return;
		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			e.preventDefault();
			step(e.key === 'ArrowLeft' ? -1 : 1);
		}
	}
	let dialog: HTMLDialogElement;
	let heading: HTMLHeadingElement;
	let closing = $state(false);
	let opening = $state(0);

	const labels = {
		profile: 'Реквизиты',
		orders: 'Мои заявки',
		item: 'Позиция заявки',
		documents: 'Документы',
		help: 'Помощь'
	};
	const icons = {
		profile: Building2,
		orders: Inbox,
		item: Package,
		documents: FileText,
		help: CircleHelp
	};
	const Icon = $derived(icons[panel]);
	const payer = $derived(order.payer);

	export function open(view: Panel, row?: OrderItem, visible: OrderItem[] = []) {
		opening++;
		// showModal moves focus synchronously. Assistive technology must see the new title.
		flushSync(() => {
			panel = view;
			list = visible;
			direction = 1;
			cursor = visible.findIndex((position) => position.id === row?.id);
			closing = false;
		});
		if (!dialog.open) dialog.showModal();
		dialog.scrollTop = 0;
		heading.focus({ preventScroll: true });
	}

	async function dismiss() {
		if (closing || !dialog.open) return false;
		const layer = dialog;
		const current = opening;
		// Keep native modality, scroll lock and the invoice's layout until the slide ends.
		flushSync(() => {
			closing = true;
		});
		await Promise.allSettled(layer.getAnimations().map((animation) => animation.finished));
		if (opening !== current || !layer.isConnected || !layer.open) return false;
		layer.close();
		closing = false;
		return true;
	}

	function outside(event: MouseEvent) {
		if (event.target !== dialog) return;
		const r = dialog.getBoundingClientRect();
		if (
			event.clientX < r.left ||
			event.clientX > r.right ||
			event.clientY < r.top ||
			event.clientY > r.bottom
		) {
			void dismiss();
		}
	}
</script>

<svelte:window onkeydown={navigate} />
<dialog
	class:drawer={showPosition || showInvoice}
	class:invoice={showInvoice}
	bind:this={dialog}
	aria-labelledby="panel-title"
	class:closing
	onclick={outside}
	oncancel={(e) => {
		e.preventDefault();
		void dismiss();
	}}
>
	<div class="head">
		<span class="glyph"><Icon size={20} strokeWidth={1.85} /></span>
		<h2 tabindex="-1" id="panel-title" bind:this={heading}>
			{showInvoice
				? 'Счёт № ' + order.invoice?.number
				: showPosition
					? 'Позиция № ' + item.id
					: labels[panel]}
		</h2>
		{#if showPosition && list.length > 1}
			<div class="pager">
				<button
					aria-label="Предыдущая позиция"
					aria-keyshortcuts="ArrowLeft"
					title="Предыдущая позиция (←)"
					aria-disabled={cursor === 0}
					class="icon"
					onclick={() => step(-1)}
				>
					<ChevronLeft size={18} />
				</button>
				<span aria-live="polite" aria-atomic="true">{cursor + 1} / {list.length}</span>
				<button
					aria-label="Следующая позиция"
					aria-keyshortcuts="ArrowRight"
					title="Следующая позиция (→)"
					aria-disabled={cursor === list.length - 1}
					class="icon"
					onclick={() => step(1)}
				>
					<ChevronRight size={18} />
				</button>
			</div>
		{/if}
		<button type="button" class="icon" aria-label="Закрыть" onclick={() => void dismiss()}>
			<X size={20} />
		</button>
	</div>
	<div class="content" class:product={showPosition}>
		{#if panel === 'profile'}
			<h3 class="business">{payer.name}</h3>
			<p>Покупатель и плательщик</p>
			<dl>
				{#each [['ИНН', payer.inn], ['КПП', payer.kpp], ['Адрес', payer.address], ['Почта', payer.email]] as row}
					<div>
						<dt>{row[0]}</dt>
						<dd>
							{row[1]}
							<Copy value={row[1]} label={'Скопировать поле «' + row[0] + '»'} />
						</dd>
					</div>
				{/each}
			</dl>
			<p class="hint"><Info size={17} />{payer.note}</p>
		{:else if panel === 'documents'}
			{#if order.invoice}
				{#key opening}<Invoice {order} invoice={order.invoice} />{/key}
			{:else}
				<h3>Документов пока нет</h3>
				<p>Здесь появится PDF, как только поставщик выставит счёт.</p>
			{/if}
		{:else if panel === 'orders'}
			<button
				type="button"
				class="goto"
				onclick={async () => {
					if (await dismiss())
						window.scrollTo({ top: 0, behavior: prefersReducedMotion.current ? 'instant' : 'smooth' });
				}}
			>
				<span>
					<b>Заявка № {order.number}</b><small>
						{steps[order.stage].title}
					</small>
				</span>
				{#if order.processedCount}<b>{price(order.totalKopecks)}</b>{/if}
				<ChevronRight size={17} />
			</button>
		{:else if panel === 'help'}
			<h3>Как быстро найти товар?</h3>
			<p>
				Нажмите / для поиска по названию или артикулу. В карточке листайте товары стрелками ← и →. Для
				выхода нажмите Esc.
			</p>
			<h3>Как проходит подбор?</h3>
			<p>
				Для каждой строки ищем товар у поставщиков. Откройте позицию, чтобы сравнить оба названия и
				увидеть артикул, стоимость и срок отгрузки.
			</p>
			<h3>Почему сумма может измениться?</h3>
			<p>
				В расчёте участвуют только товары с подтверждённой ценой. Пока идёт подбор, счёт может охватывать
				лишь часть заявки. После подбора проверьте итоговый состав.
			</p>
			<h3>Когда отгрузят товары?</h3>
			<p>
				Срок для каждой позиции отсчитывается с момента оплаты. Скачивание счёта не меняет статус оплаты.
			</p>
			<p class="hint">
				<Info size={17} />Демонстрационный кабинет. Все данные учебные. Переводить деньги по счёту не
				нужно.
			</p>
		{:else if item}
			<div class="drawing">
				{#each [item] as current (current.id)}
					<img
						alt={'Схема товара «' + current.clientName + '»'}
						width="392"
						height="248"
						src="./drawings/{current.id}.svg"
						transition:fade={{ duration: prefersReducedMotion.current ? 0 : 260, easing: cubicOut }}
					/>
				{/each}
			</div>
			{#key item.id}
				<div class="item-body" style:--direction={direction}>
					<div class="item">
						<img width="80" height="80" src="./products/{item.id}.svg" alt="" />
						<div>
							<small>В вашей заявке</small>
							<h3>{keepUnits(item.clientName)}</h3>
						</div>
					</div>
					{#if item.status === 'matched'}
						<div class="offer">
							<small>Предложение поставщика</small>
							<h3>{keepUnits(item.supplierName)}</h3>
							<span>
								Арт. <code>{item.supplierSku}</code>
								<Copy value={item.supplierSku} label="Скопировать артикул" />
							</span>
						</div>
						<dl>
							<div>
								<dt>Количество</dt>
								<dd>{item.quantity} {item.unit}</dd>
							</div>
							<div>
								<dt>Цена за единицу</dt>
								<dd class="price">{price(item.unitPriceKopecks)}</dd>
							</div>
							<div>
								<dt>Отгрузка</dt>
								<dd>
									{order.stage === 'shipped'
										? 'Отгружено'
										: (item.shippingEta?.replace('-', '–') ?? 'Уточняем срок')}
								</dd>
							</div>
							<div class="final">
								<dt>Сумма</dt>
								<dd>{price(item.lineTotalKopecks)}</dd>
							</div>
						</dl>
					{:else}
						<dl>
							<div>
								<dt>Количество</dt>
								<dd>{item.quantity} {item.unit}</dd>
							</div>
						</dl>
						<div class="offer">
							<h3 class="status">
								{#if item.status === 'pending'}<Clock3 size={18} />Ещё подбираем товар
								{:else}<CircleSlash size={18} />Товар недоступен{/if}
							</h3>
							<p>
								{item.status === 'pending'
									? 'Ждём цену и срок отгрузки от поставщика. До этого позиция не входит в сумму заявки.'
									: 'Предложения от поставщиков не поступили. Эта позиция не включена в счёт.'}
							</p>
						</div>
					{/if}
				</div>
			{/key}
		{/if}
	</div>
</dialog>

<style>
	dialog {
		--closed-pose: translateY(10px) scale(0.98);
		--closed-opacity: 0;
		--enter: 280ms;
		--leave: 220ms;
		position: fixed;
		inset: 0;
		margin: auto;
		width: min(496px, calc(100% - 32px));
		padding: 0;
		overflow: auto;
		overscroll-behavior: contain;
		max-height: 90dvh;
		color: var(--ink);
		background: white;
		border: 1px solid var(--border);
		border-radius: var(--panel-radius);
		box-shadow:
			0 18px 64px #231b162b,
			0 2px 8px #231b160d;
		transform: var(--closed-pose);
		opacity: var(--closed-opacity);
		transition-property: opacity, transform;
		transition-duration: var(--leave);
		transition-timing-function: cubic-bezier(0.44, 0, 0.36, 1);
	}
	dialog.closing > * {
		pointer-events: none;
	}
	dialog[open]:not(.closing) {
		transform: none;
		opacity: 1;
		transition-duration: var(--enter);
		transition-timing-function: var(--ease-out);
	}

	dialog::backdrop {
		background: rgb(24 21 17 / 39%);
		backdrop-filter: blur(3px);
		opacity: 0;
		transition: opacity var(--leave, 220ms) cubic-bezier(0.44, 0, 0.36, 1);
	}
	dialog[open]:not(.closing)::backdrop {
		opacity: 1;
		transition-duration: var(--enter, 280ms);
		transition-timing-function: var(--ease-out, ease-out);
	}

	dialog.drawer {
		--closed-opacity: 1;
		--enter: 410ms;
		--leave: 320ms;
		--closed-pose: translate3d(calc(100% + 32px), 0, 0);
		width: min(500px, 100%);
		max-width: 100%;
		height: 100dvh;
		max-height: 100dvh;
		margin: 0 0 0 auto;
		border: 0;
		border-radius: 0;
		overflow-x: hidden;
	}
	dialog.drawer::backdrop {
		backdrop-filter: none;
		background: rgb(22 24 22/0.3);
	}
	dialog.invoice {
		width: min(780px, 100%);
		overflow: hidden;
	}
	dialog.invoice[open] {
		display: flex;
		flex-direction: column;
	}
	dialog.invoice .content {
		display: flex;
		flex-direction: column;
		min-height: 0;
		flex: 1;
		padding: 0;
	}
	.pager {
		display: flex;
		align-items: center;
		gap: 1px;
	}
	.pager span {
		font: 500 12px var(--mono);
		color: var(--muted);
		text-align: center;
		min-width: 45px;
	}
	.pager button[aria-disabled='true'] {
		opacity: 0.28;
		cursor: default;
		background: none;
	}
	.product {
		padding-top: 20px;
	}
	.item-body {
		animation: switchItem var(--dur-base) var(--ease-out);
	}
	@keyframes switchItem {
		from {
			opacity: 0.35;
			transform: translateX(calc(8px * var(--direction)));
		}
	}
	.drawing {
		height: clamp(175px, 28dvh, 290px);
		display: grid;
		place-items: center;
		overflow: hidden;
		background: linear-gradient(120deg, #f6f9fd, #e4eef9);
		border-radius: 17px;
		margin: 0 0 22px;
	}
	.drawing img {
		grid-area: 1 / 1;
		display: block;
		width: 94%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
	}
	code {
		font: 500 13px var(--mono);
		color: var(--ink);
	}
	@starting-style {
		dialog[open]:not(.closing) {
			transform: var(--closed-pose);
			opacity: var(--closed-opacity);
		}
		dialog[open]:not(.closing)::backdrop {
			opacity: 0;
		}
	}

	.head {
		display: flex;
		align-items: center;
		gap: 12px;
		border-bottom: 1px solid var(--border);
		padding: 12px 16px 12px 24px;
		position: sticky;
		top: 0;
		background: white;
		z-index: 5;
	}

	h2 {
		font-size: 19px;
		letter-spacing: -0.035em;
		font-weight: 640;
		outline: none;
		flex: 1;
	}

	.glyph {
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 12px;
		background: var(--control);
		color: var(--ink);
	}

	.icon {
		border-radius: 7px;
		transition:
			color var(--dur-fast),
			background-color var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
	}

	.icon:hover {
		color: var(--ink);
		background: var(--surface);
	}

	.content {
		padding: 24px 26px 26px;
	}

	h3 {
		font-size: 17px;
		font-weight: 615;
		line-height: 1.43;
		letter-spacing: -0.022em;
		overflow-wrap: anywhere;
	}

	p,
	small,
	.offer span {
		font-size: 14px;
		font-weight: 455;
		color: var(--muted);
		line-height: 1.6;
	}

	small {
		display: block;
		font-size: 13px;
		margin-bottom: 3px;
	}

	p {
		margin-top: 5px;
	}
	p + h3 {
		margin-top: 20px;
	}

	dl {
		margin: 18px 0 0;
	}

	dl div {
		border-top: 1px solid var(--border);
		padding: 11px 0;
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 15px;
		font-size: 14px;
	}

	dl:last-child > div:last-child {
		padding-bottom: 0;
	}
	dt {
		color: var(--muted);
		white-space: nowrap;
	}

	dd {
		font-weight: 585;
		margin: 0;
		text-align: right;
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
	}

	dd :global(.copy span:not(:empty)) {
		left: auto;
		right: 0;
		translate: none;
	}

	.goto b,
	.business,
	.price,
	.final dd {
		font-family: var(--display);
		font-weight: 585;
		letter-spacing: -0.018em;
	}
	.business {
		font-size: 20px;
	}
	.final {
		font-size: 19px;
	}
	.final dt {
		color: var(--ink);
		font-weight: 590;
	}

	.hint {
		display: flex;
		align-items: flex-start;
		gap: 9px;
		border-radius: 6px;
		background: var(--surface);
		padding: 12px 14px;
		font-size: 13px;
		margin-top: 12px;
	}

	.hint :global(svg) {
		margin-top: 2px;
	}
	.hint:not(:last-child) {
		margin-bottom: 18px;
	}

	.item,
	.goto {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	.goto {
		width: 100%;
		text-align: left;
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 14px;
		background: var(--surface);
		transition:
			background-color var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
	}

	.goto:hover {
		background: var(--tint);
	}
	.goto span {
		flex: 1;
	}
	.goto small {
		margin: 4px 0 0;
	}
	.goto :global(svg) {
		color: var(--accent-ink);
	}

	.item img {
		width: 64px;
		height: 64px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 5px;
		flex: none;
	}

	.offer {
		color: var(--ink);
		margin-top: 20px;
		padding: 13px 16px;
		border-radius: 16px;
		background: var(--tint);
	}

	.offer small {
		color: var(--accent-ink);
		font-weight: 650;
	}

	.status {
		display: flex;
		align-items: center;
		gap: 8px;
		color: var(--accent-ink);
	}

	@media (max-width: 600px) {
		.product {
			padding-top: 12px;
		}
		.drawing {
			height: clamp(145px, 23dvh, 225px);
			margin-bottom: 16px;
		}
		.drawer .glyph {
			display: none;
		}
		.drawer .head {
			gap: 3px;
			padding-inline: 15px 8px;
		}
		.drawer h2 {
			white-space: nowrap;
			font-size: clamp(15px, 4.2vw, 18px);
		}
		.pager span {
			font-size: 11px;
			min-width: 35px;
		}
		dialog,
		dialog.drawer {
			--closed-pose: translate3d(0, calc(100% + 32px), 0);
			--closed-opacity: 1;
			--enter: 410ms;
			--leave: 320ms;
			width: 100%;
			max-width: 100%;
			max-height: min(92dvh, 100dvh - env(safe-area-inset-top));
			margin: auto 0 0;
			border-width: 1px 0 0;
			border-radius: 22px 22px 0 0;
		}

		.content {
			padding: 20px 20px calc(24px + env(safe-area-inset-bottom));
		}
		.head {
			padding: 10px 12px 10px 20px;
			gap: 9px;
		}
		.goto {
			font-size: 13px;
			gap: 6px;
			padding: 12px;
		}
		.item {
			gap: 12px;
		}
		.item img {
			width: 62px;
			height: 62px;
		}
		h2 {
			font-size: 17px;
		}
		h3 {
			font-size: 16px;
		}
		dl div {
			font-size: 13px;
		}
	}

	@media print {
		:global(body:has(dialog.invoice[open])) {
			overflow: visible !important;
			background: white;
		}
		:global(body:has(dialog.invoice[open]) header),
		:global(body:has(dialog.invoice[open]) main),
		dialog.invoice .head {
			display: none !important;
		}
		dialog.invoice[open],
		dialog.invoice .content {
			display: block;
			position: static;
			padding: 0;
			margin: 0;
			inset: auto;
			width: 100%;
			overflow: visible;
			height: auto;
			max-height: none;
			box-shadow: none;
			transform: none;
			border: 0;
		}
		dialog.invoice::backdrop {
			display: none;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		dialog,
		dialog::backdrop {
			transition: none !important;
		}
	}
</style>
