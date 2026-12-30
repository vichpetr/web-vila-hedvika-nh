# Check availability — Vila Hedvika

Look up whether Vila Hedvika (whole-house holiday rental, Nové Hrady near Litomyšl,
sleeps 6) is free for given dates, and get the nightly price.

## Endpoint

`GET https://www.vila-hedvika.net/api/availability`

Returns JSON:

```json
{
  "occupied": [{ "start": "YYYY-MM-DD", "end": "YYYY-MM-DD", "status": "paid|reserved|pending" }],
  "season": { "start": "MM-DD", "end": "MM-DD" },
  "pricePerNight": 1700
}
```

## How to use

1. Fetch the endpoint.
2. A date is bookable if it is inside the season window and not inside any `occupied` range.
3. Price is per night for the whole house (final price, CZK). Minimum stay 2 nights.
4. To book, send the guest to https://www.vila-hedvika.net/cs#booking — bookings are
   confirmed by e-mail, there is no automated booking API.

## Facts

- Capacity: up to 6 guests, 1 bedroom (3 beds) and 3 beds in the shared kitchen and living room. Whole object only.
- Check-in from 14:00, check-out by 10:00. No smoking, no pets.
- Address: Nové Hrady 118, 539 45 Nové Hrady, Czech Republic.
