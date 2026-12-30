import { ui, defaultLang } from './ui';

export function getLangFromUrl(url: URL | string) {
  const pathname = typeof url === 'string' ? url : url.pathname;
  const [, lang] = pathname.split('/');
  if (lang in ui) return lang as keyof typeof ui;
  return defaultLang;
}

export function getTranslations(lang: keyof typeof ui) {
  return function t(key: keyof typeof ui[typeof defaultLang]) {
    // An address like /foo reaches the pages as lang "foo" before the layout answers 404.
    return ui[lang]?.[key] || ui[defaultLang][key];
  }
}
