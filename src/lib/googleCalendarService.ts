export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  status?: string;
  htmlLink?: string;
}

const BASE_URL = 'https://www.googleapis.com/calendar/v3';

async function fetchWithAuth(url: string, token: string, options: RequestInit = {}) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google Calendar API error (${response.status}): ${errorText}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const googleCalendarApi = {
  // Fetch events for primary calendar around a date range or default list
  async getEvents(token: string, timeMin?: string, timeMax?: string): Promise<GoogleCalendarEvent[]> {
    let url = `${BASE_URL}/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=100`;
    if (timeMin) url += `&timeMin=${encodeURIComponent(timeMin)}`;
    if (timeMax) url += `&timeMax=${encodeURIComponent(timeMax)}`;

    const data = await fetchWithAuth(url, token);
    return data.items || [];
  },

  // Create event on primary calendar
  async createEvent(
    token: string,
    event: {
      summary: string;
      description?: string;
      location?: string;
      startDateTime: string; // ISO String
      endDateTime: string;   // ISO String
    }
  ): Promise<GoogleCalendarEvent> {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const body = {
      summary: event.summary,
      description: event.description,
      location: event.location,
      start: {
        dateTime: event.startDateTime,
        timeZone,
      },
      end: {
        dateTime: event.endDateTime,
        timeZone,
      },
    };

    return fetchWithAuth(`${BASE_URL}/calendars/primary/events`, token, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  // Delete event
  async deleteEvent(token: string, eventId: string): Promise<void> {
    await fetchWithAuth(`${BASE_URL}/calendars/primary/events/${encodeURIComponent(eventId)}`, token, {
      method: 'DELETE',
    });
  },
};
