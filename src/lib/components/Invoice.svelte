<script lang="ts">
	import { ExternalLink, Minus, Plus, Printer, FileWarning, LoaderCircle } from '@lucide/svelte';
	import { tick } from 'svelte';
	import type { Order } from '#lib/order';
	import { price, payLabel } from '#lib/view';
	import Download from './Download.svelte';
	let { order, invoice }: { order: Order; invoice: NonNullable<Order['invoice']> } = $props();
	let scale = $state(100);
	let viewer: HTMLDivElement;
	let previewStatus = $state<'loading' | 'ready' | 'error'>('loading');
	const file = $derived('/api/orders/' + order.number + '/invoice/');
	const params = $derived('?stage=' + order.stage);
	const standalone = import.meta.env.VITE_PAGES === '1';
	async function zoom(value: number) {
		// Keep the same line of the invoice in view when zooming.
		const top = viewer.scrollTop;
		const middle = viewer.scrollLeft + viewer.clientWidth / 2;
		const ratio = value / scale;
		scale = value;
		await tick();
		if (viewer) viewer.scrollTo({ top: top * ratio, left: middle * ratio - viewer.clientWidth / 2 });
	}
</script>

<section aria-label="Просмотр счёта">
	<div class="recap">
		<div><strong>{price(order.totalKopecks)}</strong><span> · {order.processedCount} позиций</span></div>
		<b class:paid={order.paymentStatus === 'paid'}>{payLabel[order.paymentStatus]}</b>
	</div>
	<p>
		{order.stage === 'shipped'
			? 'Счёт оплачен. В PDF указан статус на дату выставления.'
			: order.stage === 'offered'
				? 'Это исходный счёт. Тройник в сумму не входит.'
				: 'Счёт на подобранные товары. Тройник в сумму не входит.'}
	</p>
	<div class="paperbox">
		<div class="controls">
			<button
				class="icon"
				aria-label="Уменьшить"
				title="Уменьшить"
				disabled={scale <= 100 || previewStatus !== 'ready'}
				onclick={() => zoom(scale - 25)}
			>
				<Minus size={16} />
			</button>
			<button
				class="scale"
				title="По ширине"
				aria-label="По ширине"
				disabled={previewStatus !== 'ready'}
				onclick={() => zoom(100)}
			>
				{scale}%
			</button>
			<button
				class="icon"
				title="Увеличить"
				aria-label="Увеличить"
				disabled={scale >= 250 || previewStatus !== 'ready'}
				onclick={() => zoom(scale + 25)}
			>
				<Plus size={16} />
			</button>
			<a
				href={standalone ? invoice.url : file + 'inline' + params}
				target="_blank"
				rel="noopener"
				aria-label="Открыть оригинал PDF в новой вкладке"
				title="Открыть оригинал в новой вкладке"
			>
				PDF <ExternalLink size={16} />
			</a>
		</div>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users must be able to scroll and pan the enlarged page.) -->
		<div
			class="viewer"
			tabindex="0"
			role="region"
			aria-label="Учебный счёт, одна страница"
			bind:this={viewer}
		>
			{#if previewStatus === 'error'}
				<div class="notice" role="alert">
					<FileWarning size={23} />Предпросмотр недоступен. Откройте оригинал PDF.
				</div>
			{:else}
				{#if previewStatus === 'loading'}<div class="notice" role="status">
						<LoaderCircle size={19} class="spin" />Загружаем счёт…
					</div>{/if}
				<img
					src={standalone ? './invoice-preview.png' : file + 'preview' + params}
					alt={'Счёт № ' +
						invoice.number +
						' на ' +
						price(order.totalKopecks) +
						' для ' +
						order.payer.name}
					width="1654"
					height="2339"
					style:width={scale + '%'}
					class:ready={previewStatus === 'ready'}
					onload={() => (previewStatus = 'ready')}
					onerror={() => (previewStatus = 'error')}
				/>
			{/if}
		</div>
	</div>
	<div class="bottom">
		<small>{invoice.note}</small>
		<div class="actions">
			<Download {invoice} />
			<button
				class="print"
				onclick={() => window.print()}
				disabled={previewStatus !== 'ready'}
				aria-label="Распечатать счёт"
				title="Распечатать счёт"
			>
				<Printer size={19} /><span>Печать</span>
			</button>
		</div>
	</div>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		flex: 1;
		min-height: 0;
		--pad: 26px;
	}
	.recap {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 20px var(--pad) 0;
	}
	strong {
		font-family: var(--display);
		font-size: 26px;
		font-weight: 585;
		letter-spacing: -0.03em;
	}
	.recap span {
		margin-left: 4px;
	}
	.recap span,
	p,
	small {
		color: var(--muted);
		font-size: 14px;
		font-weight: 450;
	}
	b {
		font-size: 13px;
		color: #8b4304;
		background: #fff0da;
		border-radius: 20px;
		font-weight: 560;
		padding: 5px 11px;
	}
	b.paid {
		color: #145f36;
		background: #dcf3e8;
	}
	p {
		padding: 4px var(--pad) 17px;
	}
	.paperbox {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		border-block: 1px solid var(--border);
		background: #f0f1ed;
	}
	.controls {
		display: flex;
		align-items: center;
		padding: 0 10px;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}
	.icon,
	.scale {
		border-radius: 7px;
		color: var(--ink);
		height: 44px;
	}
	.scale {
		font: 500 13px var(--mono);
		min-width: 50px;
	}
	.scale:hover {
		background: #e6e7e0;
	}
	a {
		margin-left: auto;
		font: 500 13px var(--mono);
		display: flex;
		align-items: center;
		gap: 7px;
		min-height: 44px;
		padding-inline: 10px;
	}
	a:hover {
		color: var(--accent-ink);
	}
	.viewer {
		position: relative;
		flex: 1;
		overflow: auto;
		overscroll-behavior: contain;
		min-height: 0;
		padding: 16px var(--pad);
		scrollbar-color: #aaa #efefeb;
	}
	.viewer:focus-visible {
		outline: 2px solid var(--accent-ink);
		outline-offset: -3px;
	}
	.viewer img {
		display: block;
		height: auto;
		box-shadow:
			0 4px 20px #191f1915,
			0 0 0 1px #1e211913;
		opacity: 0;
		transition: opacity var(--dur-base) var(--ease-out);
	}
	.viewer img.ready {
		opacity: 1;
	}
	.notice {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		color: var(--muted);
		padding: 22px;
	}
	.bottom {
		padding: 12px var(--pad) calc(20px + env(safe-area-inset-bottom));
	}
	small {
		display: block;
		text-align: center;
		font-size: 12px;
		margin-bottom: 10px;
	}
	.actions {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 10px;
	}
	.print {
		display: flex;
		justify-content: center;
		gap: 9px;
		align-items: center;
		border: 1px solid var(--border);
		border-radius: 9px;
		padding-inline: 18px;
		font-size: 14px;
		font-weight: 560;
	}
	.print:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.print:not(:disabled):hover {
		background: var(--surface);
	}
	.actions :global(.feedback:not(.sr-only)) {
		grid-row: 2;
		grid-column: 1/-1;
	}
	@media (max-width: 600px) {
		section {
			--pad: 16px;
		}
		.recap {
			padding-top: 10px;
		}
		strong {
			font-size: 21px;
		}
		.recap span,
		p {
			font-size: 13px;
		}
		p {
			padding-bottom: 13px;
		}
		.viewer {
			padding: 12px;
		}
		.bottom {
			padding-top: 9px;
		}
		.print {
			padding-inline: 13px;
		}
		.print span {
			display: none;
		}
	}
	@media (max-height: 500px) {
		p,
		small,
		.recap {
			display: none;
		}
		.bottom {
			padding-block: 7px;
		}
	}
	@media print {
		.controls,
		p,
		.recap,
		.bottom {
			display: none;
		}
		section,
		.paperbox,
		.viewer {
			display: block;
			border: 0;
			background: none;
			overflow: visible;
			padding: 0;
			height: auto;
		}
		.viewer img {
			width: 100% !important;
			box-shadow: none;
			max-height: 99vh;
			object-fit: contain;
		}
	}
</style>
