<script lang="ts">
	import { Copy, Check } from '@lucide/svelte';
	import { onDestroy } from 'svelte';
	let { value, label }: { value: string; label: string } = $props();
	let state = $state('');
	let timer: ReturnType<typeof setTimeout>;
	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			state = 'Скопировано';
		} catch {
			state = 'Скопируйте вручную';
		}
		clearTimeout(timer);
		timer = setTimeout(() => (state = ''), 2000);
	}
	onDestroy(() => clearTimeout(timer));
</script>

<button class="copy" onclick={copy} aria-label={label} title={label}>
	{#if state === 'Скопировано'}<Check size={18} color="var(--accent-ink)" />{:else}<Copy size={17} />{/if}
	<span role="status">{state}</span>
</button>

<style>
	.copy {
		display: inline-grid;
		place-items: center;
		width: 32px;
		height: 32px;
		position: relative;
		vertical-align: middle;
		color: var(--muted);
		border-radius: 8px;
	}
	.copy:before {
		content: '';
		position: absolute;
		inset: -6px;
	}
	.copy:hover {
		color: var(--accent-ink);
		background: var(--tint);
	}
	.copy span:not(:empty) {
		position: absolute;
		right: -5px;
		bottom: 110%;
		border-radius: 8px;
		animation: appear var(--dur-fast) var(--ease-out);
		background: var(--ink);
		color: white;
		font-size: 12px;
		font-weight: 600;
		padding: 7px 11px;
		white-space: nowrap;
		z-index: 4;
	}
</style>
