<script lang="ts">
	import { CalendarCheck } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	const {
		bookedEmail,
		bookedName,
		bookedPhone,
		bookedAt,
		bookedEnd,
		bookedServiceSlug
	}: {
		bookedEmail: string;
		bookedName: string;
		bookedPhone: string;
		bookedAt: string;
		bookedEnd: string;
		bookedServiceSlug: string;
	} = $props();

	let remainingMinutes = $state<number>();

	onMount(async () => {
		const params = new URLSearchParams({ bookedEnd });
		const res = await fetch(`/api/remaining-minutes?${params}`);
		if (res.ok) remainingMinutes = await res.json();
	});

	let availableServices = $derived.by(() => {
		const services: { id: number; name: string; slug: string; duration: number }[] =
			page.data.services ?? [];
		const max = remainingMinutes ?? 0;

		return services.filter((service) => service.duration <= max);
	});

	$inspect('remainingMinutes', remainingMinutes);
	$inspect('availableServices', availableServices);
</script>

<div class="modal modal-open" role="dialog" aria-modal="true">
	<div class="modal-box max-w-sm bg-white text-center">
		<div
			class="border-dark-purple/30 bg-dark-purple/10 mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2"
		>
			<CalendarCheck class="text-dark-purple h-7 w-7" />
		</div>
		<h3 class="font-title mt-4 text-3xl font-semibold">C’est réservé !</h3>
		{#each availableServices as service (service.id)}
			<p>{service.name} ({service.duration} min)</p>
		{/each}
		<p class="mt-2 text-sm">Un e-mail avec tous les détails vient de vous être envoyé.</p>
		<div class="mt-6 flex flex-col gap-2">
			<button class="btn bg-dark-purple border-dark-purple text-white"
				>Ajouter une prestation</button
			>
			<button class="btn border-dark-purple text-dark-purple bg-white"
				>Prendre un autre rendez-vous</button
			>
			<button
				class="btn btn-ghost hover:border-transparent hover:bg-transparent hover:shadow-none"
				onclick={() => (booked = false)}>Terminer</button
			>
		</div>
	</div>
</div>
