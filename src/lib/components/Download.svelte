<script lang="ts">
	import { Download, LoaderCircle, Check, RotateCw } from '@lucide/svelte';
	import type { Order } from '#lib/order';
	import { onDestroy } from 'svelte';
	let { invoice }: { invoice: Order['invoice'] } = $props();
	let status = $state<'idle' | 'loading' | 'done' | 'failed'>('idle');
	let timer: ReturnType<typeof setTimeout>;
	const abort = new AbortController();
	onDestroy(() => {
		clearTimeout(timer);
		abort.abort();
	});
	async function download(event: MouseEvent) {
		if (
			!invoice ||
			typeof AbortSignal.any !== 'function' ||
			typeof AbortSignal.timeout !== 'function' ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		)
			return;
		event.preventDefault();
		if (status === 'loading') return;
		const doc = invoice;
		clearTimeout(timer);
		status = 'loading';
		try {
			const res = await fetch(doc.url, {
				signal: AbortSignal.any([abort.signal, AbortSignal.timeout(15000)])
			});
			if (!res.ok || !res.headers.get('content-type')?.includes('application/pdf')) throw new Error();
			const blob = await res.blob();
			if ((await blob.slice(0, 5).text()) !== '%PDF-') throw new Error();
			const link = document.createElement('a');
			link.href = URL.createObjectURL(blob);
			link.download = doc.filename;
			document.body.append(link);
			link.click();
			link.remove();
			setTimeout(() => URL.revokeObjectURL(link.href), 30000);
			status = 'done';
			timer = setTimeout(() => (status = 'idle'), 2200);
		} catch {
			status = 'failed';
		}
	}
</script>

{#if invoice}
	<a
		class="action"
		href={invoice.url}
		download={invoice.filename}
		data-sveltekit-reload
		onclick={download}
		aria-busy={status === 'loading'}
	>
		{#if status === 'loading'}<LoaderCircle class="spin" size={19} /> Загружаем…
		{:else if status === 'done'}<Check size={20} /> Скачивание началось
		{:else if status === 'failed'}<RotateCw size={18} /> Повторить скачивание
		{:else}<Download size={19} strokeWidth={2.2} /> Скачать счёт <span>PDF</span>{/if}
	</a>
	<div aria-live="polite" class:sr-only={status !== 'failed'} class="feedback">
		{status === 'failed'
			? 'Не удалось загрузить счёт. Попробуйте ещё раз.'
			: status === 'done'
				? 'Скачивание началось'
				: ''}
	</div>
{:else}
	<button class="action" disabled><Download size={18} /> Счёт пока недоступен</button>
{/if}

<style>
	.action {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		font-size: 15px;
		font-weight: 590;
		letter-spacing: -0.15px;
		color: #1d160f;
		background: var(--accent);
		border: 0;
		border-radius: 15px;
		transition:
			background-color var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
		min-height: 49px;
		width: 100%;
		padding: 9px 10px;
	}
	@media (max-width: 1100px) {
		.action {
			font-size: 14px;
			gap: 7px;
		}
	}
	.action span {
		font-size: 12px;
		font-weight: 500;
		color: #654e00;
	}
	.action:hover {
		background: var(--accent-hover);
	}
	.action :global(svg:not(.spin)) {
		animation: appear var(--dur-base) var(--ease-out);
	}
	.action:hover :global(.lucide-download) {
		transform: translateY(2px);
	}
	.action :global(.lucide-download) {
		transition: transform var(--dur-base) var(--ease-out);
	}
	@media (prefers-reduced-motion: reduce) {
		.action:hover :global(.lucide-download) {
			transform: none;
		}
	}
	.action:disabled {
		background: var(--control);
		color: var(--muted);
		box-shadow: none;
		border-color: transparent;
		cursor: default;
	}
	.feedback {
		color: var(--error-color, #ad3611);
		margin-top: 6px;
		font-size: 13px;
	}
</style>
