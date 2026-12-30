import { useEffect, useState } from 'react';

export interface BookingQuote {
  nights: number;
  /** Null until the API answers — a hardcoded default would quote a price that may not be real. */
  pricePerNight: number | null;
  surchargePct: number;
  surchargeAmount: number;
  total: number | null;
  checkinTime: string;
  checkoutTime: string;
}

/** Price of the selected stay. `start` = arrival, `end` = departure (morning after the last night). */
export function useBookingQuote(start: string | null, end: string | null): BookingQuote {
  const [pricePerNight, setPricePerNight] = useState<number | null>(null);
  const [surchargePct, setSurchargePct] = useState(0);
  const [checkinTime, setCheckinTime] = useState('16:00');
  const [checkoutTime, setCheckoutTime] = useState('10:00');

  useEffect(() => {
    fetch('/api/availability')
      .then(res => res.json())
      .then(json => {
        const data = json as { pricePerNight?: number | null; singleNightSurchargePct?: number; checkinTime?: string; checkoutTime?: string };
        if (typeof data.pricePerNight === 'number' && data.pricePerNight > 0) setPricePerNight(data.pricePerNight);
        if (typeof data.singleNightSurchargePct === 'number') setSurchargePct(data.singleNightSurchargePct);
        if (data.checkinTime) setCheckinTime(data.checkinTime);
        if (data.checkoutTime) setCheckoutTime(data.checkoutTime);
      })
      .catch(() => {
        // leave null — the summary shows "price on request"
      });
  }, []);

  const nights = start && end
    ? Math.ceil(Math.abs(new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  // A one-night stay carries a surcharge covering the fixed overhead (cleaning, handover).
  const surchargeAmount = nights === 1 && pricePerNight != null && surchargePct > 0
    ? Math.round(pricePerNight * (surchargePct / 100))
    : 0;
  const total = pricePerNight != null ? nights * pricePerNight + surchargeAmount : null;

  return { nights, pricePerNight, surchargePct, surchargeAmount, total, checkinTime, checkoutTime };
}
