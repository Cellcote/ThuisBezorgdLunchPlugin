import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import type { PersonStats, Wrapped } from '../lib/analytics.ts';
import { SLIDES } from './slides';

interface Props {
  stats: PersonStats;
  wrapped: Wrapped;
  demo: boolean;
  onExit: () => void;
}

const SLIDE_SECONDS = 9;

/** Story player: tap right for next, left for back, hold to pause. */
export function Story({ stats, wrapped, demo, onExit }: Props) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const last = SLIDES.length - 1;

  const go = useCallback((delta: number) => {
    setIndex((i) => Math.max(0, Math.min(last, i + delta)));
  }, [last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onExit]);

  // A quick tap navigates; a long press only pauses.
  const [downAt, setDownAt] = useState(0);
  const onDown = () => { setDownAt(Date.now()); setPaused(true); };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    setPaused(false);
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    if (Date.now() - downAt > 350) return;
    const box = e.currentTarget.getBoundingClientRect();
    go(e.clientX - box.left < box.width * 0.3 ? -1 : 1);
  };

  const slide = SLIDES[index];
  const share = () => {
    const url = new URL(window.location.href);
    url.search = new URLSearchParams({ ...(demo ? { demo: '' } : {}), user: stats.person, year: String(wrapped.year) }).toString();
    return url.toString();
  };

  return (
    <div className="stage">
      <div
        className={`phone theme-${slide.theme}${paused ? ' is-paused' : ''}`}
        style={{ '--a1': stats.archetype.colors[0], '--a2': stats.archetype.colors[1] } as CSSProperties}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => setPaused(false)}
      >
        <div className="progress" aria-hidden="true">
          {SLIDES.map((s, i) => (
            <div key={s.id} className="progress-seg">
              <i
                className={i < index ? 'done' : i === index ? 'active' : ''}
                style={i === index ? { animationDuration: `${SLIDE_SECONDS}s` } : undefined}
                onAnimationEnd={() => { if (i === index && index < last) go(1); }}
              />
            </div>
          ))}
        </div>
        <button className="close" onClick={onExit} aria-label="Close">×</button>

        <section className="slide" key={slide.id} aria-live="polite">
          {slide.render({ p: stats, w: wrapped, shareUrl: share, replay: () => setIndex(0), exit: onExit })}
        </section>

        {index < last && <div className="hint" aria-hidden="true">tap to continue</div>}
      </div>
    </div>
  );
}
