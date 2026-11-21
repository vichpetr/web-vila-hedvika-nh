'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getTranslations } from '@/i18n/utils';
import Turnstile from './Turnstile';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { MAX_GUESTS } from '@vila-hedvika/shared';

// Public Turnstile site key, baked in at build time (the secret stays server-side).
// When unset, the widget is not rendered and the server skips verification too.
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Props {
  lang: string;
  startDate: string | null;
  endDate: string | null;
  /** Admin-issued bypass token — allows short-notice bookings. */
  bookingToken?: string | null;
  onSuccess: () => void;
  onNewReservation: () => void;
}

export default function ReservationForm({ lang, startDate, endDate, bookingToken, onSuccess, onNewReservation }: Props) {
  const t = getTranslations(lang as any);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    // Kept as a string so the select starts empty — the guest has to pick a count.
    guests: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsLoading] = useState(false);
  const [success, setSuccess] = useState<{ start: string; end: string; nights: number; total: number | null } | null>(null);
  const [submitError, setSubmitError] = useState('');
  const successRef = useRef<HTMLDivElement>(null);
  // Null until the API answers — showing a hardcoded default would quote the guest a
  // price that may not be the real one.
  const [pricePerNight, setPricePerNight] = useState<number | null>(null);
  const [surchargePct, setSurchargePct] = useState(0);
  const [checkinTime, setCheckinTime] = useState('16:00');
  const [checkoutTime, setCheckoutTime] = useState('10:00');
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    fetch('/api/availability')
      .then(res => res.json())
      .then(json => {
        const data = json as { pricePerNight?: number | null; singleNightSurchargePct?: number; checkinTime?: string; checkoutTime?: string };
        if (typeof data.pricePerNight === 'number' && data.pricePerNight > 0) {
          setPricePerNight(data.pricePerNight);
        }
        if (typeof data.singleNightSurchargePct === 'number') {
          setSurchargePct(data.singleNightSurchargePct);
        }
        if (data.checkinTime) setCheckinTime(data.checkinTime);
        if (data.checkoutTime) setCheckoutTime(data.checkoutTime);
      })
      .catch(() => {
        // leave null — the form shows "price on request"
      });
  }, []);

  useEffect(() => {
    if (success) successRef.current?.focus();
  }, [success]);

  const diffNights = startDate && endDate
    ? Math.ceil(Math.abs(new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  // A one-night stay carries a surcharge covering the fixed overhead (cleaning, handover).
  const isSingleNight = diffNights === 1;
  const surchargeAmount = isSingleNight && pricePerNight != null && surchargePct > 0
    ? Math.round(pricePerNight * (surchargePct / 100))
    : 0;
  const totalPrice = pricePerNight != null ? diffNights * pricePerNight + surchargeAmount : null;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(\+420|\+421)?\s?[1-9][0-9]{2}\s?[0-9]{3}\s?[0-9]{3}$/;

    if (!formData.firstName) newErrors.firstName = t('booking.validation.firstName');
    if (!formData.lastName) newErrors.lastName = t('booking.validation.lastName');
    if (!emailRegex.test(formData.email)) newErrors.email = t('booking.validation.email');
    if (!phoneRegex.test(formData.phone)) newErrors.phone = t('booking.validation.phone');
    if (!formData.guests) newErrors.guests = t('booking.validation.guests');
    if (TURNSTILE_SITE_KEY && !turnstileToken) newErrors.turnstile = t('booking.validation.captcha');

    setErrors(newErrors);
    const firstInvalidField = Object.keys(newErrors)[0];
    if (firstInvalidField) document.getElementById(firstInvalidField)?.focus();
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitError('');
    setIsLoading(true);
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          guests: Number(formData.guests),
          dateFrom: startDate,
          dateTo: endDate,
          ...(bookingToken ? { bookingToken } : {}),
          ...(turnstileToken ? { turnstileToken } : {}),
        }),
      });

      if (response.ok) {
        setSuccess({ start: startDate!, end: endDate!, nights: diffNights, total: totalPrice });
        onSuccess();
      } else {
        const res = await response.json() as { message?: string };
        setSubmitError(res.message || t('booking.error'));
        // Turnstile tokens are single-use — a failed submit needs a fresh one.
        setTurnstileReset(prev => prev + 1);
      }
    } catch {
      setSubmitError(t('booking.connectionError'));
    } finally {
      setIsLoading(false);
    }
  };

  if (!startDate) return null;

  return (
    <div 
      ref={containerRef}
      className="bg-white p-5 sm:p-8 rounded-xl shadow-lg border border-stone-100 max-w-2xl mx-auto animate-fade-in"
    >
      <h2 className="text-2xl font-bold text-stone-800 mb-4">{t('nav.booking')}</h2>

      {/* Arrival / departure summary — all trip info in one place (handy when the guest
          orders by phone). startDate = arrival, endDate = departure (morning after the
          last night). */}
      {endDate && !success && (
        <div className="bg-stone-800 text-white rounded-xl px-4 py-3 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-center gap-x-6 gap-y-1 text-center text-sm">
          <span>{t('calendar.arrival')}: <strong>{new Date(startDate).toLocaleDateString(t('common.locale'))}</strong> {t('calendar.after')} {checkinTime}</span>
          <span className="hidden sm:inline text-white/30">·</span>
          <span>{t('calendar.departure')}: <strong>{new Date(endDate).toLocaleDateString(t('common.locale'))}</strong> {t('calendar.until')} {checkoutTime}</span>
          <span className="hidden sm:inline text-white/30">·</span>
          <span className="text-amber-300 font-semibold">
            {diffNights} {t(`common.night.${diffNights === 1 ? '1' : (diffNights > 1 && diffNights < 5 ? '2_4' : '5_plus')}` as any)}
          </span>
        </div>
      )}

      {success ? (
        <div ref={successRef} tabIndex={-1} role="region" aria-labelledby="booking-confirmed" className="bg-green-50 border border-green-100 p-8 rounded-xl text-center space-y-4">
          <CheckCircle2 aria-hidden="true" className="h-12 w-12 text-green-500 mx-auto" />
          <p id="booking-confirmed" className="text-green-800 font-medium">{t('booking.confirmed')}</p>
          <div className="space-y-2 text-sm">
            <p>{t('calendar.arrival')}: {new Date(success.start).toLocaleDateString(t('common.locale'))}</p>
            <p>{t('calendar.departure')}: {new Date(success.end).toLocaleDateString(t('common.locale'))}</p>
            <p>{success.nights} {t(`common.night.${success.nights === 1 ? '1' : (success.nights < 5 ? '2_4' : '5_plus')}` as any)}</p>
            <p>{t('booking.totalPrice')}: {success.total != null ? `${success.total.toLocaleString(t('common.locale'))} ${t('common.currency')}` : t('rules.priceOnRequest')}</p>
          </div>
          <button type="button" onClick={onNewReservation} className="bg-stone-800 text-white px-6 py-3 rounded-md font-semibold hover:bg-stone-700">{t('booking.newReservation')}</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {endDate && (
            <div className="bg-stone-50 p-4 rounded-lg border border-stone-200 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-stone-600">{t('booking.totalPrice')}</span>
                <div className="text-right">
                  {totalPrice != null && pricePerNight != null ? (
                    <>
                      <span className="text-2xl font-bold text-stone-900">{totalPrice.toLocaleString(t('common.locale'))}</span>
                      <span className="text-stone-900 font-bold ml-1">{t('common.currency')}</span>
                      <div className="text-xs text-stone-500">
                        {diffNights} {t(`common.night.${diffNights === 1 ? '1' : (diffNights > 1 && diffNights < 5 ? '2_4' : '5_plus')}` as any)} × {pricePerNight} {t('common.currency')}
                      </div>
                      {surchargeAmount > 0 && (
                        <>
                          <div className="text-xs text-amber-600 font-medium">
                            {t('booking.singleNightSurcharge').replace('{pct}', String(surchargePct))} +{surchargeAmount.toLocaleString(t('common.locale'))} {t('common.currency')}
                          </div>
                          {/* The guest hasn't committed to more nights yet — nudge that a
                              longer stay drops the overhead surcharge. */}
                          <div className="text-xs text-green-600 mt-0.5">
                            {t('booking.singleNightHint')}
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <span className="text-base font-semibold text-stone-700">{t('rules.priceOnRequest')}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-stone-700 mb-1">{t('booking.firstName')} *</label>
              <input 
                type="text" 
                id="firstName"
                autoComplete="given-name"
                aria-invalid={!!errors.firstName}
                aria-describedby={errors.firstName ? 'firstName-error' : undefined}
                value={formData.firstName}
                onChange={e => {
                  setFormData(prev => ({ ...prev, firstName: e.target.value }));
                  setErrors(prev => ({ ...prev, firstName: '' }));
                }}
                className={cn(
                  "w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-stone-500 outline-none transition-all",
                  errors.firstName ? "border-red-500" : "border-stone-300"
                )} 
              />
              {errors.firstName && <p id="firstName-error" role="alert" className="text-red-500 text-xs mt-1">{errors.firstName}</p>}
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-stone-700 mb-1">{t('booking.lastName')} *</label>
              <input 
                type="text" 
                id="lastName"
                autoComplete="family-name"
                aria-invalid={!!errors.lastName}
                aria-describedby={errors.lastName ? 'lastName-error' : undefined}
                value={formData.lastName}
                onChange={e => {
                  setFormData(prev => ({ ...prev, lastName: e.target.value }));
                  setErrors(prev => ({ ...prev, lastName: '' }));
                }}
                className={cn(
                  "w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-stone-500 outline-none transition-all",
                  errors.lastName ? "border-red-500" : "border-stone-300"
                )} 
              />
              {errors.lastName && <p id="lastName-error" role="alert" className="text-red-500 text-xs mt-1">{errors.lastName}</p>}
            </div>
          </div>
          
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">{t('booking.email')} *</label>
            <input 
              type="email" 
              id="email"
              autoComplete="email"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              placeholder={t('booking.emailPlaceholder')}
              value={formData.email}
              onChange={e => {
                setFormData(prev => ({ ...prev, email: e.target.value }));
                setErrors(prev => ({ ...prev, email: '' }));
              }}
              className={cn(
                "w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-stone-500 outline-none transition-all",
                errors.email ? "border-red-500" : "border-stone-300"
              )} 
            />
            {errors.email && <p id="email-error" role="alert" className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>
          
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-stone-700 mb-1">{t('booking.phone')} *</label>
            <input 
              type="tel" 
              id="phone"
              autoComplete="tel"
              inputMode="tel"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
              placeholder={t('booking.phonePlaceholder')}
              value={formData.phone}
              onChange={e => {
                setFormData(prev => ({ ...prev, phone: e.target.value }));
                setErrors(prev => ({ ...prev, phone: '' }));
              }}
              className={cn(
                "w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-stone-500 outline-none transition-all",
                errors.phone ? "border-red-500" : "border-stone-300"
              )} 
            />
            {errors.phone && <p id="phone-error" role="alert" className="text-red-500 text-xs mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="guests" className="block text-sm font-medium text-stone-700 mb-1">{t('booking.guests')} *</label>
            <select
              id="guests"
              aria-invalid={!!errors.guests}
              aria-describedby={errors.guests ? 'guests-error' : undefined}
              value={formData.guests}
              onChange={e => {
                setFormData(prev => ({ ...prev, guests: e.target.value }));
                setErrors(prev => ({ ...prev, guests: '' }));
              }}
              className={cn(
                "w-full px-4 py-2 border rounded-md bg-white focus:ring-2 focus:ring-stone-500 outline-none transition-all",
                errors.guests ? "border-red-500" : "border-stone-300",
                formData.guests ? "text-stone-900" : "text-stone-500"
              )}
            >
              <option value="">{t('booking.guestsPlaceholder')}</option>
              {Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map(n => (
                <option key={n} value={n} className="text-stone-900">
                  {n} {t(`common.person.${n === 1 ? '1' : (n < 5 ? '2_4' : '5_plus')}` as any)}
                </option>
              ))}
            </select>
            {errors.guests && <p id="guests-error" role="alert" className="text-red-500 text-xs mt-1">{errors.guests}</p>}
          </div>

          {TURNSTILE_SITE_KEY && (
            <div className="pt-2">
              <Turnstile
                siteKey={TURNSTILE_SITE_KEY}
                lang={lang}
                resetSignal={turnstileReset}
                onToken={(token) => {
                  setTurnstileToken(token);
                  if (token) setErrors(prev => ({ ...prev, turnstile: '' }));
                }}
              />
              {errors.turnstile && <p role="alert" className="text-red-500 text-xs mt-1 text-center">{errors.turnstile}</p>}
            </div>
          )}

          {submitError && <p role="alert" className="text-red-500 text-xs">{submitError}</p>}

          <button
            type="submit"
            disabled={isSubmitting || !endDate}
            className="w-full bg-stone-800 text-white py-3 rounded-md font-semibold hover:bg-stone-700 transition-colors shadow-md mt-4 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting && <Loader2 className="animate-spin h-4 w-4" />}
            {t('booking.submit')}
          </button>
        </form>
      )}
    </div>
  );
}
