'use client';
import { useEffect } from 'react';
import { reportError } from '@/common/failures/report';
import en from '../messages/en/failures.json';
import vi from '../messages/vi/failures.json';

/** When the root layout itself failed: there is no language, no theme and no style sheet to rely on, so it says it in both languages and in plain HTML. */
export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => reportError(error, 'root'), [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, display: 'grid', gap: 32, minHeight: '100vh', placeContent: 'center', textAlign: 'center', font: '14px/20px system-ui, sans-serif', colorScheme: 'light dark' }}>
        <title>Cargo Pilot</title>
        {[{ lang: 'en', texts: en }, { lang: 'vi', texts: vi }].map(({ lang, texts }) => (
          <main key={lang} lang={lang}>
            <h1 style={{ fontSize: 16, margin: 0 }}>{texts.pageCrashed}</h1>
            <p>{texts.pageCrashedText}</p>
            {/* An empty address is the page itself. */}
            <a href="">{texts.reload}</a>
          </main>
        ))}
      </body>
    </html>
  );
}
