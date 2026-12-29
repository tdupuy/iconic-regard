<!--
@component
A Svelte component to embed Cal.com scheduling links.
It wraps the Cal.com embed.js script and provides different embed types (inline, floating button).
It handles the initialization and API calls to the Cal.com script based on the provided props.

@param { 'inline' | 'floatingButton' | null } [embedType=null] - The type of Cal.com embed. Use 'inline' to embed directly in a div, 'floatingButton' for a popup button, or null for element-click (handled by CalLink.svelte).
@param { string } [namespace='15min'] - The namespace for the Cal.com embed instance. Useful if you have multiple embeds on the page.
@param { string } calLink - The Cal.com scheduling link (e.g., 'your-username/event-type'). Required for the embed to function.
@param { Record<string, any> } [config={ layout: 'month_view' }] - Configuration options for the Cal.com embed.
@param { Record<string, any> | null } [ui={ hideEventTypeDetails: false, layout: 'month_view' }] - UI customization options for the Cal.com embed.
@param { string } [origin='https://cal.com'] - The origin URL for the Cal.com embed.
@param { string } [class=''] - CSS class to apply to the container element (for inline type).
-->
<script lang="ts">
	import { initNamespace, callNamespaceMethod } from '$lib/services/cal.js';
	import { onMount } from 'svelte';
	import { Heart } from '@lucide/svelte';

	let {
		embedType = null as 'inline' | 'floatingButton' | null,
		namespace = '15min',
		calLink = '',
		config = { layout: 'month_view' },
		ui = { hideEventTypeDetails: false, layout: 'month_view' } as Record<string, any> | null,
		origin = 'https://cal.com',
		class: className = ''
	} = $props();

	let booked = $state(false);

	// Generate a unique ID for the inline container based on the namespace
	// This assumes namespaces are unique if multiple inline embeds are on the page.
	let divId: string = $derived(`cal-inline-container-${namespace}`);

	onMount(() => {
		// Initialize the namespace (idempotent thanks to changes in cal.js)
		initNamespace(namespace, { origin });

		if (embedType === 'inline') {
			// Ensure the div is actually in the DOM before trying to use it.
			// Svelte's rendering is synchronous with effect execution unless using $effect.pre or $effect.layout
			// For $effect, the DOM should be updated.
			// A small delay might be safer if Cal.com's script runs too quickly,
			// but ideally, its queuing handles elements not immediately present.
			// The selector method is generally more robust.
			callNamespaceMethod(namespace, 'inline', {
				elementOrSelector: `#${divId}`, // Use the selector string
				config,
				calLink
			});
		} else if (embedType === 'floatingButton') {
			callNamespaceMethod(namespace, 'floatingButton', { calLink, config });
		}

		// Configure UI (if ui prop is provided)
		// This will be called after 'inline' or 'floatingButton'
		if (ui) {
			callNamespaceMethod(namespace, 'ui', ui);
		}

		callNamespaceMethod(namespace, 'on', {
			action: 'bookingSuccessfulV2',
			callback: () => {
				callNamespaceMethod(namespace, 'closeModal');
				booked = true;
			}
		});
	});
</script>

{#if embedType === 'inline'}
	<div id={divId} class={className} style="width:100%;height:100%;overflow:scroll"></div>
{/if}
{#if booked}
	<div class="modal modal-open">
		<div class="modal-box max-w-sm text-center">
			<div class="bg-primary/10 mx-auto flex h-16 w-16 items-center justify-center rounded-full">
				<Heart class="text-primary h-7 w-7" />
			</div>
			<h3 class="font-title mt-4 text-3xl font-semibold">C’est réservé !</h3>
			<p class="mt-2 text-sm">Un e-mail avec tous les détails vient de vous être envoyé.</p>
			<button class="btn btn-primary mt-6" onclick={() => (booked = false)}>Fermer</button>
		</div>
	</div>
{/if}
