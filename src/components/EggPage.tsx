import { copy } from '../copy.ts';

const ART = `<svg xmlns="http://www.w3.org/2000/svg" data-testid="egg-art" viewBox="0 0 480 200" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><rect width="480" height="200" fill="#dce9e3"/><circle cx="90" cy="48" r="24" fill="#f2c46b"/><g stroke="#2a3226" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M0 110 Q90 70 190 100 Q300 66 400 98 Q450 84 480 94 V130 H0 Z" fill="#a9c6a2"/><path d="M0 130 H480 V200 H0 Z" fill="#8fb7d4"/><path d="M40 150 Q100 144 160 150 M300 164 Q360 158 430 164 M180 182 Q240 176 300 182" fill="none" stroke="#fff" stroke-width="2"/><path d="M60 120 L80 62 L100 120 Z M372 118 L392 70 L412 118 Z" fill="#2f5a3d"/><path d="M200 128 Q222 82 252 76 Q282 82 304 128 Z" fill="#d98e32"/><path d="M236 128 Q240 104 252 96 Q264 104 268 128 Z" fill="#3b2f22"/><path d="M252 76 Q238 100 232 128 M252 76 Q266 100 272 128" fill="none" stroke-width="2"/></g></svg>`;

export function EggPage({ word }: { word: string }) {
  return (
    <section className="egg">
      <div className="egg-art" dangerouslySetInnerHTML={{ __html: ART }} />
      <h1 lang="en">{copy.eggTitle}</h1>
      <p>{copy.eggText}</p>
      <p>{`${copy.eggCode}${word}`}</p>
    </section>
  );
}
