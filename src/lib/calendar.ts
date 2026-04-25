import { google } from 'googleapis';

export async function getOccupiedDates(env: any) {
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: env.GOOGLE_SERVICE_ACCOUNT_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    });

    const calendar = google.calendar({ version: 'v3', auth });
    
    // Fetch events from today to 6 months in the future
    const timeMin = new Date().toISOString();
    const timeMax = new Date();
    timeMax.setMonth(timeMax.getMonth() + 6);

    const response = await calendar.events.list({
      calendarId: env.GOOGLE_CALENDAR_ID,
      timeMin: timeMin,
      timeMax: timeMax.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
    });

    const events = response.data.items || [];
    
    // Extract occupied days
    const occupiedDates = events.map(event => ({
      start: event.start?.date || event.start?.dateTime,
      end: event.end?.date || event.end?.dateTime,
    }));

    return occupiedDates;
  } catch (error) {
    console.error('Error fetching Google Calendar events:', error);
    return [];
  }
}
