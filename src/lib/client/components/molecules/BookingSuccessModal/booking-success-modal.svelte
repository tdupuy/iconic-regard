<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { CalendarCheck, Check } from '@lucide/svelte';
	import { addMinutes, formatTime, formatTimeRange } from '$lib/utils';

	type Service = {
		id: number;
		name: string;
		slug: string;
		duration: number;
		price?: number;
	};

	const {
		bookedEnd,
		onclose
	}: {
		bookedEmail: string;
		bookedName: string;
		bookedPhone: string;
		bookedAt: string;
		bookedEnd: string;
		bookedServiceSlug: string;
		onclose: () => void;
	} = $props();

	let remainingMinutes = $state<number>();
	let showServices = $state(false);
	let selectedIds = $state<number[]>([]);

	let maxMinutes = $derived(remainingMinutes ?? 600);
	let availableServices = $derived(
		((page.data.services ?? []) as Service[]).filter((service) => service.duration <= maxMinutes)
	);
	let selected = $derived(
		selectedIds.flatMap((id) => availableServices.find((service) => service.id === id) ?? [])
	);
	let totalDuration = $derived(sumDurations(selected));
		let hasValidEnd = $derived(!Number.isNaN(Date.parse(bookedEnd)));

	function endTime(offset = 0) {
		return hasValidEnd ? formatTime(addMinutes(bookedEnd, offset)) : 'TBD';
	}

	onMount(async () => {
		const params = new URLSearchParams({ bookedEnd });
		const res = await fetch(`/api/remaining-minutes?${params}`);
		if (res.ok) remainingMinutes = await res.json();
	});

	function sumDurations(services: Service[]) {
		return services.reduce((sum, service) => sum + service.duration, 0);
	}

	function toggle(id: number) {
		selectedIds = selectedIds.includes(id)
			? selectedIds.filter((selectedId) => selectedId !== id)
			: [...selectedIds, id];
	}

	// Selected services are chained in selection order
	function slot({ id, duration }: Service) {
		if (!hasValidEnd) return 'TBD';
		const index = selected.findIndex((service) => service.id === id);
		const offset = index === -1 ? totalDuration : sumDurations(selected.slice(0, index));

		return formatTimeRange({
			start: { dateTime: addMinutes(bookedEnd, offset).toISOString() },
			end: { dateTime: addMinutes(bookedEnd, offset + duration).toISOString() }
		});
	}
</script>

<div class="modal modal-open" role="dialog" aria-modal="true">
	<div class="modal-box max-w-sm bg-white text-center">
		{#if showServices}
			<h3 class="font-title text-2xl font-semibold">Ajouter une prestation</h3>
			<p class="mt-1 text-sm">Votre rendez-vous se termine à {formatTime(bookedEnd)}</p>

			<div class="mt-4 flex max-h-[45vh] flex-col gap-2 overflow-y-auto p-1">
				{#each availableServices as service (service.id)}
					{@const isSelected = selectedIds.includes(service.id)}
					<button
						type="button"
						class={[
							'shrink-0 cursor-pointer rounded-lg border p-3 text-left transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40',
							isSelected
								? 'border-dark-purple bg-dark-purple/10 ring-dark-purple ring-1'
								: 'border-dark-purple/30 hover:border-dark-purple/60 hover:bg-dark-purple/5'
						]}
						aria-pressed={isSelected}
						disabled={!isSelected && totalDuration + service.duration > maxMinutes}
						onclick={() => toggle(service.id)}
					>
						<span class="text-dark-purple flex items-center gap-3 font-bold">
							<span
								class={[
									'border-dark-purple flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
									isSelected && 'bg-dark-purple'
								]}
							>
								<Check
									class={[
										'h-3 w-3 text-white transition-transform duration-200',
										isSelected ? 'scale-100' : 'scale-0'
									]}
								/>
							</span>
							<span class="flex-1">{service.name}</span>
							<span class="whitespace-nowrap">
								{service.price === undefined ? 'TBD' : `${service.price} €`}
							</span>
						</span>
						<span class="mt-1 flex justify-between pl-8 text-sm">
							<span>{service.duration} min</span>
							<span>{slot(service)}</span>
						</span>
					</button>
				{:else}
					<p class="py-6 text-sm">Aucune prestation disponible à la suite.</p>
				{/each}
			</div>

			<div class="border-dark-purple/20 mt-3 border-t pt-3 text-sm">
				<div class="text-dark-purple flex justify-between font-bold">
					<span>Total des prestations</span>
					<span>TBD</span>
				</div>
				<div class="mt-1 flex justify-between">
					<span>{selected.length} sélectionnée(s), {totalDuration} min</span>
					<span>Fin : {formatTime(addMinutes(bookedEnd, totalDuration))}</span>
				</div>
			</div>

			<div class="mt-4 flex flex-col gap-2">
				<!-- TODO: add selected services to the booking -->
				<button
					type="button"
					class="btn bg-dark-purple border-dark-purple text-white"
					disabled={selected.length === 0}
				>
					Ajouter
				</button>
				<button type="button" class="btn btn-ghost" onclick={() => (showServices = false)}>
					Retour
				</button>
			</div>
		{:else}
			<div
				class="border-dark-purple/30 bg-dark-purple/10 mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2"
			>
				<CalendarCheck class="text-dark-purple h-7 w-7" />
			</div>
			<h3 class="font-title mt-4 text-3xl font-semibold">C’est réservé !</h3>
			<p class="mt-2 text-sm">Un e-mail avec tous les détails vient de vous être envoyé.</p>

			<div class="mt-6 flex flex-col gap-2">
				<button
					type="button"
					class="btn bg-dark-purple border-dark-purple text-white"
					onclick={() => (showServices = true)}
				>
					Ajouter une prestation
				</button>
				<!-- TODO: book another appointment -->
				<button type="button" class="btn border-dark-purple text-dark-purple bg-white">
					Prendre un autre rendez-vous
				</button>
				<button
					type="button"
					class="btn btn-ghost hover:border-transparent hover:bg-transparent hover:shadow-none"
					onclick={onclose}
				>
					Terminer
				</button>
			</div>
		{/if}
	</div>
</div>