<script lang="ts">
	import '#lib/fonts/fonts.css';
	import { readStage } from '#lib/order';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import '../style.css';
	import type { PageProps } from './$types';
	import { Files, CircleHelp, ChevronDown, ChevronRight } from '@lucide/svelte';
	import Copy from '#lib/components/Copy.svelte';
	import Details from '#lib/components/Details.svelte';
	import Overview from '#lib/components/Overview.svelte';
	import Products from '#lib/components/Products.svelte';
	import Warehouse from '#lib/components/Warehouse.svelte';
	import Scenario from '#lib/components/Scenario.svelte';
	let { data }: PageProps = $props();
	// A static host serves one HTML file for every query. Hydrate that file first.
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});
	const order = $derived.by(() => {
		if (!data.scenarios || !mounted) return data.order;
		const stage = readStage(page.url.searchParams);
		return data.scenarios.find((snapshot) => snapshot.stage === stage) ?? data.order;
	});
	let panel = $state<Details>();
	let products = $state<Products>();
	let drawing = $state<number>();
	const specialItem = $derived(order.items.find((item) => item.status !== 'matched'));
</script>

<svelte:head>
	<title>Заявка № {order.number} · Снабли</title>
	<meta
		name="description"
		content="Кабинет покупателя. Подбор товаров, сроки отгрузки и счёт по заявке."
	/>
</svelte:head>
<header>
	<div class="shell header-in">
		<button class="brand" aria-label="Снабли — мои заявки" onclick={() => panel?.open('orders')}>
			<img src="./logo.svg" alt="" width="37" height="37" />Снабли
		</button>
		<nav aria-label="Разделы кабинета">
			<button class="current" aria-current="page" onclick={() => panel?.open('orders')}>
				Мои заявки
			</button>
			<button title="Документы" onclick={() => panel?.open('documents')}>
				<Files size={21} />Документы
			</button>
		</nav>
		<div class="right">
			<button class="icon help" aria-label="Помощь" title="Помощь" onclick={() => panel?.open('help')}>
				<CircleHelp size={21} />
			</button>
			<span class="line"></span>
			<button
				class="profile"
				onclick={() => panel?.open('profile')}
				aria-label={'Реквизиты ' + order.payer.name}
			>
				<span class="avatar">УП</span><span class="company">{order.payer.name}</span><ChevronDown
					size={16}
				/>
			</button>
		</div>
	</div>
</header>
<main class="shell">
	<div class="heading">
		<div class="title">
			<h1>Заявка № {order.number}</h1>
			<Copy value={order.number} label="Скопировать номер заявки" />
		</div>
		<Scenario stage={order.stage} />
	</div>
	<Overview
		{order}
		{drawing}
		{specialItem}
		viewPending={() => products?.viewPending()}
		openItem={(item) => panel?.open('item', item, order.items)}
		previewInvoice={() => panel?.open('documents')}
	/>
	{#key order.stage}<Products
			{order}
			bind:this={products}
			highlight={(id) => (drawing = id)}
			open={(item, items) => panel?.open('item', item, items)}
		/>{/key}
	<button class="payer card" aria-haspopup="dialog" onclick={() => panel?.open('profile')}>
		<span class="payer-logo"><Warehouse /></span>
		<span><small>Покупатель и плательщик</small><b>{order.payer.name}</b></span>
		<span class="payer-field"><small>ИНН</small>{order.payer.inn}</span>
		<span class="payer-field"><small>КПП</small>{order.payer.kpp}</span>
		<span class="link">Реквизиты <ChevronRight size={16} /></span>
	</button>
	<footer>Демонстрационный кабинет <span>·</span> Данные и счёт учебные, оплачивать не нужно</footer>
</main>
{#key order.stage}<Details bind:this={panel} {order} />{/key}

<style>
	.payer,
	footer {
		transition:
			opacity var(--dur-base) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	main:has(:global(.products.switching)) :is(.payer, footer) {
		opacity: 0;
		transition: opacity var(--dur-fast) ease-in-out;
	}
	header {
		background: white;
	}
	.header-in,
	nav,
	nav button,
	.right,
	.profile,
	.brand,
	.heading,
	.title,
	.payer,
	.link {
		display: flex;
		align-items: center;
	}
	.header-in {
		height: 72px;
	}
	.brand {
		font-size: 27px;
		letter-spacing: -1.25px;
		font-weight: 760;
		gap: 9px;
		min-height: 44px;
	}
	nav {
		gap: 4px;
		margin-left: 42px;
	}
	nav button {
		padding: 0 17px;
		min-height: 40px;
		border-radius: 14px;
		font-size: 15px;
		font-weight: 520;
		letter-spacing: -0.018em;
		transition:
			background-color var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
	}
	nav :global(svg) {
		display: none;
	}
	nav .current,
	nav button:hover {
		background: var(--control);
	}
	.right {
		margin-left: auto;
		gap: 18px;
	}
	.line {
		height: 26px;
		width: 1px;
		background: var(--border);
	}
	.profile {
		font-family: var(--display);
		gap: 11px;
		min-height: 44px;
		font-size: 14px;
		font-weight: 585;
		letter-spacing: -0.01em;
	}
	.profile :global(svg) {
		color: var(--muted);
	}
	.profile:hover,
	.profile:hover :global(svg) {
		color: var(--accent-ink);
	}
	.avatar {
		border-radius: 50%;
		width: 37px;
		height: 37px;
		background: #e4edf9;
		color: #294367;
		display: grid;
		place-items: center;
		font-weight: 665;
		font-size: 13px;
	}
	.heading {
		justify-content: space-between;
		gap: 6px;
		margin: 28px 0 22px;
	}
	.title {
		gap: 10px;
		min-height: 44px;
	}
	h1 {
		font-size: clamp(30px, 2.8vw, 38px);
		font-weight: 665;
		line-height: 1.2;
		letter-spacing: -0.047em;
	}
	.payer {
		margin-top: 16px;
		padding: 18px 30px 18px 24px;
		gap: 22px;
		text-align: left;
		width: 100%;
		font-family: var(--display);
		font-weight: 515;
		font-variant-numeric: tabular-nums;
	}
	.payer b {
		display: block;
		font-size: 18px;
		letter-spacing: -0.023em;
		line-height: 1.3;
		font-weight: 585;
		font-variant-numeric: normal;
	}
	.payer-field {
		margin-left: clamp(10px, 4vw, 64px);
		letter-spacing: -0.01em;
	}
	.payer-logo {
		width: 94px;
		flex: none;
	}
	.payer small {
		font-family: 'Golos Text Variable', Arial, sans-serif;
		font-size: 13px;
		color: var(--muted);
		display: block;
		margin-bottom: 4px;
		letter-spacing: normal;
		font-weight: 425;
	}
	.link {
		margin-left: auto;
		background: var(--control);
		border-radius: 13px;
		min-height: 42px;
		padding-inline: 17px 12px;
		font-size: 14px;
		gap: 4px;
		font-weight: 610;
		transition: background-color var(--dur-fast);
	}
	.payer:is(:hover, :focus-visible) .link {
		background: var(--control-hover);
	}
	.link :global(svg) {
		transition: transform var(--dur-base) var(--ease-out);
	}
	.payer:hover .link :global(svg) {
		transform: translateX(2px);
	}
	.payer:active {
		transform: scale(0.994);
	}
	footer {
		padding: 29px 0 35px;
		color: var(--muted);
		font-size: 12px;
		text-align: center;
	}
	footer span {
		margin-inline: 4px;
	}
	@media (max-width: 990px) {
		.company {
			display: none;
		}
		nav {
			margin-left: 40px;
		}
		.header-in {
			height: 68px;
		}
		.heading {
			margin: 27px 0 20px;
		}
	}
	@media (max-width: 790px) {
		.right {
			gap: 6px;
		}
		.line {
			display: none;
		}
		.profile {
			gap: 4px;
		}
		nav {
			margin-left: 20px;
			gap: 0;
		}
		nav button {
			font-size: 13px;
			padding-inline: 12px;
		}
		.brand {
			font-size: 22px;
			gap: 5px;
		}
		.brand img {
			width: 32px;
			height: 32px;
		}
		.payer-field {
			display: none;
		}
		.payer {
			padding: 17px 20px;
			margin-top: 14px;
		}
	}
	@media (max-width: 640px) {
		.header-in {
			height: 62px;
		}
		nav {
			margin-left: auto;
			gap: 0;
		}
		nav :global(svg) {
			display: block;
		}
		nav .current {
			display: none;
		}
		nav button {
			height: 44px;
			width: 44px;
			padding: 0;
			font-size: 0;
			justify-content: center;
			gap: 0;
		}
		.right {
			margin-left: 0;
		}
		.profile {
			gap: 0;
			padding: 0 4px;
		}
		.profile :global(svg) {
			display: none;
		}
		.heading {
			margin: 18px 0 14px;
		}
		.title {
			gap: 2px;
		}
		h1 {
			font-size: clamp(21px, 5.8vw, 28px);
			letter-spacing: -0.052em;
		}
		.title :global(.copy svg) {
			width: 15px;
		}
		.payer {
			gap: 12px;
			padding: 16px;
		}
		.payer small {
			font-size: 12px;
		}
		.payer b {
			font-size: 15px;
		}
		.link,
		.payer:is(:hover, :focus-visible) .link {
			font-size: 0;
			padding: 0;
			background: none;
			color: var(--muted);
		}
		.payer-logo {
			width: 58px;
		}

		footer {
			max-width: 280px;
			margin: auto;
			line-height: 1.75;
		}
	}
	@media (max-width: 370px) {
		.payer {
			padding: 14px 12px;
			gap: 7px;
		}
		.payer-logo {
			width: 48px;
		}
		.payer b {
			font-size: 14px;
		}
		h1 {
			font-size: 18px;
		}
		.title {
			gap: 0;
		}
	}
</style>
