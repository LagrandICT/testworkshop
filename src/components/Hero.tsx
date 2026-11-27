import { copy } from '../copy.ts';

const ART = `<svg xmlns="http://www.w3.org/2000/svg" data-testid="hero-art" viewBox="0 0 480 200" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><rect width="480" height="200" fill="#dce9e3"/><circle cx="380" cy="54" r="26" fill="#f2c46b"/><g stroke="#2a3226" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M0 130 Q80 80 170 112 Q260 70 360 104 Q420 86 480 100 V200 H0 Z" fill="#a9c6a2"/><path d="M0 160 Q120 128 240 146 Q360 128 480 150 V200 H0 Z" fill="#6f9a6a"/><path d="M60 140 L80 84 L100 140 Z M88 136 L104 96 L120 136 Z M402 140 L420 90 L438 140 Z" fill="#2f5a3d"/><path d="M74 140 V150 M100 140 V148 M420 140 V150" fill="none"/><path d="M196 156 Q214 102 250 94 Q286 102 304 156 Z" fill="#d98e32"/><path d="M234 156 Q238 124 250 114 Q262 124 266 156 Z" fill="#3b2f22"/><path d="M250 94 Q232 120 228 156 M250 94 Q268 120 272 156" fill="none" stroke-width="2"/><path d="M340 168 L372 156 M342 156 L370 168" fill="none" stroke="#6b4a2a" stroke-width="5"/><path d="M356 160 Q344 144 352 130 Q356 140 360 138 Q358 126 366 118 Q372 140 364 160 Z" fill="#f0a23a"/></g></svg>`;

export function Hero() {
  return (
    <div className="hero">
      <div className="hero-art" dangerouslySetInnerHTML={{ __html: ART }} />
      <div className="hero-text">
        <p className="hero-title">{copy.heroTitle}</p>
        <p>{copy.heroText}</p>
      </div>
    </div>
  );
}
