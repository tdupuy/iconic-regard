import { CAL_API_KEY } from '$env/static/private';
import { parseLocalDate } from '$lib/utils';

const CAL_API_BASE = 'https://api.cal.com/v2';
const CAL_API_VERSION = '2024-08-13';

export interface CalAttendee {
	name: string;
	email?: string;
	timeZone: string;
	phoneNumber: string;
}

export interface CalBooking {
	id: number;
	uid: string;
	title: string;
	start: string;
	end: string;
	status: string;
	attendees: CalAttendee[];
	eventType: { id: number; slug: string };
}

interface CalApiResponse<T> {
	status: 'success' | 'error';
	data: T;
	error?: { code: string; message: string };
}

interface CalSchedule {
	timeZone: string;
	availability: { days: string[]; startTime: string; endTime: string }[];
	overrides: { date: string; startTime: string; endTime: string }[];
}

async function calRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
	const res = await fetch(`${CAL_API_BASE}${path}`, {
		...options,
		headers: {
			Authorization: `Bearer ${CAL_API_KEY}`,
			'cal-api-version': CAL_API_VERSION,
			'Content-Type': 'application/json',
			...options.headers
		}
	});

	const json = (await res.json()) as CalApiResponse<T>;

	if (!res.ok || json.status === 'error') {
		throw new Error(json.error?.message ?? `Cal.com API error (${res.status})`);
	}

	return json.data;
}

type BookingStatus = 'upcoming' | 'past' | 'cancelled' | 'unconfirmed' | 'recurring';

export async function getBookings(
	opts: {
		status?: BookingStatus;
		take?: number;
		cursor?: string;
		afterStart?: string; // ISO 8601
		beforeEnd?: string; // ISO 8601
	} = {}
): Promise<CalBooking[]> {
	const { status, take = 50, cursor, afterStart, beforeEnd } = opts;
	const params = new URLSearchParams();
	if (status) params.set('status', status);
	if (take) params.set('take', String(take));
	if (cursor) params.set('cursor', cursor);
	if (afterStart) params.set('afterStart', afterStart);
	if (beforeEnd) params.set('beforeEnd', beforeEnd);

	return calRequest<CalBooking[]>(`/bookings?${params.toString()}`);
}

export async function getBooking(uid: string) {
	return calRequest<CalBooking>(`/bookings/${encodeURIComponent(uid)}`);
}

export async function cancelCalBooking(uid: string) {
	await calRequest(`/bookings/${uid}/cancel`, {
		method: 'POST',
		body: JSON.stringify({ cancellationReason: 'Annulé par le professionnel' })
	});
}

export async function getRemainingMinutes(bookedEnd: string) {
	const { availability, overrides } = await calRequest<CalSchedule>('/schedules/default', {
		headers: { 'cal-api-version': '2024-06-11' }
	});

	// bookedEnd is Paris local time: YYYY-MM-DDTHH:mm:ss
	const date = bookedEnd.slice(0, 10);
	const day = parseLocalDate(date).toLocaleDateString('en-US', { weekday: 'long' });

	// Date overrides replace the weekly hours
	const override = overrides.filter((o) => o.date === date);
	const ranges = override.length ? override : availability.filter((a) => a.days.includes(day));
	const closing = ranges.map((r) => r.endTime).sort().at(-1);
	if (!closing) return 0;

	const [closeHour, closeMinute] = closing.split(':').map(Number);
	const [endHour, endMinute] = bookedEnd.slice(11, 16).split(':').map(Number);

	return Math.max(0, (closeHour - endHour) * 60 + closeMinute - endMinute);
}
