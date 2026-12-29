import { error, json } from '@sveltejs/kit';
import { getBooking } from '$lib/server/cal';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const booking = await getBooking(params.uid).catch(() => error(404, 'Booking not found'));
	const [attendee] = booking.attendees;

	return json({
		name: attendee.name,
		email: attendee.email?.endsWith('sms.cal.com') ? '' : attendee.email,
		phoneNumber: attendee.phoneNumber,
		bookingEndAt: booking.end,
		bookingStartAt: booking.start,
		serviceSlug: booking.eventType.slug
	});
};
