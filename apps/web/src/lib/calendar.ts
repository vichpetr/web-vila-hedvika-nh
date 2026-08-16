/**
 * Zjednodušená implementace pro Google Calendar bez závislosti na obří knihovně googleapis.
 */

async function getAccessToken(env: any, readOnly = true) {
  const authUrl = 'https://oauth2.googleapis.com/token';
  const header = { alg: 'RS256', typ: 'JWT' };
  
  const now = Math.floor(Date.now() / 1000);
  const scope = readOnly 
    ? 'https://www.googleapis.com/auth/calendar.readonly' 
    : 'https://www.googleapis.com/auth/calendar.events'; // Write access

  const claim = {
    iss: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    scope: scope,
    aud: authUrl,
    exp: now + 3600,
    iat: now,
  };

  const b64url = (str: string) => btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const encodedHeader = b64url(JSON.stringify(header));
  const encodedClaim = b64url(JSON.stringify(claim));
  const signatureInput = `${encodedHeader}.${encodedClaim}`;

  const privateKeyPem = (env.GOOGLE_SERVICE_ACCOUNT_KEY || '').replace(/\\n/g, '\n');
  if (!privateKeyPem || !privateKeyPem.includes('BEGIN PRIVATE KEY')) {
    throw new Error('Google Calendar Private Key is missing or invalid.');
  }
  
  const pemContents = privateKeyPem
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\s/g, '');

  const binaryDerString = atob(pemContents);
  const binaryDer = new Uint8Array(binaryDerString.length);
  for (let i = 0; i < binaryDerString.length; i++) {
    binaryDer[i] = binaryDerString.charCodeAt(i);
  }

  const key = await crypto.subtle.importKey(
    'pkcs8',
    binaryDer.buffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signatureInput)
  );

  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  const jwt = `${signatureInput}.${encodedSignature}`;

  const response = await fetch(authUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  const data: any = await response.json();
  if (data.error) throw new Error(`Google OAuth Error: ${data.error_description || data.error}`);
  return data.access_token;
}

export async function getOccupiedDates(env: any) {
  try {
    const token = await getAccessToken(env, true);
    const timeMin = new Date().toISOString();
    const timeMax = new Date();
    timeMax.setMonth(timeMax.getMonth() + 12);
    
    const calendarId = encodeURIComponent(env.GOOGLE_CALENDAR_ID);
    const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?timeMin=${timeMin}&timeMax=${timeMax.toISOString()}&singleEvents=true&orderBy=startTime`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data: any = await response.json();
    return (data.items || []).map((event: any) => ({
      id: event.id,
      start: event.start?.date || event.start?.dateTime,
      end: event.end?.date || event.end?.dateTime,
      status: event.summary?.includes('[PENDING]') ? 'pending' : 'confirmed'
    }));
  } catch (error) {
    console.error('Error fetching Google Calendar events:', error);
    return [];
  }
}

/** " (4 os.)" — appended to the event title so the count is visible in the month view.
 *  Empty for reservations made before the guest count was collected. */
function guestsSuffix(guests: unknown): string {
  return guests != null ? ` (${guests} os.)` : '';
}

export async function createCalendarEvent(env: any, reservation: any) {
  try {
    const token = await getAccessToken(env, false);
    const calendarId = encodeURIComponent(env.GOOGLE_CALENDAR_ID);
    const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`;

    const statusPrefix = reservation.status === 'reserved' ? '[PENDING] ' : '';
    const event = {
      summary: `${statusPrefix}Rezervace: ${reservation.firstName} ${reservation.lastName}${guestsSuffix(reservation.guests)}`,
      description: `Email: ${reservation.email}\nTelefon: ${reservation.phone}\nPočet osob: ${reservation.guests ?? '—'}\nVytvořeno přes web Vila Hedvika`,
      start: { date: reservation.dateFrom },
      end: { date: reservation.dateTo },
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(event),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating Google Calendar event:', error);
    throw error;
  }
}

export async function updateCalendarEvent(env: any, eventId: string, reservation: any) {
  try {
    const token = await getAccessToken(env, false);
    const calendarId = encodeURIComponent(env.GOOGLE_CALENDAR_ID);
    const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${eventId}`;

    const statusPrefix = reservation.status === 'reserved' ? '[PENDING] ' : '';
    const event = {
      summary: `${statusPrefix}Rezervace: ${reservation.firstName} ${reservation.lastName}${guestsSuffix(reservation.guests)}`,
      description: `Email: ${reservation.email}\nTelefon: ${reservation.phone}\nPočet osob: ${reservation.guests ?? '—'}\nAktualizováno přes web Vila Hedvika`,
      start: { date: reservation.dateFrom },
      end: { date: reservation.dateTo },
    };

    const response = await fetch(url, {
      method: 'PUT',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(event),
    });

    return await response.json();
  } catch (error) {
    console.error('Error updating Google Calendar event:', error);
    throw error;
  }
}

export async function deleteCalendarEvent(env: any, eventId: string) {
  try {
    const token = await getAccessToken(env, false);
    const calendarId = encodeURIComponent(env.GOOGLE_CALENDAR_ID);
    const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events/${eventId}`;

    const response = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });

    // 404/410 = the event is already gone, which is exactly the state we want.
    return response.ok || response.status === 404 || response.status === 410;
  } catch (error) {
    console.error('Error deleting Google Calendar event:', error);
    throw error;
  }
}
