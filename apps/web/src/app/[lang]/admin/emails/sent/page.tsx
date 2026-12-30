import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getDB } from "@/lib/cloudflare";
import { getTranslations } from "@/i18n/utils";
import AdminHeading from "../../AdminHeading";
import CheckDeliveryButton from "./CheckDeliveryButton";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const STATUSES = ['sent', 'delivered', 'bounced', 'failed', 'sending'] as const;
/** A Worker is stopped after 30 seconds, so a longer "sending" means it never finished. */
const SENDING_LIMIT_MS = 5 * 60 * 1000;

const STATUS_STYLES: Record<string, string> = {
  delivered: 'bg-paid-soft text-paid',
  sent: 'bg-stone-100 text-stone-700',
  sending: 'bg-stone-100 text-stone-700',
  unfinished: 'bg-due-soft text-due',
  bounced: 'bg-red-100 text-red-800',
  failed: 'bg-red-100 text-red-800',
};

interface EmailRow {
  id: number;
  created_at: string;
  kind: string;
  audience: string;
  recipient: string;
  subject: string;
  lang: string | null;
  status: string;
  error: string | null;
  open_token: string | null;
  opened_at: string | null;
  first_name: string | null;
  last_name: string | null;
  variable_symbol: string | null;
  open_tracking_consent_at: string | null;
}

export default async function SentEmailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const { lang } = await params;
  const t = getTranslations(lang as any);
  const { user } = await validateRequest();
  if (!user || user.role !== "admin") {
    return redirect(`/api/auth/login/google`);
  }

  const { status = '', q = '', page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam || '1') || 1);
  const conditions: string[] = [];
  const values: string[] = [];
  if (STATUSES.some(s => s === status)) {
    conditions.push('e.status = ?');
    values.push(status);
  } else if (status === 'opened') {
    conditions.push('e.opened_at IS NOT NULL');
  }
  if (q.trim()) {
    conditions.push("(instr(lower(e.recipient), lower(?)) > 0 OR instr(lower(r.first_name || ' ' || r.last_name), lower(?)) > 0 OR r.variable_symbol = ?)");
    values.push(q.trim(), q.trim(), q.trim());
  }

  const db = getDB();
  // One row more than fits, to know whether there is another page.
  const { results } = db ? await db.prepare(
    `SELECT e.*, r.first_name, r.last_name, r.variable_symbol, r.open_tracking_consent_at
     FROM email_log e LEFT JOIN reservations r ON r.id = e.reservation_id
     ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
     ORDER BY e.created_at DESC, e.id DESC LIMIT ? OFFSET ?`
  ).bind(...values, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE).all() : { results: [] };
  const emails = (results as EmailRow[]).slice(0, PAGE_SIZE);

  const dateTime = (value: string) => new Date(value).toLocaleString(t('common.locale'), {
    day: 'numeric', month: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Prague',
  });
  const statusOf = (e: EmailRow) =>
    e.status === 'sending' && Date.now() - new Date(e.created_at).getTime() > SENDING_LIMIT_MS ? 'unfinished' : e.status;
  const openingOf = (e: EmailRow) => {
    if (e.opened_at) return `${t('admin.sentEmails.opened')} ${dateTime(e.opened_at)}`;
    return t(e.open_token && e.open_tracking_consent_at ? 'admin.sentEmails.notOpened' : 'admin.sentEmails.notTracked');
  };
  const pageLink = (n: number) => {
    const query = new URLSearchParams({ ...(status && { status }), ...(q && { q }), ...(n > 1 && { page: String(n) }) });
    return `/${lang}/admin/emails/sent?${query}`;
  };

  return (
    <>
      <AdminHeading title={t('admin.sentEmails.title')} note={t('admin.sentEmails.note')}>
        <CheckDeliveryButton lang={lang} />
      </AdminHeading>

      <form className="mb-5 flex flex-wrap items-end gap-3">
        <label className="font-semibold text-stone-900">
          {t('admin.sentEmails.status')}
          <select name="status" defaultValue={status} className="field mt-1.5 min-h-11 font-normal">
            <option value="">{t('admin.sentEmails.all')}</option>
            {STATUSES.map(s => <option key={s} value={s}>{t(`admin.sentEmails.status.${s}`)}</option>)}
            <option value="opened">{t('admin.sentEmails.opened')}</option>
          </select>
        </label>
        <label className="w-full font-semibold text-stone-900 sm:max-w-md">
          {t('admin.sentEmails.search')}
          <input type="search" name="q" defaultValue={q} className="field mt-1.5 min-h-11 font-normal" />
        </label>
        <button type="submit" className="btn btn-outline min-h-11">{t('admin.sentEmails.filter')}</button>
      </form>

      {emails.length === 0 ? (
        <p className="panel px-5 py-10 text-center text-stone-600">{t('admin.sentEmails.empty')}</p>
      ) : (
        <ul className="panel divide-y divide-stone-200">
          {emails.map(e => (
            <li key={e.id} className="grid gap-x-6 gap-y-2 px-5 py-4 lg:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_230px]">
              <time dateTime={e.created_at} className="text-stone-600">{dateTime(e.created_at)}</time>
              <div className="min-w-0">
                <p className="font-semibold text-stone-900">{t(`admin.sentEmails.kind.${e.kind}` as any)}</p>
                <p className="text-sm text-stone-600">
                  {e.audience === 'admin' ? t('admin.sentEmails.forAdmin') : t(`admin.emailLang.${e.lang ?? 'both'}` as any)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-stone-900 [overflow-wrap:anywhere]">{e.recipient}</p>
                {e.variable_symbol && (
                  <p className="text-sm text-stone-600">{e.first_name} {e.last_name}, {t('admin.sentEmails.vs')} {e.variable_symbol}</p>
                )}
              </div>
              <div className="min-w-0">
                <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-semibold ${STATUS_STYLES[statusOf(e)]}`}>
                  {t(`admin.sentEmails.status.${statusOf(e)}` as any)}
                </span>
                {e.audience === 'guest' && <p className="mt-1 text-sm text-stone-600">{openingOf(e)}</p>}
                {e.error && <p className="mt-1 text-sm text-red-700 [overflow-wrap:anywhere]">{e.error}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {(page > 1 || results.length > PAGE_SIZE) && (
        <nav aria-label={t('admin.sentEmails.pages')} className="mt-5 flex justify-between gap-4">
          {page > 1 ? <Link href={pageLink(page - 1)} className="btn btn-outline">{t('admin.sentEmails.newer')}</Link> : <span />}
          {results.length > PAGE_SIZE && <Link href={pageLink(page + 1)} className="btn btn-outline">{t('admin.sentEmails.older')}</Link>}
        </nav>
      )}
    </>
  );
}
