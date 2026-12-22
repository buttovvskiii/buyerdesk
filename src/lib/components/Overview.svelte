<script lang="ts">
	import { fade } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { Check, Clock3, CircleCheck, CircleDashed, ArrowDownRight, Eye } from '@lucide/svelte';
	import { stages, type Order, type OrderItem } from '#lib/order';
	import { keepUnits, payLabel, price, steps } from '#lib/view';
	import Download from './Download.svelte';
	import Assembly from './Assembly.svelte';
	let {
		order,
		viewPending,
		drawing,
		specialItem,
		openItem,
		previewInvoice
	}: {
		order: Order;
		viewPending: () => void;
		drawing?: number;
		specialItem?: OrderItem;
		openItem: (item: OrderItem) => void;
		previewInvoice: () => void;
	} = $props();
	let index = $derived(stages.indexOf(order.stage));
	let step = $derived(steps[order.stage]);
	let overview: HTMLElement;
	let height = $state(0);
	let dock = $state(0);
	let artHeight = $state(0);
	let artWidth = $state(0);
	let offset = $state(0);

	// Sticky positioning keeps the original space in the document. Follow the
	// visible part of the card with the same SVG, including on a reverse scroll.
	function measure() {
		offset = dock && overview ? Math.max(0, -overview.getBoundingClientRect().top) : 0;
	}
	$effect(() => {
		if (height && artHeight) measure();
	});
	const travel = $derived(Math.max(1, height - dock));
	const progress = $derived(Math.min(1, offset / travel));
	const compact = $derived(progress > 0.36);
	const artSize = $derived(Math.min(artHeight, (artWidth * 280) / 392));
	const scale = $derived(Math.min(1, dock / Math.max(1, artSize)));
	const item = $derived(order.items.find((row) => row.id === drawing));
</script>

<svelte:window onscroll={measure} />
<section
	class="overview"
	aria-label="Обработка и оплата"
	bind:this={overview}
	bind:clientHeight={height}
	class:compact
	style:--height={height + 'px'}
	style:--center={(offset - travel) / 2 + 'px'}
	style:--art-y={progress * (height - (artHeight + dock) / 2) + 'px'}
	style:--scale={1 + progress * (scale - 1)}
>
	<div class="process">
		<div class="status" aria-live="polite" inert={compact}>
			<div class="eyebrow">Статус заявки</div>
			{#key order.stage}
				<div class="statusText">
					<h2>{step.title}</h2>
					<p>
						{#if specialItem && (order.stage === 'matching' || order.stage === 'offered')}
							{@const product = specialItem}
							{#if order.stage === 'matching'}Ждём цену на <button
									class="item-link"
									aria-haspopup="dialog"
									onclick={() => openItem(product)}
								>
									{product.clientName[0].toLowerCase() + product.clientName.slice(1)}
								</button>.{:else}<button
									class="item-link"
									aria-haspopup="dialog"
									onclick={() => openItem(product)}
								>
									{product.clientName}
								</button> недоступен.{/if}
						{/if}
						{step.note}
					</p>
				</div>
			{/key}
			<ol aria-label="Этапы обработки">
				{#each stages as id, i}
					<li
						class:past={i < index || order.stage === 'shipped'}
						class:now={i === index}
						aria-current={i === index ? 'step' : undefined}
					>
						<span class="track" aria-hidden="true"></span>
						<span class="label">
							{#if i < index || order.stage === 'shipped'}<Check size={14} strokeWidth={2.5} />{/if}
							<span class="sr-only">
								{i < index ? 'Пройдено. ' : i === index ? 'Текущий этап. ' : 'Дальше. '}
							</span>{steps[id].label}
						</span>
					</li>
				{/each}
			</ol>
		</div>
		<div class="art" bind:clientHeight={artHeight} bind:clientWidth={artWidth}>
			<Assembly stage={order.stage} items={order.items} {drawing} />
		</div>
	</div>
	<div class="summary" inert={compact}>
		{#key order.stage}
			<div class="headline">
				<h2>{order.stage === 'shipped' ? 'Сумма счёта' : 'Сумма заявки'}</h2>
				<span class="badge {order.paymentStatus}">
					{#if order.paymentStatus === 'paid'}<CircleCheck
							size={14}
						/>{:else if order.paymentStatus === 'not_issued'}<CircleDashed size={14} />{:else}<Clock3
							size={14}
						/>{/if}
					<span class="sr-only">Счёт </span>{payLabel[order.paymentStatus]}
				</span>
			</div>
			<strong>{order.processedCount ? price(order.totalKopecks) : '—'}</strong>
			<div class="breakdown">
				{#if order.stage === 'matching'}
					<div>
						За {order.processedCount} из {order.totalCount} позиций <span>·</span>
						<button onclick={viewPending}>
							{order.totalCount - order.processedCount} в подборе <ArrowDownRight size={15} />
						</button>
					</div>
					<p>Итог может измениться после подбора.</p>
				{:else if order.stage === 'received'}
					<p>Сумма и счёт появятся, когда поставщик подтвердит цены.</p>
				{:else}
					<p>
						За {order.processedCount} из {order.totalCount} позиций. Недоступный товар в счёт не входит.
					</p>
				{/if}
			</div>
			<div class="actions" class:paired={!!order.invoice}>
				<Download invoice={order.invoice} />
				{#if order.invoice}
					<button
						aria-label="Посмотреть счёт"
						aria-haspopup="dialog"
						title="Посмотреть счёт"
						class="preview"
						onclick={previewInvoice}
					>
						<Eye size={21} strokeWidth={1.85} />
					</button>
				{/if}
			</div>
		{/key}
	</div>
	<div class="dock" bind:clientHeight={dock} inert={!compact}>
		<div class="caption" aria-hidden="true">
			{#each [item] as current (current?.id)}
				<div
					class="description"
					in:fade={{ duration: prefersReducedMotion.current ? 0 : 195 }}
					out:fade={{ duration: prefersReducedMotion.current ? 0 : 120 }}
				>
					<div class="eyebrow">
						{current
							? 'Позиция № ' + current.id + ' · ' + current.quantity + ' ' + current.unit
							: 'Заявка № ' + order.number}
					</div>
					<b>{current ? keepUnits(current.clientName) : step.title}</b>
				</div>
			{/each}
		</div>
		<div class="amount">
			<div>
				<h2>{order.stage === 'shipped' ? 'Сумма счёта' : 'Сумма заявки'}</h2>
				<b>{order.processedCount ? price(order.totalKopecks) : '—'}</b>
			</div>
			{#if order.invoice}
				<button
					class="preview"
					aria-label="Посмотреть счёт"
					title="Посмотреть счёт"
					aria-haspopup="dialog"
					onclick={previewInvoice}
				>
					<Eye size={21} strokeWidth={1.85} />
				</button>
			{/if}
		</div>
	</div>
</section>

<style>
	.overview {
		--spacing: 16px;
		gap: var(--spacing);
		--copy-width: 56%;
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(340px, 30%);
		background: var(--surface);
		isolation: isolate;
		overflow: hidden;
	}
	.overview:before {
		content: '';
		position: absolute;
		inset: 0;
		grid-column: 2;
		border-radius: var(--panel-radius);
		background: white;
		z-index: -1;
	}
	.art {
		position: relative;
		min-width: 0;
		z-index: 2;
	}
	.art :global(.assembly) {
		position: absolute;
		inset: 0;
	}
	.dock {
		position: absolute;
		inset: auto 0 0;
		height: var(--dock-size);
		display: grid;
		grid-template-columns: inherit;
		column-gap: var(--spacing);
		align-items: center;
		opacity: 0;
		overflow: hidden;
	}
	.caption {
		display: grid;
		align-items: center;
		padding-left: clamp(22px, 2.65vw, 36px);
		height: 100%;

		grid-template-columns: var(--copy-width);
	}
	.description {
		grid-area: 1 / 1;
		min-width: 0;
	}
	.dock b {
		font-family: var(--display);
		display: block;
		margin-top: 7px;
		font-size: clamp(17px, 1.5vw, 22px);
		font-weight: 600;
		letter-spacing: -0.025em;
		line-height: 1.23;
		text-wrap: balance;
	}
	.amount {
		height: 100%;

		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 clamp(18px, 2.2vw, 32px);
	}
	.amount b {
		font-size: clamp(25px, 2.25vw, 32px);
		letter-spacing: -0.035em;
		font-weight: 570;
	}
	.amount .preview {
		width: 49px;
	}
	@media screen and (min-width: 651px) and (min-height: 480px) {
		.overview {
			position: sticky;
			top: calc(var(--dock-size) - var(--height));
			z-index: 4;
		}
		.art {
			transform: translate3d(0, var(--art-y), 0) scale(var(--scale));
		}
		.summary,
		.status,
		.dock {
			transition: opacity var(--dur-base) var(--ease-out);
		}
		.compact .summary,
		.compact .status {
			opacity: 0;
		}
		.dock {
			transform: translate3d(0, var(--center), 0);
		}
		.compact .dock {
			opacity: 1;
			transition-timing-function: ease-in-out;
		}
	}
	.process {
		position: relative;
		display: grid;
		grid-template-columns: var(--copy-width) 1fr;
		min-width: 0;
		background: var(--drawing-paper);
		border-radius: var(--panel-radius);
		overflow: clip;
	}
	.eyebrow,
	.amount h2,
	.summary h2 {
		font:
			490 15px/1.4 'Golos Text Variable',
			Arial,
			sans-serif;
		letter-spacing: -0.015em;
		color: var(--muted);
	}

	.status {
		position: relative;
		display: flex;
		flex-direction: column;
		padding: 30px 0 29px 34px;
		z-index: 1;
	}
	.statusText {
		flex: 1;
		animation: appear var(--dur-slow) var(--ease-out);
	}
	.status h2 {
		font-size: clamp(28px, 2.6vw, 36px);
		font-weight: 680;
		line-height: 1.16;
		letter-spacing: -0.043em;
		margin: 8px 0 12px;
	}
	.status p {
		color: #494b52;
		font-size: 15px;
		font-weight: 440;
		line-height: 1.55;
		max-width: 402px;
		text-wrap: pretty;
	}
	ol {
		list-style: none;
		display: grid;
		grid-template-columns: 1fr 1fr 1.18fr 1fr;
		gap: 6px;
		max-width: 444px;
		padding: 0;
		margin: 32px 0 0;
	}
	li {
		color: var(--muted);
		font-size: 13px;
		font-weight: 470;
		letter-spacing: -0.01em;
	}
	.label {
		display: flex;
		align-items: center;
		gap: 4px;
		white-space: nowrap;
	}
	.now,
	.past {
		color: var(--ink);
	}
	.now {
		font-weight: 600;
	}
	.track {
		display: block;
		position: relative;
		height: 5px;
		border-radius: 6px;
		overflow: hidden;
		background: #e4e7ec;
		margin-bottom: 9px;
	}
	.track:before {
		position: absolute;
		content: '';
		inset: 0;
		background: var(--ink);
		border-radius: inherit;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform var(--dur-slow) var(--ease-out);
	}
	.past .track:before,
	.now .track:before {
		transform: scaleX(1);
	}
	.now:not(.past) .track:before {
		background: #ed5811;
	}
	.summary {
		display: flex;
		flex-direction: column;
		position: relative;
		border-radius: var(--panel-radius);
		padding: 28px;
		background: white;
	}
	.headline .badge,
	.breakdown {
		animation: appear var(--dur-base) var(--ease-out);
	}
	.headline {
		display: flex;
		gap: 4px;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
	}
	strong {
		display: block;
		font-family: var(--display);
		font-size: clamp(35px, 3.15vw, 44px);
		font-weight: 590;
		letter-spacing: -0.04em;
		margin: 9px 0 6px;
		line-height: 1.15;
	}
	.breakdown {
		flex: 1;
		margin-bottom: 23px;
		font-size: 14px;
		color: var(--ink);
		line-height: 1.55;
		font-weight: 465;
	}
	.breakdown p {
		font-size: 13.5px;
		color: var(--muted);
		margin-top: 3px;
		text-wrap: pretty;
	}
	.actions {
		display: grid;
		gap: 9px;
	}
	.actions.paired {
		grid-template-columns: minmax(0, 1fr) 49px;
	}
	.actions :global(.feedback:not(.sr-only)) {
		grid-column: 1/-1;
		grid-row: 2;
	}
	.preview {
		color: var(--ink);
		background: var(--control);
		transition:
			background var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
		border-radius: 15px;
		display: grid;
		place-items: center;
		height: 49px;
	}
	.preview:hover,
	.preview:focus-visible {
		background: var(--control-hover);
	}
	.item-link {
		color: var(--ink);
		display: inline;
		line-height: inherit;
		text-decoration: underline;
		text-decoration-color: #9397a1;
		text-underline-offset: 3px;
		white-space: nowrap;
		position: relative;
	}
	.item-link:before {
		content: '';
		position: absolute;
		inset: -10px -2px;
	}
	.item-link:hover {
		color: var(--accent-ink);
		text-decoration-color: currentColor;
	}
	strong {
		animation: appear var(--dur-base) var(--ease-out);
	}
	.breakdown span {
		margin: 0 4px;
	}
	.breakdown button {
		display: inline-flex;
		position: relative;
		align-items: center;
		gap: 3px;
		color: var(--link);
		font-weight: 510;
	}
	.breakdown button:before {
		position: absolute;
		content: '';
		inset: -10px -5px;
	}
	.breakdown button:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	@media (max-width: 1180px) {
		.summary {
			padding: 25px 24px;
		}
		.status {
			padding: 27px 0 25px 28px;
		}
		.overview {
			grid-template-columns: minmax(0, 1fr) 320px;
			--copy-width: 59%;
		}
		.status p {
			font-size: 14px;
		}
		li {
			font-size: 12px;
		}
		.breakdown p {
			font-size: 13px;
		}
	}
	@media (max-width: 1100px) {
		.label :global(svg) {
			display: none;
		}
	}
	@media (max-width: 1000px) {
		.overview {
			grid-template-columns: minmax(0, 1fr) 300px;
			--copy-width: 67%;
		}
		.status {
			padding: 24px 0 24px 23px;
		}
		.summary {
			padding: 22px 18px;
		}
		.status h2 {
			font-size: 25px;
		}
		.status p {
			font-size: 13.5px;
		}
		li {
			font-size: 11px;
		}
		.eyebrow,
		.summary h2 {
			font-size: 14px;
		}
	}
	@media (max-width: 855px) {
		.overview:before {
			grid-column: 1;
			background: var(--drawing-paper);
			opacity: 0;
			transition: opacity var(--dur-base) var(--ease-out);
		}
		.overview.compact:before {
			opacity: 1;
		}
		.overview {
			grid-template-columns: 100%;
			--copy-width: 59%;
		}
		.amount {
			display: none;
		}
		.status h2 {
			font-size: 29px;
		}
		.status p {
			font-size: 14px;
		}
		.summary {
			padding: 19px 24px;
			display: grid;
			grid-template-columns: 1fr auto;
			align-items: center;
			gap: 0 12px;
		}
		.process {
			overflow: visible;
		}
		.overview {
			--spacing: 12px;
		}
		.art :global(.assembly) {
			overflow: hidden;
		}
		.headline {
			justify-content: flex-start;
			gap: 12px;
		}
		.summary strong {
			grid-column: 1;
			margin: 4px 0;
		}
		.breakdown {
			grid-column: 1;
			margin-bottom: 0;
		}
		.summary .actions {
			grid-column: 2;
			grid-row: 1/4;
			min-width: 235px;
		}
		.actions :global(.feedback:not(.sr-only)) {
			grid-column: 1/-1;
		}
	}
	@media (max-width: 650px) {
		.overview {
			--spacing: 12px;
		}
		.process {
			overflow: hidden;
			display: block;
		}
		.status {
			padding: 22px 20px;
		}
		.status h2 {
			font-size: clamp(21px, 5.6vw, 29px);
			margin: 11px 0 9px;
		}
		.statusText {
			width: 66%;
		}
		.status p {
			font-size: 13px;
			line-height: 1.5;
		}
		.eyebrow,
		.summary h2 {
			font-size: 13px;
		}
		.summary .actions {
			width: 100%;
			min-width: 0;
		}
		.art {
			pointer-events: none;
			position: absolute;
			right: 0;
			width: 37%;
			top: 0;
			height: 69%;
		}
		ol {
			max-width: none;
			width: 100%;
			gap: 5px;
			margin: 24px auto 0;
		}
		li {
			font-size: clamp(10.5px, 2.9vw, 12px);
			gap: 8px;
		}

		.track {
			height: 4px;
			margin-bottom: 6px;
		}
		.summary {
			display: flex;
			align-items: stretch;
			padding: 17px 20px 20px;
		}
		.headline {
			justify-content: space-between;
		}
		.summary strong {
			font-size: 33px;
			margin: 2px 0 5px;
		}
		.breakdown {
			margin-bottom: 15px;
			font-size: 13px;
		}
		.breakdown p {
			font-size: 12.5px;
			margin-top: 2px;
		}
	}
	@media (max-width: 389px) {
		.status {
			padding: 18px 14px;
		}
		.status h2 {
			font-size: 19px;
		}
		.statusText {
			width: 69%;
		}
		.status p {
			font-size: 12.5px;
		}
		ol {
			width: 100%;
		}
		.summary {
			padding: 14px;
		}
		.art {
			width: 33%;
			height: 76%;
		}
		li {
			font-size: 10px;
		}
	}
</style>
