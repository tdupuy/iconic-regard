import { error, json } from '@sveltejs/kit';
import { getRemainingMinutes } from '$lib/server/cal';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const bookedEnd = url.searchParams.get('bookedEnd');
	if (!bookedEnd) error(400, 'Missing bookedEnd');

	return json(await getRemainingMinutes(bookedEnd));
};
