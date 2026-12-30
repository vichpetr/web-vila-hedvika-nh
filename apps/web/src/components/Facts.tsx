import { getTranslations } from '@/i18n/utils';

const FACTS = ['house', 'guests', 'linen', 'parking', 'grill'] as const;

export default function Facts({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);

  return (
    <dl className="mx-auto grid max-w-[1240px] grid-cols-2 gap-x-6 gap-y-6 px-5 py-9 sm:grid-cols-3 sm:px-6 lg:grid-cols-5 lg:px-8">
      {FACTS.map((fact) => (
        <div key={fact}>
          <dt className="text-lg font-bold text-stone-900">{t(`facts.${fact}.title`)}</dt>
          <dd className="mt-1 text-stone-500">{t(`facts.${fact}.text`)}</dd>
        </div>
      ))}
    </dl>
  );
}
