import { permanentRedirect } from 'next/navigation';
import { defaultLang } from '@/i18n/ui';

export const dynamic = "force-dynamic";

export default function RootPage() {
  // 308 rather than 307: the language root is a permanent home for "/".
  // No trailing slash, which would cost a second redirect hop to /cs.
  permanentRedirect(`/${defaultLang}`);
}
