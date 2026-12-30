'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getTranslations } from '@/i18n/utils';
import Turnstile from './Turnstile';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { MAX_GUESTS } from '@vila-hedvika/shared';
import type { BookingQuote } from '@/lib/useBookingQuote';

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
  quote: BookingQuote;
  /** Admin-issued bypass token — allows short-notice bookings. */
  bookingToken?: string | null;
  onSuccess: () => void;
  onNewReservation: () => void;
  onChangeDates: () => void;
}

export default function ReservationForm({ lang, startDate, endDate, quote, bookingToken, onSuccess, onNewReservation, onChangeDates }: Props) {
  const t = getTranslations(lang as any);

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
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  useEffect(() => {
    if (success) successRef.current?.focus();
  }, [success]);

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
        setSuccess({ start: startDate!, end: endDate!, nights: quote.nights, total: quote.total });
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

  const date = (d: string) => new Date(d).toLocaleDateString(t('common.locale'));
  const nightsLabel = (n: number) => `${n} ${t(`common.night.${n === 1 ? '1' : n < 5 ? '2_4' : '5_plus'}` as any)}`;
  const priceLabel = (total: number | null) =>
    total != null ? `${total.toLocaleString(t('common.locale'))} ${t('common.currency')}` : t('rules.priceOnRequest');

  return (
    <div className="animate-fade-in rounded-xl bg-white p-5 sm:p-8">
      {/* Wide screens show the full summary next to the form (StaySummary). */}
      {!success && endDate && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-stone-200 pb-5 xl:hidden">
          <p className="text-stone-900">
            <strong className="block text-lg">{date(startDate)} – {date(endDate)}</strong>
            {nightsLabel(quote.nights)}, {priceLabel(quote.total)}
          </p>
          <button type="button" onClick={onChangeDates} className="btn btn-outline">{t('booking.stay.change')}</button>
        </div>
      )}

      {success ? (
        <div ref={successRef} tabIndex={-1} role="region" aria-labelledby="booking-confirmed" className="space-y-4 text-center">
          <CheckCircle2 aria-hidden="true" className="h-12 w-12 mx-auto text-paid" />
          <p id="booking-confirmed" className="text-xl font-bold text-stone-900">{t('booking.confirmed')}</p>
          <div className="space-y-2 text-stone-700">
            <p>{t('calendar.arrival')}: {date(success.start)}</p>
            <p>{t('calendar.departure')}: {date(success.end)}</p>
            <p>{nightsLabel(success.nights)}</p>
            <p>{t('booking.totalPrice')}: {priceLabel(success.total)}</p>
          </div>
          <button type="button" onClick={onNewReservation} className="btn btn-primary">{t('booking.newReservation')}</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="firstName" className="mb-1.5 block font-semibold text-stone-900">{t('booking.firstName')} *</label>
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
                  "field min-h-12",
                  errors.firstName && "border-red-700"
                )} 
              />
              {errors.firstName && <p id="firstName-error" className="text-sm text-red-700 mt-1">{errors.firstName}</p>}
            </div>
            <div>
              <label htmlFor="lastName" className="mb-1.5 block font-semibold text-stone-900">{t('booking.lastName')} *</label>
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
                  "field min-h-12",
                  errors.lastName && "border-red-700"
                )} 
              />
              {errors.lastName && <p id="lastName-error" className="text-sm text-red-700 mt-1">{errors.lastName}</p>}
            </div>
          
          <div>
            <label htmlFor="email" className="mb-1.5 block font-semibold text-stone-900">{t('booking.email')} *</label>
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
                "field min-h-12",
                errors.email && "border-red-700"
              )} 
            />
            {errors.email && <p id="email-error" className="text-sm text-red-700 mt-1">{errors.email}</p>}
          </div>
          
          <div>
            <label htmlFor="phone" className="mb-1.5 block font-semibold text-stone-900">{t('booking.phone')} *</label>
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
                "field min-h-12",
                errors.phone && "border-red-700"
              )} 
            />
            {errors.phone && <p id="phone-error" className="text-sm text-red-700 mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="guests" className="mb-1.5 block font-semibold text-stone-900">{t('booking.guests')} *</label>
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
                "field min-h-12",
                errors.guests && "border-red-700",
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
            {errors.guests && <p id="guests-error" className="text-sm text-red-700 mt-1">{errors.guests}</p>}
          </div>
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
              {errors.turnstile && <p role="alert" className="text-sm text-red-700 mt-1 text-center">{errors.turnstile}</p>}
            </div>
          )}

          {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}

          <button
            type="submit"
            disabled={isSubmitting || !endDate}
            className="btn btn-primary mt-2 min-h-14 w-full text-lg sm:w-auto sm:px-10"
          >
            {isSubmitting && <Loader2 className="animate-spin h-4 w-4" />}
            {t('booking.submit')}
          </button>
        </form>
      )}
    </div>
  );
}
