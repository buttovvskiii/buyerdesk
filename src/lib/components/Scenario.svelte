<script lang="ts">
	import { ChevronDown, SlidersHorizontal, Check } from '@lucide/svelte';
	import { stages, type Stage } from '#lib/order';
	import { steps } from '#lib/view';
	import { navigating } from '$app/state';
	let { stage }: { stage: Stage } = $props();
	let expanded = $state(false);
	let host: HTMLDivElement;
	let trigger: HTMLButtonElement;
	function outside(e: Event) {
		if (!host?.contains(e.target as Node)) expanded = false;
	}
	function escape(event: KeyboardEvent) {
		if (expanded && event.key === 'Escape') {
			expanded = false;
			trigger.focus();
		}
	}
</script>

<svelte:window onpointerdown={outside} onfocusin={outside} onkeydown={escape} />
<div class="scenario" bind:this={host}>
	<button
		class="trigger"
		bind:this={trigger}
		onclick={() => (expanded = !expanded)}
		aria-expanded={expanded}
		aria-controls="scenarios"
		aria-label="Демо-сценарий: {steps[stage].title}. Изменить"
	>
		<SlidersHorizontal size={16} /> <span>Демо<span class="wide">-сценарий</span></span><ChevronDown
			size={15}
			class={expanded ? 'flip' : ''}
		/>
	</button>
	<div class="popover" id="scenarios" inert={!expanded} aria-hidden={!expanded} class:expanded>
		<strong>Этап заявки</strong>
		{#each stages as step}
			<a
				href="?stage={step}"
				data-sveltekit-reset="false"
				aria-current={stage === step ? 'step' : undefined}
				onclick={() => {
					expanded = false;
					trigger.focus();
				}}
			>
				{steps[step].title}
				{#if stage === step}<Check size={18} />{/if}
			</a>
		{/each}
		<p>Переключение меняет только демо у вас на экране.</p>
	</div>
	{#if navigating.to}<span class="sr-only" role="status">Загружаем этап</span>{/if}
</div>

<style>
	.scenario {
		position: relative;
		z-index: 5;
	}
	.trigger {
		display: flex;
		align-items: center;
		gap: 9px;
		color: var(--ink);
		padding: 0 14px;
		min-height: 42px;
		position: relative;
		border-radius: 14px;
		background: white;
		box-shadow: var(--shadow);
		font-size: 14px;
		letter-spacing: -0.15px;
		font-weight: 510;
	}
	.trigger:before {
		content: '';
		position: absolute;
		inset: -2px 0;
	}
	.trigger:hover,
	.trigger[aria-expanded='true'] {
		background: var(--control-hover);
		color: var(--ink);
	}
	.trigger :global(svg:last-child) {
		transition: transform var(--dur-base) var(--ease-out);
		margin-left: 3px;
	}
	.trigger :global(.flip) {
		transform: rotate(180deg);
	}
	.popover {
		position: absolute;
		right: 0;
		top: calc(100% + 8px);
		width: min(300px, 90vw);
		background: white;
		border: 1px solid var(--border);
		border-radius: 18px;
		box-shadow:
			0 18px 65px #19285324,
			0 2px 8px #1c274810;
		padding: 9px;
		transform-origin: 84% 0;
		transform: translateY(-5px) scale(0.975);
		opacity: 0;
		pointer-events: none;
		visibility: hidden;
		transition:
			transform var(--dur-base) cubic-bezier(0.44, 0, 0.36, 1),
			opacity var(--dur-base),
			visibility 0s var(--dur-base);
	}
	.popover.expanded {
		visibility: visible;
		transform: none;
		opacity: 1;
		pointer-events: auto;
		transition:
			transform var(--dur-slow) var(--ease-out),
			opacity var(--dur-base);
	}
	strong {
		display: block;
		font-size: 13px;
		color: var(--muted);
		padding: 8px 12px;
	}
	a {
		display: flex;
		align-items: center;
		min-height: 46px;
		justify-content: space-between;
		border-radius: 7px;
		padding: 8px 12px;
		font-size: 14px;
		font-weight: 525;
	}
	a:hover {
		background: var(--surface);
	}
	a[aria-current] {
		color: var(--ink);
		background: var(--tint);
	}
	p {
		font-size: 12px;
		margin: 7px 10px 4px;
		padding-top: 10px;
		color: var(--muted);
		border-top: 1px solid var(--border);
	}
	@media (max-width: 640px) {
		.wide {
			display: none;
		}
		.trigger {
			font-size: 13px;
			padding: 0 10px;
			gap: 5px;
			min-height: 40px;
		}
		.trigger :global(svg:last-child) {
			margin-left: 0;
		}
	}
</style>
