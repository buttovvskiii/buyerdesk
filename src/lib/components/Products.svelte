<script lang="ts">
	import {
		CornerDownRight,
		Search,
		X,
		ChevronRight,
		Clock3,
		CircleMinus,
		SearchX,
		Check,
		Truck,
		ArrowDownUp,
		ArrowUp,
		ArrowDown
	} from '@lucide/svelte';
	import type { Order, OrderItem } from '#lib/order';
	import { price, shortETA, keepUnits, selectItems, type Filter, type Sort } from '#lib/view';
	import { tick, onDestroy } from 'svelte';
	import { flip } from 'svelte/animate';
	import { crossfade } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	const [send, receive] = crossfade({
		duration: () => (prefersReducedMotion.current ? 0 : 240),
		easing: cubicOut
	});
	let results: HTMLDivElement;
	let shown = $state<Filter>('all');

	let {
		order,
		open,
		highlight
	}: {
		order: Order;
		open: (item: OrderItem, items: OrderItem[]) => void;
		highlight: (id?: number) => void;
	} = $props();
	let container: HTMLElement;
	let searchInput: HTMLInputElement;
	let filter = $state<Filter>('all');
	let switching = $derived(filter !== shown);
	let query = $state('');
	let sort = $state<Sort>(0);
	let other = $derived(
		order.stage === 'matching' || order.stage === 'received' ? 'В подборе' : 'Недоступно'
	);
	let tabs = $derived([
		['all', 'Все', order.totalCount],
		['matched', 'Подобраны', order.processedCount],
		['other', other, order.totalCount - order.processedCount]
	] as const);
	let result = $derived(selectItems(order.items, shown, query, sort));

	// Scrolling with Tab can move another row under a stationary mouse.
	// Only real pointer movement may take over a keyboard preview.
	let keyboardPreview = $state(false);
	function pointAt(e: PointerEvent, id: number) {
		if (e.pointerType !== 'mouse') return;
		if (e.type === 'pointerenter' && keyboardPreview) return;
		keyboardPreview = false;
		highlight(id);
	}
	function leaveList(e: FocusEvent & { currentTarget: HTMLUListElement }) {
		if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return;
		keyboardPreview = false;
		highlight();
	}
	onDestroy(() => highlight());

	function keyboard(e: KeyboardEvent) {
		if (
			e.defaultPrevented ||
			e.isComposing ||
			e.ctrlKey ||
			e.altKey ||
			e.metaKey ||
			document.querySelector('dialog[open]')
		)
			return;
		if (e.target === searchInput && e.key === 'Escape') {
			e.preventDefault();
			highlight();
			if (query) query = '';
			else searchInput.blur();
			return;
		}
		if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))
			return;
		if (e.key === '/' || (e.code === 'Slash' && !e.shiftKey)) {
			e.preventDefault();
			searchInput.focus({ preventScroll: true });
			searchInput.select();
			container.scrollIntoView({
				block: 'start',
				behavior: prefersReducedMotion.current ? 'instant' : 'smooth'
			});
		}
	}

	function toggleSort() {
		highlight();
		sort = sort === 0 ? -1 : sort === -1 ? 1 : 0;
	}
	const sortTitle = $derived(
		sort === 0
			? 'Сортировать по убыванию суммы'
			: sort === -1
				? 'Сортировать по возрастанию суммы'
				: 'Вернуть исходный порядок'
	);
	// Swap the entire result set while transparent. FLIP is reserved for reordering
	// within the same set, so the last row never travels over the other nine.
	async function changeFilter(next: Filter, resetSearch = false) {
		highlight();
		filter = next;
		const group = results;
		if (switching && !prefersReducedMotion.current) {
			await tick();
			await Promise.allSettled(group.getAnimations().map((animation) => animation.finished));
		}
		if (filter !== next || !group.isConnected) return;
		if (resetSearch) query = '';
		shown = next;
	}
	function clear() {
		sort = 0;
		void changeFilter('all', true);
	}
	export async function viewPending() {
		await changeFilter('other', true);
		if (!container?.isConnected || filter !== 'other') return;
		await tick();
		container.focus({ preventScroll: true });
		container.scrollIntoView({
			block: 'nearest',
			behavior: prefersReducedMotion.current ? 'instant' : 'smooth'
		});
	}
</script>

<svelte:window onkeydown={keyboard} />

<section
	class="card products"
	class:switching
	aria-labelledby="product-title"
	tabindex="-1"
	bind:this={container}
>
	<div class="tools">
		<h2 id="product-title">Позиции заявки</h2>
		<button class="mobile-sort" class:sorted={sort !== 0} aria-label={sortTitle} onclick={toggleSort}>
			{#if sort === 0}<ArrowDownUp size={14} />{:else if sort === -1}<ArrowDown
					size={15}
				/>{:else}<ArrowUp size={15} />{/if} Сумма
		</button>
		<div class="tabs" role="group" aria-label="Отбор по статусу">
			{#each tabs as option}
				<button
					aria-pressed={filter === option[0]}
					class:active={filter === option[0]}
					onclick={() => changeFilter(option[0])}
				>
					{option[1]} <span>{option[2]}</span>
					{#if filter === option[0]}<i
							aria-hidden="true"
							in:receive={{ key: 'current' }}
							out:send={{ key: 'current' }}
						></i>{/if}
				</button>
			{/each}
		</div>
		<div class="search">
			<Search size={17} /><input
				bind:this={searchInput}
				type="search"
				aria-label="Поиск по товарам и артикулам"
				placeholder="Поиск по товарам"
				aria-keyshortcuts="/"
				oninput={() => highlight()}
				bind:value={query}
			/>
			{#if query}<button
					class="clear"
					aria-label="Очистить поиск"
					onclick={() => {
						query = '';
						searchInput.focus();
					}}
				>
					<X size={16} />
				</button>{:else}<kbd aria-hidden="true">/</kbd>{/if}
		</div>
	</div>
	<div class="columns">
		<span class="description-label"><span aria-hidden="true">№</span>Товар в заявке / Предложение</span>
		<span>Кол-во</span>
		<span>Цена за ед.</span>
		<button
			class="sort"
			class:sorted={sort !== 0}
			title="Сортировать по сумме"
			aria-label={sortTitle}
			onclick={toggleSort}
		>
			<span>Сумма</span>{#if sort === 0}<ArrowDownUp size={13} />{:else if sort === -1}<ArrowDown
					size={14}
				/>{:else}<ArrowUp size={14} />{/if}
		</button>
		<span>Отгрузка</span>
	</div>
	<span class="sr-only" role="status">
		Найдено позиций — {result.length}. {sort === 0
			? 'В порядке заявки'
			: sort === 1
				? 'По возрастанию суммы'
				: 'По убыванию суммы'}
	</span>
	<div class="results" bind:this={results} inert={switching}>
		{#key shown + ':' + query}
			<ul
				class:keyboardPreview
				onpointerleave={() => {
					if (!keyboardPreview) highlight();
				}}
				onfocusout={leaveList}
			>
				{#each result as item (item.id)}
					<li animate:flip={{ duration: prefersReducedMotion.current ? 0 : 260, easing: cubicOut }}>
						<button
							class="row"
							onclick={() => {
								highlight();
								open(item, result);
							}}
							aria-haspopup="dialog"
							onpointerenter={(e) => pointAt(e, item.id)}
							onpointermove={(e) => {
								if (keyboardPreview) pointAt(e, item.id);
							}}
							onfocus={(e) => {
								if (!e.currentTarget.matches(':focus-visible')) return;
								keyboardPreview = true;
								highlight(item.id);
							}}
						>
							<span class="namecell">
								<span class="position" aria-hidden="true">{String(item.id).padStart(2, '0')}</span>
								<span class="image">
									<img src="./products/{item.id}.svg" alt="" width="60" height="60" />
								</span>
								<span class="names">
									<strong><span class="sr-only">В заявке. </span>{keepUnits(item.clientName)}</strong>
									{#if item.status === 'matched'}
										<span class="sub">
											<CornerDownRight size={15} /><span>
												<span class="sr-only">Предложение. </span>{keepUnits(item.supplierName)}
											</span>
										</span>
									{:else if item.status === 'pending'}
										<span class="sub wait"><Clock3 size={14} />Ожидает подбора</span>
									{:else}
										<span class="sub"><CircleMinus size={14} />Нет предложения</span>
									{/if}
								</span>
							</span>
							<span class="qty"><span class="sr-only">Количество </span>{item.quantity} {item.unit}</span>
							{#if item.status === 'matched'}
								<span class="unit">
									<span class="sr-only">Цена за единицу </span>{price(item.unitPriceKopecks)}
								</span>
								<strong class="total">
									<span class="sr-only">Сумма </span>{price(item.lineTotalKopecks)}
								</strong>
								<span class="ship">
									<span class="sr-only">Отгрузка </span>
									{#if order.stage === 'shipped'}<span class="shipped">
											<Check size={15} /> Отгружено
										</span>
									{:else if item.shippingEta}<Truck size={16} />{shortETA(item.shippingEta)}<small>
											после оплаты
										</small>
									{:else}Уточняем{/if}
								</span>
							{:else}
								<span class="unpriced">
									{item.status === 'pending' ? 'Цена уточняется' : 'Не входит в счёт'}
								</span>
								<span class="unknown">{item.status === 'pending' ? 'Срок уточняется' : '—'}</span>
							{/if}
							<span class="chev"><ChevronRight size={17} /></span>
						</button>
					</li>
				{/each}
			</ul>
		{/key}
		{#if !result.length}
			<div class="empty">
				<SearchX size={30} />
				<h3>{query ? 'Таких товаров нет' : 'Здесь пока нет товаров'}</h3>
				<p>
					{query
						? 'Проверьте название или артикул и выбранный фильтр.'
						: 'Попробуйте выбрать другой статус.'}
				</p>
				<button onclick={clear}>Показать все позиции</button>
			</div>
		{/if}
		{#if result.length > 0}
			<div class="totals">
				<span>Показано {result.length} из {order.totalCount}</span>
				{#if order.processedCount > 0}
					<span class="grand-total">Сумма по всей заявке <b>{price(order.totalKopecks)}</b></span>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	.results {
		transition:
			opacity var(--dur-base) var(--ease-out),
			transform var(--dur-slow) var(--ease-out);
	}
	.switching .results {
		opacity: 0;
		transform: translateY(4px);
		transition:
			opacity var(--dur-fast) ease-in-out,
			transform 0s var(--dur-fast);
	}
	@media (prefers-reduced-motion: reduce) {
		.switching .results {
			opacity: 1;
			transform: none;
		}
	}

	.products {
		--pad: 28px;
		--columns: minmax(0, 1fr) 9% 12% 12.5% 19% 18px;
		position: relative;
		overflow: clip;
		margin-top: 16px;
		scroll-margin: calc(var(--dock-size) + 20px) 0 20px;
		--column-height: 46px;
	}
	.products:focus {
		outline: none;
	}
	.tools :is(button, input) {
		scroll-margin-top: calc(var(--dock-size) + 16px);
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 28px;
		padding: 0 var(--pad);
		min-height: 84px;
	}
	h2 {
		font-size: 23px;
		line-height: 1.25;
		letter-spacing: -0.035em;
		font-weight: 665;
	}
	.tabs {
		display: flex;
		gap: 4px;
		align-items: center;
	}
	.tabs button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		position: relative;
		isolation: isolate;
		min-height: 38px;
		padding: 0 14px;
		border-radius: 13px;
		white-space: nowrap;
		font-size: 14px;
		color: var(--ink);
		font-weight: 490;
		letter-spacing: -0.015em;
		transition:
			color var(--dur-fast),
			background-color var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
	}
	.tabs button:before {
		content: '';
		position: absolute;
		inset: -4px 0;
	}
	.tabs span {
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.tabs button:not(.active):hover {
		background: var(--control);
	}
	.tabs .active {
		color: white;
	}
	.tabs .active span {
		color: #d1d2d6;
	}
	.tabs i {
		position: absolute;
		inset: 0;
		z-index: -1;
		background: var(--ink);
		border-radius: inherit;
	}
	.search {
		margin-left: auto;
		display: flex;
		align-items: center;
		position: relative;
		color: var(--muted);
		background: var(--control);
		border: 2px solid transparent;
		height: 44px;
		border-radius: 14px;
		transition:
			background-color var(--dur-fast),
			border-color var(--dur-fast);
		padding: 0 13px;
		flex: 0 1 306px;
		min-width: 160px;
		gap: 9px;
	}
	.search:hover {
		background: var(--control-hover);
	}
	.search:focus-within {
		border-color: var(--accent);
		background: white;
	}
	input {
		width: 100%;
		min-width: 0;
		flex: 1;
		border: 0;
		outline: none;
		background: none;
		font-size: 14px;
		letter-spacing: -0.01em;
		color: var(--ink);
		font-weight: 445;
		height: 100%;
		padding: 0;
	}
	input::placeholder {
		color: var(--muted);
	}
	input::-webkit-search-cancel-button {
		display: none;
	}
	.clear {
		display: grid;
		place-items: center;
		flex: none;
		height: 44px;
		width: 44px;
		margin-right: -12px;
	}
	.columns,
	.row {
		display: grid;
		grid-template-columns: var(--columns);
		align-items: center;
		padding: 0 var(--pad);
		text-align: left;
		width: 100%;
	}
	.columns {
		position: sticky;
		top: var(--dock-size);
		z-index: 3;
		height: var(--column-height);
		background: #fafafb;
		border-block: 1px solid var(--border);
		font-size: 13px;
		font-weight: 430;
		color: var(--muted);
	}
	.description-label {
		display: flex;
		align-items: center;
		gap: 14px;
	}
	.description-label span {
		margin-right: 76px;
	}
	.description-label span,
	.position {
		width: 20px;
		flex: none;
		color: var(--muted);
		font-size: 13px;
		font-weight: 420;
		font-variant-numeric: tabular-nums;
	}
	.mobile-sort {
		display: none;
	}
	.columns > span:nth-child(2),
	.columns > span:nth-child(3),
	.qty,
	.unit,
	.total,
	.unpriced {
		text-align: right;
	}
	.columns > span:last-child,
	.ship,
	.unknown {
		padding-left: clamp(24px, 4.1vw, 58px);
	}
	.row {
		scroll-margin-top: calc(var(--dock-size) + var(--column-height) + 12px);
	}
	.search kbd {
		display: grid;
		place-items: center;
		width: 21px;
		height: 22px;
		font: 500 12px var(--mono);
		border: 1px solid #d5d6da;
		border-radius: 6px;
		color: var(--muted);
	}
	.search:focus-within kbd {
		display: none;
	}
	.sort {
		justify-content: flex-end;
		display: flex;
		align-items: center;
		gap: 6px;
		height: 44px;
	}
	.sort:hover,
	.mobile-sort.sorted,
	.sorted {
		color: var(--accent-ink);
	}
	.sort :global(svg) {
		opacity: 0.8;
	}
	ul {
		position: relative;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li {
		border-top: 1px solid var(--border);
	}
	.row {
		min-height: 87px;
		padding-block: 13px;
		font-size: 14px;
		font-weight: 495;
		line-height: 1.4;
		position: relative;
		letter-spacing: -0.012em;
		transition: background-color var(--dur-fast) ease-out;
	}
	ul:where(:not(.keyboardPreview)) .row:hover {
		background: #f5f8fc;
	}
	.row:before {
		content: '';
		position: absolute;
		inset: 16px auto 16px 0;
		background: #f9692a;
		width: 3px;
		border-radius: 0 2px 2px 0;
		opacity: 0;
		transform: scaleY(0.3);
		transition:
			transform var(--dur-base) var(--ease-out),
			opacity var(--dur-fast);
	}
	ul:where(:not(.keyboardPreview)) .row:hover:before,
	.row:focus-visible:before {
		opacity: 1;
		transform: none;
	}
	.row:focus-visible {
		outline-offset: -3px;
	}
	.row:active {
		transform: none;
		background: #edf2f8;
	}
	.row strong {
		font-weight: 550;
	}
	.namecell {
		display: flex;
		align-items: center;
		gap: 14px;
		padding-right: 5%;
		min-width: 0;
	}
	.image {
		display: grid;
		place-items: center;
		flex: none;
		width: 62px;
		height: 62px;
	}
	.image img {
		width: 97%;
		height: auto;
		display: block;
		transition: transform var(--dur-base) var(--ease-out);
	}
	@media (hover: hover) {
		ul:where(:not(.keyboardPreview)) .row:hover img {
			transform: scale(1.09);
		}
		ul:where(:not(.keyboardPreview)) .row:hover .chev {
			color: var(--accent-ink);
			transform: translateX(2px);
		}
	}
	.names {
		min-width: 0;
		text-wrap: pretty;
		overflow-wrap: anywhere;
	}
	.names strong {
		font-size: 15px;
		font-weight: 580;
		display: block;
		line-height: 1.4;
		letter-spacing: -0.018em;
	}
	.sub {
		color: var(--muted);
		display: flex;
		align-items: flex-start;
		gap: 6px;
		margin-top: 5px;
		font-size: 13.5px;
		font-weight: 410;
		line-height: 1.42;
	}
	.sub :global(svg) {
		margin-top: 2px;
		color: #8a918c;
	}
	.wait,
	.wait :global(svg) {
		color: #9a6000;
	}
	.qty,
	.unit,
	.total {
		white-space: nowrap;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
		font-family: var(--display);
		letter-spacing: -0.015em;
		font-weight: 505;
	}
	.row .total {
		font-weight: 605;
	}
	.ship {
		font-weight: 450;
		line-height: 1.4;
	}
	.ship small {
		display: block;
		color: var(--muted);
		font-weight: 425;
		font-size: 13px;
		margin-top: 3px;
	}
	.ship :global(.lucide-truck) {
		display: none;
	}
	.shipped {
		display: flex;
		gap: 5px;
		align-items: center;
		color: #157553;
	}
	.chev {
		color: #888f89;
		display: grid;
		place-items: center;
		transition: transform var(--dur-fast) var(--ease-out);
	}
	.unpriced {
		grid-column: 3/5;
		color: var(--muted);
		font-weight: 550;
	}
	.unknown {
		color: var(--muted);
		font-size: 13px;
	}
	.totals {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 10px;
		padding: 20px var(--pad);
		font-size: 14px;
		color: var(--muted);
		border-top: 1px solid var(--border);
	}
	.grand-total {
		display: flex;
		align-items: baseline;
		margin-left: auto;
		gap: 18px;
		color: var(--ink);
	}
	.totals b {
		font-family: var(--display);
		font-size: 25px;
		line-height: 1.3;
		letter-spacing: -0.032em;
		font-weight: 585;
		white-space: nowrap;
	}
	.empty {
		padding: 50px 20px 42px;
		text-align: center;
		color: var(--muted);
	}
	.empty h3 {
		color: var(--ink);
		margin: 10px auto 4px;
		font-size: 18px;
	}
	.empty button {
		color: var(--accent-ink);
		font-weight: 675;
		margin-top: 8px;
		min-height: 44px;
	}
	@media (max-width: 1100px) {
		.search kbd {
			display: none;
		}
		.products {
			--pad: 21px;
			--columns: minmax(0, 1fr) 9% 12% 13% 19% 18px;
		}
		.tools {
			gap: 16px;
		}
		.namecell {
			gap: 12px;
			padding-right: 5%;
		}
		.search {
			flex-basis: 218px;
		}
		.tabs {
			gap: 1px;
		}
		.tabs button {
			padding-inline: 10px;
			font-size: 13px;
		}
		h2 {
			font-size: 21px;
		}
		.qty,
		.unit,
		.total,
		.names strong {
			font-size: 14px;
		}

		.sub {
			font-size: 13px;
		}
	}
	@media (max-width: 1100px) {
		.position,
		.description-label span {
			display: none;
		}
	}
	@media (max-width: 920px) {
		.tools {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			gap: 8px 12px;
			padding-block: 16px;
		}
		.search {
			grid-column: 2;
			grid-row: 1;
			width: 100%;
			max-width: 245px;
		}
		.tabs {
			grid-row: 2;
			grid-column: 1/-1;
			width: max-content;
		}
		.tabs button {
			min-height: 38px;
		}
		.image {
			width: 46px;
			height: 46px;
		}
		.row,
		.qty,
		.unit,
		.total,
		.ship {
			font-size: 13px;
		}
		.ship small {
			font-size: 12px;
		}
		.search kbd {
			display: none;
		}
		.namecell {
			gap: 9px;
		}
		.columns,
		.sort {
			font-size: 12px;
		}
	}
	@media (min-width: 601px) and (max-width: 790px) {
		.mobile-sort {
			grid-row: 2;
			grid-column: 2;
			justify-self: end;
			display: flex;
			align-items: center;
			gap: 5px;
			color: var(--muted);
			font-size: 13px;
			font-weight: 550;
			min-height: 44px;
		}
		.tabs {
			justify-self: start;
		}
	}
	@media (max-width: 790px) {
		.products {
			margin-top: 14px;
			--pad: 20px;
			--column-height: 0px;
		}
		.ship {
			padding-left: 0;
		}
		.unpriced,
		.unit {
			text-align: left;
		}
		.columns {
			display: none;
		}
		.tools {
			border-bottom: 1px solid var(--border);
			gap: 14px;
		}
		.row {
			grid-template-columns: auto 1fr auto;
			gap: 8px 0;
			padding-block: 18px;
			min-height: 0;
		}
		.namecell {
			grid-column: 1/-1;
			gap: 13px;
			padding: 0 15px 0 0;
			align-items: flex-start;
		}
		.image {
			width: 54px;
			height: 54px;
		}
		.names strong {
			font-size: 15px;
		}
		.chev {
			position: absolute;
			right: 13px;
			top: 21px;
		}
		.qty,
		.unpriced {
			margin-left: 67px;
		}
		.qty,
		.unit {
			font-size: 13px;
			color: var(--muted);
			font-weight: 550;
		}
		.unit:before {
			content: '×';
			margin-inline: 6px;
		}
		.total {
			font-size: 15px;
		}
		.ship {
			grid-column: 1/-1;
			margin-left: 67px;
			display: flex;
			align-items: center;
			gap: 4px;
			font-size: 12px;
			color: var(--muted);
			font-weight: 550;
		}
		.ship :global(.lucide-truck) {
			display: block;
			margin-right: 2px;
		}
		.ship small {
			margin: 0;
			font-weight: inherit;
			font-size: inherit;
		}
		.unpriced {
			grid-column: 2/-1;
			margin: 0 0 0 10px;
			font-size: 13px;
		}
		.unknown {
			display: none;
		}
	}
	@media (max-width: 600px) {
		.products {
			--pad: 17px;
		}
		.tools {
			display: flex;
			flex-wrap: wrap;
			padding: 18px var(--pad) 14px;
			gap: 10px;
		}
		.search kbd {
			display: none;
		}
		.mobile-sort {
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 5px;
			color: var(--muted);
			font-size: 12px;
			font-weight: 550;
			margin-left: auto;
			min-height: 44px;
			margin-block: -9px;
		}
		.tools h2 {
			font-size: 19px;
		}
		.tabs {
			order: 3;
			display: flex;
			justify-content: space-between;
			width: 100%;
			gap: 6px;
		}
		.tabs button {
			font-size: 13px;
			gap: 5px;
			padding-inline: 10px;
			min-height: 38px;
		}
		.tabs span {
			font-size: 11px;
		}
		.tabs button:before {
			inset: 0 -2px;
		}
		.search {
			min-width: 100%;
			flex-basis: 100%;
			height: 44px;
			max-width: none;
		}
		.search input {
			font-size: 16px;
		}
		.search input::placeholder {
			font-size: 14px;
		}
		.namecell {
			gap: 10px;
			padding-right: 11px;
		}
		.image {
			width: 44px;
			height: 44px;
		}
		.names strong {
			font-size: 14px;
		}
		.row {
			gap: 9px 0;
		}
		.sub {
			font-size: 12.5px;
			margin-top: 5px;
			gap: 4px;
		}
		.sub :global(svg) {
			width: 13px;
		}
		.qty,
		.ship {
			margin-left: 54px;
		}
		.total {
			font-size: 14px;
		}
		.chev {
			right: 9px;
			top: 20px;
		}
		.totals {
			flex-wrap: wrap;
			gap: 6px;
			padding: 16px;
			font-size: 13px;
		}
		.grand-total {
			width: 100%;
			justify-content: space-between;
			gap: 6px;
		}
		.totals b {
			font-size: 21px;
		}
	}
	@media (max-width: 374px) {
		.products {
			--pad: 12px;
		}
		.tabs button {
			padding-inline: 7px;
		}
		.tabs button,
		.tabs span {
			font-size: 11.5px;
		}
		.qty,
		.ship {
			margin-left: 0;
		}
		.image {
			width: 38px;
			height: 38px;
		}
		.qty,
		.unit {
			font-size: 12px;
		}
	}
</style>
