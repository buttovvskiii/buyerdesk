<script lang="ts">
	import type { Stage, OrderItem } from '#lib/order';
	let { stage, drawing, items }: { stage: Stage; drawing?: number; items: OrderItem[] } = $props();

	// Keep the drawings mounted. A slow response cannot erase the visible one
	// or overwrite a selection made while that response was in flight.
	const layers = $state<Record<number, HTMLImageElement | undefined>>({});
	let displayed = $state<number>();
	$effect(() => {
		const id = drawing;
		if (id === undefined) {
			displayed = undefined;
			return;
		}
		const image = layers[id];
		if (!image) return;
		if (image.complete && image.naturalWidth) {
			displayed = id;
			return;
		}
		let cancelled = false;
		image
			.decode()
			.then(() => {
				if (!cancelled) displayed = id;
			})
			.catch(() => {
				if (!cancelled) displayed = undefined;
			});
		return () => {
			cancelled = true;
		};
	});
	// The seal and the two sections stay on one axis as the pointer moves.
	function explore(e: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (e.pointerType !== 'mouse' || drawing !== undefined) return;
		const { left, width } = e.currentTarget.getBoundingClientRect();
		const position = Math.max(0, Math.min(1, (e.clientX - left) / width));
		e.currentTarget.style.setProperty('--spread', 18 - 25 * position + 'px');
	}
	// Orthographic projection of a socket joint. Modules move along one shared pipe axis.
	const opening = { received: 1.35, matching: 1, offered: 0.46, shipped: 0 };
	const marks = Array.from({ length: 25 }, (_, i) => Math.PI * (i / 24 - 0.5));
</script>

<div
	class="assembly"
	style:--gap={opening[stage]}
	aria-hidden="true"
	onpointermove={explore}
	onpointerleave={(e) => e.currentTarget.style.removeProperty('--spread')}
>
	<svg class:faded={displayed !== undefined} viewBox="0 0 392 280" fill="none" stroke-linejoin="round">
		<defs>
			<linearGradient id="shell" x1="0" x2="0" y1="0" y2="1">
				<stop stop-color="#747578" /><stop offset=".08" stop-color="#b5b8c0" />
				<stop offset=".21" stop-color="#f2f4f8" /><stop offset=".29" stop-color="#dce0e4" />
				<stop offset=".52" stop-color="#95989e" /><stop offset=".77" stop-color="#4b4e56" />
				<stop offset=".90" stop-color="#393839" /><stop offset="1" stop-color="#838282" />
			</linearGradient>
			<linearGradient id="inside" x1=".3" x2=".72" y1="0" y2="1">
				<stop stop-color="#17171a" /><stop offset=".57" stop-color="#45474d" /><stop
					offset="1"
					stop-color="#adb0b1"
				/>
			</linearGradient>
			<linearGradient id="copper" x1="0" x2="0" y1="0" y2="1">
				<stop stop-color="#ff732e" /><stop offset=".18" stop-color="#ffbd73" /><stop
					offset=".44"
					stop-color="#ff6e29"
				/><stop offset=".78" stop-color="#e2480f" /><stop offset="1" stop-color="#9b3210" />
			</linearGradient>
			<linearGradient id="inner" x1=".25" x2=".8" y1="0" y2="1">
				<stop stop-color="#431e18" /><stop offset=".58" stop-color="#8c3818" /><stop
					offset="1"
					stop-color="#f56922"
				/>
			</linearGradient>
			<pattern
				id="hatch"
				width="2.9"
				height="3"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(20)"
			>
				<path d="M0 0V3" stroke="#ffffff" stroke-opacity=".5" stroke-width=".9" />
			</pattern>
			<g id="pipe" stroke="#282a3294" stroke-width=".85">
				<path d="M0-45H74a25 45 0 0 1 0 90H0a25 45 0 0 1 0-90Z" fill="url(#shell)" />
				<g stroke-width=".6" opacity=".29">
					<ellipse cx="74" rx="25" ry="45" stroke-dasharray="3 3" />
					<ellipse cx="74" rx="22.8" ry="41" stroke-dasharray="2 3" />
					{#each marks as rad}
						<path
							opacity={Math.abs(rad) > 0.84 ? 0.74 : 0.25}
							d="M{25 * Math.cos(rad)} {45 * Math.sin(rad)}h74"
						/>
					{/each}
					<path d="M0-41H74M0 41H74" stroke-dasharray="4 4" />
				</g>
				<path d="M12-45a25 45 0 0 1 0 90M15-45a25 45 0 0 1 0 90" />
				<ellipse rx="25" ry="45" fill="#eaedf2" /><ellipse rx="22.8" ry="41" fill="url(#inside)" />
				<ellipse rx="22.8" ry="41" stroke-width="1" />
				<ellipse rx="23.9" ry="42.9" stroke-width="1.8" stroke-dasharray=".65 2" />
				<path
					d="M-21-16Q-11-34 13-34M-21 16Q-11 34 13 34"
					stroke-width=".55"
					opacity=".45"
					stroke-dasharray="2 2"
				/>
			</g>
			<g id="seal" stroke="#ffac72" stroke-width="1">
				<path
					d="M0-49H7a27 49 0 0 1 0 98H0a27 49 0 0 1 0-98ZM0-43a24 43 0 1 0 .01 0"
					fill-rule="evenodd"
					fill="#713720"
				/>
				<ellipse rx="27" ry="49" />
				<ellipse rx="24" ry="43" stroke="#ff672b" />
				<ellipse rx="25.5" ry="46" stroke-width="2.2" stroke-dasharray=".5 2" />
			</g>
		</defs>
		<g stroke="#596a84" stroke-width=".86" opacity=".54">
			<path
				d="M54 48h89m-34-19v75m180 60v92m-102-30h172M29 179l345-176M-5 288l365-186"
				stroke-dasharray="4 4"
			/>
			<path d="M28 82h70l32 24" />
			<path d="M127 106h6m-3-3v6M104 48h10m-5-5v10m175 173h10m-5-5v10" stroke-width="1.6" />
		</g>
		<text class="measure" x="33" y="75">DN 110</text>
		<g class="parts" transform="translate(196 140) rotate(-27)">
			<path
				d="M-215 0H216"
				stroke="#516076"
				stroke-width=".8"
				stroke-dasharray="12 4 2 4"
				opacity=".66"
			/>
			<g class="back"><use href="#pipe" x="75" /></g>
			<g class="joint" stroke="#ffad77" stroke-width=".9">
				<path d="M-23-54H-7l3 4H46l4-4h14a30 54 0 0 1 0 108H50l-4-4H-4l-3 4H-23Z" fill="url(#copper)" />
				<g opacity=".62" stroke="#581d0a" stroke-width=".55">
					{#each marks as rad}
						<path
							opacity={rad > 0.44 ? 0.88 : 0.3}
							d="M{-4 + 28 * Math.cos(rad)} {50 * Math.sin(rad)}h50"
						/>
					{/each}
				</g>
				<path
					d="M50-54a30 54 0 0 1 0 108M46-50a28 50 0 0 1 0 100M-7-54a30 54 0 0 1 0 108M-4-50a28 50 0 0 1 0 100"
					stroke="#762c16"
					stroke-width="1.2"
				/>
				<path
					d="M-20-54a30 54 0 0 1 0 108M-11-54a30 54 0 0 1 0 108M53-54a30 54 0 0 1 0 108M61-54a30 54 0 0 1 0 108"
				/>
				<ellipse cx="-23" rx="30" ry="54" fill="#ff8846" stroke="#ffb883" />
				<ellipse cx="-23" rx="28" ry="51" fill="url(#hatch)" stroke="#bb4515" />
				<ellipse cx="-23" rx="26" ry="47" fill="url(#inner)" stroke="#ffb482" />
				<path d="M-47-16C-43-29-33-42-18-47M-47 16C-43 29-33 42-18 47" stroke="#ff9a57" opacity=".55" />
			</g>
			<g class="washer"><use href="#seal" x="-35" /></g>
			<g class="front"><use href="#pipe" x="-104" /></g>
			<path d="M-199 0H205" stroke="#fff" stroke-width=".65" stroke-dasharray="12 4 2 4" opacity=".42" />
		</g>
		<g class="leader" stroke="#925226" stroke-width="1.1">
			<circle cx="236" cy="141" r="3" fill="#fafcff" /><path d="M239 144l43 43h66" />
		</g>
		<text x="299" y="180">SN4</text>
	</svg>
	{#each items as item (item.id)}
		<img
			bind:this={layers[item.id]}
			alt=""
			src="./drawings/{item.id}.svg"
			class:visible={displayed === item.id}
			fetchpriority="low"
			width="392"
			height="248"
		/>
	{/each}
</div>

<style>
	.assembly {
		display: grid;
		place-items: center;
		position: relative;
		isolation: isolate;
		align-self: stretch;
		min-width: 0;
		--travel: 0px;
	}
	.assembly:before {
		content: '';
		position: absolute;
		inset: 0 -3% 0 -18%;
		pointer-events: none;
		background: radial-gradient(circle, #6f87a337 0.8px, transparent 1px) center / 18px 18px;
		mask-image: linear-gradient(90deg, transparent, #000 42%);
		z-index: -1;
	}
	.parts {
		filter: drop-shadow(1px 12px 9px #263f6633);
	}
	img {
		position: absolute;
		width: 96%;
		height: 92%;
		object-fit: contain;
		pointer-events: none;
	}
	img,
	svg {
		transition:
			opacity 265ms cubic-bezier(0.24, 0.48, 0.33, 1),
			transform 340ms cubic-bezier(0.22, 0.72, 0.26, 1);
	}
	img:not(.visible),
	svg.faded {
		opacity: 0;
		transform: translate3d(0, 3px, 0) scale(0.978);
	}
	img.visible,
	svg:not(.faded) {
		transition-timing-function: cubic-bezier(0.2, 0.7, 0.28, 1), var(--ease-out);
	}
	svg {
		position: absolute;
		width: 94%;
		height: 94%;
		overflow: visible;
	}
	text {
		font: 11px var(--mono);
		fill: #84401d;
		letter-spacing: 0.06em;
	}
	.measure {
		fill: #36435a;
		font-size: 11px;
	}
	.front,
	.washer,
	.back {
		transition: transform var(--dur-slow) var(--ease-out);
	}
	.front {
		transform: translateX(calc(-45px * var(--gap) - var(--travel)));
	}
	@starting-style {
		.assembly .front {
			transform: translateX(-76px);
		}
		.assembly .back {
			transform: translateX(42px);
		}
		.assembly .washer {
			transform: translateX(-47px);
		}
	}
	.washer {
		transform: translateX(calc(-27px * var(--gap) - var(--travel) / 2));
	}
	.back {
		transform: translateX(calc(21px * var(--gap) + var(--travel)));
	}
	@media (hover: hover) {
		.assembly:hover {
			--travel: var(--spread, 0px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.assembly:hover {
			--travel: 0px;
		}
	}
</style>
