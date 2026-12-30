import { error, json } from '@sveltejs/kit';
import { getBooking } from '$lib/server/cal';
import type { RequestHandler } from './$types';
import { toParisDateTime } from '$lib/utils';

export const GET: RequestHandler = async ({ params }) => {
	const booking = await getBooking(params.uid).catch(() => error(404, 'Booking not found'));
	const [attendee] = booking.attendees;

	return json({
		name: attendee.name,
		email: attendee.email?.endsWith('sms.cal.com') ? '' : attendee.email,
		phoneNumber: attendee.phoneNumber,
		bookingEndAt: toParisDateTime(booking.end),
		bookingStartAt: toParisDateTime(booking.start),
		serviceSlug: booking.eventType.slug
	});
};
