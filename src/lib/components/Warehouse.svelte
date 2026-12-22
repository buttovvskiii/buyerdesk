<script lang="ts">
	const id = $props.id();
</script>

<svg viewBox="0 0 104 82" fill="none" aria-hidden="true" stroke-linejoin="round">
	<defs>
		<linearGradient id="{id}-roof" x2=".3" y2="1">
			<stop stop-color="#ffeb70" />
			<stop offset=".42" stop-color="#ffce30" />
			<stop offset="1" stop-color="#ffab17" />
		</linearGradient>
		<linearGradient id="{id}-side" x2="1" y2=".4">
			<stop stop-color="#eceef2" />
			<stop offset="1" stop-color="#c4cad2" />
		</linearGradient>
		<linearGradient id="{id}-door" x2=".24" y2="1">
			<stop stop-color="#e34c0d" />
			<stop offset=".32" stop-color="#ff7826" />
			<stop offset="1" stop-color="#ff5a12" />
		</linearGradient>
		<radialGradient id="{id}-shadow">
			<stop stop-color="#3c4760" stop-opacity=".26" />
			<stop offset="1" stop-color="#3c4760" stop-opacity="0" />
		</radialGradient>
		<clipPath id="{id}-opening">
			<rect x="10" y="6" width="34" height="26" rx=".75" />
		</clipPath>
		<g id="{id}-pipe">
			<circle r="6.6" fill="#ff8033" stroke="#ffb16c" stroke-width=".7" />
			<circle r="4.8" fill="#742c11" />
			<circle cx="-.6" cy=".6" r="4.1" fill="#2e2020" />
		</g>
	</defs>

	<ellipse cx="51" cy="62" rx="51" ry="20" fill="url(#{id}-shadow)" />
	<path d="M5 57 42 73 99 59v3L42 77 5 60Z" fill="#b4bac4" />
	<path d="M5 57 61 42 99 59 42 74Z" fill="#e5e8ec" />

	<g transform="matrix(1 .441 0 1 8 26)">
		<path d="M0 0h34v32H0Z" fill="url(#{id}-side)" />
		<path d="M0 0h34v6L0 4Z" fill="#384260" opacity=".12" />
		<path d="M0 29h34v3H0Z" fill="#929baa" />
		<path d="M7 4v25M17 4v25M27 4v25" stroke="white" opacity=".5" />
		<rect x="3.5" y="8" width="27" height="7" rx="1" fill="#515963" />
		<path d="M4 14l6-6h7l-6 6zm15 0 6-6h4l-6 6z" fill="#8795a7" />
		<path d="M12.5 8v7m9-7v7" stroke="#e6e9ee" stroke-width="1.8" />
	</g>

	<g transform="matrix(1 -.25 0 1 42 41)">
		<path d="M0 0 27-14 54 0v32H0Z" fill="#f6f7f9" />
		<path d="M0 0 27-14 54 0v5L27-9 0 5Z" fill="#e3e5ea" />
		<path d="M0 30h54v2H0Z" fill="#bac1ca" />
		<path
			transform="translate(22 -9) scale(.25)"
			fill="#fa5616"
			d="M13 2H39L32.5 12H19.5L9 28H22L28.5 18H40L27 38H1V23ZM27 15L20.5 25H14.5L21 15Z"
		/>
		<path d="M8 32V5q0-1 1-1h36q1 0 1 1v27Z" fill="#343942" />
		<g clip-path="url(#{id}-opening)">
			<use href="#{id}-pipe" x="27" y="13.5" />
			<use href="#{id}-pipe" x="20" y="25.5" />
			<use href="#{id}-pipe" x="34" y="25.5" />
			<g class="gate">
				<path d="M10 6h34v26H10Z" fill="url(#{id}-door)" />
				<path d="M10 11h34m-34 5h34m-34 5h34m-34 5h34" stroke="#bb3403" opacity=".45" />
				<path d="M10 12h34m-34 5h34m-34 5h34m-34 5h34" stroke="#ffbc6a" opacity=".55" />
				<rect x="22" y="28" width="10" height="2" rx="1" fill="#3b3835" />
			</g>
		</g>
	</g>

	<path d="M4 23.5 42 40.5v3.4L4 27Z" fill="#db7810" />
	<path d="M4 23.5 33 1.5 71 18.5 42 40.5Z" fill="url(#{id}-roof)" />
	<path d="M33 1.5 62 9.5 100 26.5 71 18.5Z" fill="#ffe571" />
	<path d="M42 40.5 71 18.5 100 26.5v3.4l-29-8-29 22Z" fill="#ffb61d" />
	<path d="m42 40.5 29-22 29 8" stroke="#fff09a" stroke-width="1.2" />
	<g transform="matrix(1 .447 0 1 4 23.5)" stroke-linecap="round">
		{#each [6, 12, 18, 24, 30, 36] as x}
			<path d="M{x} -1l27.5-33" stroke="#e67f09" opacity=".46" />
			<path d="M{x - 1} -1l27.5-33" stroke="#fff6ae" opacity=".72" />
		{/each}
	</g>
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	@media (prefers-reduced-motion: no-preference) {
		.gate {
			transition: transform var(--dur-slow) var(--ease-out);
		}
		:global(button:hover) .gate,
		:global(button:focus-visible) .gate {
			transform: translateY(-23px);
		}
	}
</style>
