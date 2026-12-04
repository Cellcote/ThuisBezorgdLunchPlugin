import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { WEEKDAYS, fmtMinutes, type PersonStats, type Wrapped } from '../lib/analytics.ts';
import { healthVerdict } from '../lib/restaurants.ts';
import { FoodRain } from './FoodRain';

export interface SlideContext {
  p: PersonStats;
  w: Wrapped;
  shareUrl: () => string;
  replay: () => void;
  exit: () => void;
}

interface Slide {
  id: string;
  theme: string;
  render: (ctx: SlideContext) => ReactNode;
}

// ── small building blocks ───────────────────────────────────────────

/** Staggered entrance: children rise in one after another. */
const rise = (step: number): CSSProperties => ({ animationDelay: `${0.15 + step * 0.18}s` });

function CountUp({ to, ms = 1100, delay = 250 }: { to: number; ms?: number; delay?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / ms));
      setN(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delay]);
  return <>{n}</>;
}

function Bar({ value, step }: { value: number; step: number }) {
  return (
    <span className="bar">
      <i style={{ width: `${Math.max(3, Math.min(100, value))}%`, animationDelay: `${0.3 + step * 0.12}s` }} />
    </span>
  );
}

const pct = (x: number) => Math.round(x * 100);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const first = (name: string) => name.split(' ')[0];
const longDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
function listOf(names: string[], max = 2): string {
  const shown = names.slice(0, max);
  const more = names.length - shown.length;
  return more > 0 ? `${shown.join(', ')} +${more} more` : shown.join(' and ');
}

// ── copy that depends on the numbers ────────────────────────────────

function frequencyQuip(p: PersonStats): string {
  if (p.rank === 1) return 'Nobody ordered more. The couriers wave at you.';
  if (p.frequency >= 0.6) return 'If the office eats, you eat. Dependable.';
  if (p.frequency >= 0.35) return 'A healthy relationship with the order button.';
  if (p.orders >= 3) return 'You show up when it counts. Or when it is sushi.';
  return 'Short and sweet. Mostly short.';
}

function tasteLabel(p: PersonStats): string {
  if (p.orders < 3) return 'Still deciding';
  if (p.variety >= 0.65) return 'Menu explorer';
  if (p.variety <= 0.35) return 'Creature of habit';
  return 'Picky in a good way';
}

function consistencyLabel(score: number): string {
  if (score >= 70) return 'Swiss watch';
  if (score >= 45) return 'Reliable-ish';
  return 'Free spirit';
}

function packLine(p: PersonStats): string {
  if (!p.groupOrders) return 'Every single order was a solo mission.';
  if (p.led > p.followed) return 'More often than not, you picked and they followed.';
  if (p.followed > p.led) return 'Someone else picks, you click. Efficient.';
  return 'You lead as often as you follow. Diplomatic.';
}

// ── the slides ──────────────────────────────────────────────────────

function Intro({ p, w }: SlideContext) {
  return (
    <>
      <FoodRain />
      <div className="slide-body center">
        <p className="kicker rise" style={rise(0)}>Lunch Wrapped</p>
        <h2 className="mega rise" style={rise(1)}>{w.year}</h2>
        <p className="lead rise" style={rise(2)}>
          Hi {p.firstName}.<br />The office ordered {w.office.orders} lunches this year.
        </p>
        <p className="lead strong rise" style={rise(4)}>Let's see what you did.</p>
      </div>
    </>
  );
}

function Frequency({ p, w }: SlideContext) {
  return (
    <div className="slide-body">
      <div className="rings" aria-hidden="true" />
      <p className="kicker rise" style={rise(0)}>Frequency</p>
      <p className="lead rise" style={rise(1)}>This year you ordered lunch</p>
      <h2 className="mega accent rise" style={rise(2)}><CountUp to={p.orders} delay={500} /></h2>
      <p className="lead rise" style={rise(2)}>{p.orders === 1 ? 'time' : 'times'}</p>
      <div className="stat-row rise" style={rise(4)}>
        <div className="stat">
          <b>{pct(p.frequency)}%</b>
          <span>of office lunch days ({p.daysOrdered} of {w.office.lunchDays})</span>
        </div>
        <div className="stat">
          <b>#{p.rank}</b>
          <span>of {w.office.people} hungry colleagues</span>
        </div>
        <div className="stat">
          <b>{p.perWeek.toFixed(1)}</b>
          <span>orders per week</span>
        </div>
      </div>
      <p className="quip rise" style={rise(6)}>{frequencyQuip(p)}</p>
    </div>
  );
}

function TopRestaurant({ p }: SlideContext) {
  const [top, ...rest] = p.topRestaurants;
  return (
    <div className="slide-body">
      <p className="kicker rise" style={rise(0)}>Your number one</p>
      <div className="hero-emoji pop" style={rise(1)} aria-hidden="true">{top.cuisine.emoji}</div>
      <h2 className="title rise" style={rise(2)}>{top.name}</h2>
      <p className="lead rise" style={rise(3)}>
        {plural(top.count, 'order')} · {pct(p.topShare)}% of your lunches
      </p>
      {rest.length > 0 && (
        <ol className="ranking rise" style={rise(5)} start={2}>
          {rest.map((r, i) => (
            <li key={r.slug}>
              <span className="rank-n">{i + 2}</span>
              <span className="rank-name">{r.name}</span>
              <span className="rank-count">{r.count}×</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Taste({ p }: SlideContext) {
  return (
    <div className="slide-body">
      <p className="kicker rise" style={rise(0)}>Taste</p>
      <h2 className="title rise" style={rise(1)}>
        You ordered from <em>{plural(p.uniqueRestaurants, 'restaurant')}</em>
      </h2>
      <p className="badge rise" style={rise(2)}>{tasteLabel(p)}</p>
      <ul className="bars rise" style={rise(3)}>
        {p.cuisines.slice(0, 4).map((c, i) => (
          <li key={c.cuisine.key}>
            <span className="bars-label"><span aria-hidden="true">{c.cuisine.emoji}</span> {c.cuisine.label}</span>
            <Bar value={(c.count / p.cuisines[0].count) * 100} step={i} />
            <span className="bars-value">{pct(c.share)}%</span>
          </li>
        ))}
      </ul>
      {p.discoveries.length > 0 && (
        <p className="quip rise" style={rise(6)}>
          Trendsetter: you were the first in the office to try {listOf(p.discoveries)}.
        </p>
      )}
    </div>
  );
}

function Rhythm({ p }: SlideContext) {
  const weeks = p.calendar;
  return (
    <div className="slide-body">
      <p className="kicker rise" style={rise(0)}>Consistency</p>
      <h2 className="title rise" style={rise(1)}>
        Your rhythm: <em>{consistencyLabel(p.consistency)}</em>
      </h2>
      <div className="calendar rise" style={{ ...rise(2), '--weeks': weeks.length } as CSSProperties} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((d) => (
          <div className="calendar-row" key={d}>
            <span className="calendar-day">{WEEKDAYS[d].slice(0, 2)}</span>
            {weeks.map((week) => {
              const cell = week[d];
              return <i key={cell.date} className={cell.ordered ? 'on' : cell.officeOrders ? 'office' : ''} />;
            })}
          </div>
        ))}
      </div>
      <p className="legend rise" style={rise(2)}>
        <i className="on" /> you ordered <i className="office" /> the office did, you didn't
      </p>
      <div className="stat-row rise" style={rise(4)}>
        <div className="stat"><b className="word">{WEEKDAYS[p.favouriteWeekday]}</b><span>is your lunch day</span></div>
        <div className="stat"><b>{p.longestStreak}</b><span>lunch {p.longestStreak === 1 ? 'day' : 'days'} in a row, your longest streak</span></div>
        <div className="stat"><b>{fmtMinutes(p.typicalOrderTime)}</b><span>when you usually hit “order”</span></div>
      </div>
      <div className="meter rise" style={rise(6)}>
        <span>Consistency score</span>
        <Bar value={p.consistency} step={6} />
        <b>{p.consistency}</b>
      </div>
    </div>
  );
}

function Health({ p, w }: SlideContext) {
  const verdict = healthVerdict(p.health);
  const diff = p.health - w.office.health;
  // Needle sweeps a half circle: -90deg (0) to +90deg (100).
  const angle = -90 + (p.health / 100) * 180;
  return (
    <div className="slide-body">
      <p className="kicker rise" style={rise(0)}>Healthy-ness</p>
      <div className="gauge rise" style={rise(1)}>
        <svg viewBox="0 0 200 116" role="img" aria-label={`Health score ${p.health} out of 100`}>
          <path d="M 14 104 A 86 86 0 0 1 186 104" className="gauge-track" />
          <path d="M 14 104 A 86 86 0 0 1 186 104" className="gauge-fill" pathLength={100} style={{ strokeDasharray: `${p.health} 100` }} />
          <g className="gauge-needle" style={{ '--angle': `${angle}deg` } as CSSProperties}>
            <line x1="100" y1="104" x2="100" y2="34" />
          </g>
          <circle cx="100" cy="104" r="7" className="gauge-hub" />
        </svg>
        <div className="gauge-ends" aria-hidden="true"><span>🍟</span><span>🥗</span></div>
      </div>
      <h2 className="mega small rise" style={rise(2)}><CountUp to={p.health} delay={600} /><small>/100</small></h2>
      <p className="title rise" style={rise(3)}>{verdict.title}</p>
      <p className="lead rise" style={rise(3)}>{verdict.line}</p>
      <div className="stat-row two rise" style={rise(5)}>
        {p.healthiest && (
          <div className="stat"><b>{p.healthiest.cuisine.emoji} {p.healthiest.name}</b><span>your greenest habit</span></div>
        )}
        {p.guiltiest && (
          <div className="stat"><b>{p.guiltiest.cuisine.emoji} {p.guiltiest.name}</b><span>your guilty pleasure</span></div>
        )}
      </div>
      <p className="quip rise" style={rise(6)}>
        {diff === 0 ? 'Exactly the office average.' : `${Math.abs(diff)} points ${diff > 0 ? 'above' : 'below'} the office average of ${w.office.health}.`}
      </p>
      <p className="fineprint rise" style={rise(7)}>
        Estimated from the kind of restaurant. What you actually ordered there stays between you and the courier.
      </p>
    </div>
  );
}

function Pack({ p }: SlideContext) {
  const groupPct = pct(p.groupOrders / p.orders);
  return (
    <div className="slide-body">
      <p className="kicker rise" style={rise(0)}>The pack</p>
      <h2 className="title rise" style={rise(1)}>
        <em>{groupPct}%</em> of your lunches were group orders
      </h2>
      <div className="split rise" style={rise(2)} aria-hidden="true">
        <i style={{ flexGrow: Math.max(p.groupOrders, 0.001) }}>{p.groupOrders > 0 && `👥 ${p.groupOrders}`}</i>
        <b style={{ flexGrow: Math.max(p.soloOrders, 0.001) }}>{p.soloOrders > 0 && `🧍 ${p.soloOrders}`}</b>
      </div>
      <div className="stat-row rise" style={rise(4)}>
        <div className="stat"><b>{p.led}×</b><span>you ordered first and others followed</span></div>
        <div className="stat"><b>{p.followed}×</b><span>you joined someone else's pick</span></div>
        <div className="stat"><b>{p.soloOrders}×</b><span>you dined alone</span></div>
      </div>
      {p.buddy && (
        <div className="buddy rise" style={rise(6)}>
          <span className="buddy-emoji" aria-hidden="true">🤝</span>
          <div>
            <span>Your lunch buddy</span>
            <b>{p.buddy.person}</b>
            <span>{plural(p.buddy.count, 'lunch', 'lunches')} from the same place</span>
          </div>
        </div>
      )}
      <p className="quip rise" style={rise(7)}>{packLine(p)}</p>
    </div>
  );
}

function Animal({ p }: SlideContext) {
  const a = p.archetype;
  return (
    <div className="slide-body center">
      <div className="sunburst" aria-hidden="true" />
      <p className="kicker rise" style={rise(0)}>Your lunch animal is…</p>
      <div className="animal pop" style={{ animationDelay: '1.1s' }} aria-hidden="true">{a.emoji}</div>
      <h2 className="title big rise" style={{ animationDelay: '1.5s' }}>{a.name}</h2>
      <p className="lead strong rise" style={{ animationDelay: '1.8s' }}>{a.tagline}</p>
      <p className="lead rise" style={{ animationDelay: '2.1s' }}>{a.blurb}</p>
      <ul className="bars compact rise" style={{ animationDelay: '2.5s' }}>
        {p.traits.map((t, i) => (
          <li key={t.label}>
            <span className="bars-label">{t.label}</span>
            <Bar value={t.value} step={i + 14} />
            <span className="bars-value">{t.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Office({ w }: SlideContext) {
  const o = w.office;
  const topDay = o.weekdayCounts.indexOf(Math.max(...o.weekdayCounts));
  return (
    <div className="slide-body">
      <p className="kicker rise" style={rise(0)}>Meanwhile, at the office</p>
      <h2 className="title rise" style={rise(1)}>The whole of <em>{o.year}</em></h2>
      <div className="grid4 rise" style={rise(2)}>
        <div><b><CountUp to={o.orders} delay={600} /></b><span>orders</span></div>
        <div><b><CountUp to={o.people} delay={700} /></b><span>colleagues</span></div>
        <div><b><CountUp to={o.restaurants} delay={800} /></b><span>restaurants</span></div>
        <div><b><CountUp to={o.lunchDays} delay={900} /></b><span>lunch days</span></div>
      </div>
      <ol className="ranking rise" style={rise(4)}>
        {o.topRestaurants.slice(0, 3).map((r, i) => (
          <li key={r.slug}>
            <span className="rank-n">{i + 1}</span>
            <span className="rank-name">{r.cuisine.emoji} {r.name}</span>
            <span className="rank-count">{r.count}×</span>
          </li>
        ))}
      </ol>
      <ul className="facts rise" style={rise(6)}>
        <li><b>{WEEKDAYS[topDay]}</b> is the office lunch day</li>
        {o.busiestDay && <li>Busiest lunch: <b>{longDate(o.busiestDay.date)}</b> with {plural(o.busiestDay.count, 'order')}</li>}
        <li>The order button gets hit around <b>{fmtMinutes(o.typicalOrderTime)}</b></li>
        <li><b>{pct(o.groupShare)}%</b> of orders were group orders · office health <b>{o.health}/100</b></li>
      </ul>
    </div>
  );
}

function Zoo({ p, w }: SlideContext) {
  const o = w.office;
  const max = o.leaderboard[0]?.orders ?? 1;
  return (
    <div className="slide-body">
      <p className="kicker rise" style={rise(0)}>The office zoo</p>
      <h2 className="title rise" style={rise(1)}>Who runs lunch?</h2>
      <ul className="bars leaderboard rise" style={rise(2)}>
        {o.leaderboard.map((row, i) => (
          <li key={row.person} className={row.person === p.person ? 'me' : ''}>
            <span className="bars-label">{['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} {row.person}</span>
            <Bar value={(row.orders / max) * 100} step={i + 2} />
            <span className="bars-value">{row.orders}</span>
          </li>
        ))}
      </ul>
      <div className="zoo rise" style={rise(5)}>
        {o.zoo.map((z) => (
          <div key={z.archetype.key} className={z.archetype.key === p.archetype.key ? 'me' : ''}>
            <span aria-hidden="true">{z.archetype.emoji}</span>
            <b>{z.count}</b>
            <small>{z.archetype.name.replace(/^The /, '')}</small>
          </div>
        ))}
      </div>
      {o.biggestGroup && (
        <p className="quip rise" style={rise(7)}>
          Biggest pack of the year: {o.biggestGroup.people.length} people at {o.biggestGroup.restaurant}, led by{' '}
          {first(o.biggestGroup.people[0])}.
        </p>
      )}
    </div>
  );
}

function Summary({ p, w, shareUrl, replay, exit }: SlideContext) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', shareUrl());
    }
  };
  const top = p.topRestaurants[0];
  return (
    <div className="slide-body center">
      <div className="card pop" style={rise(0)}>
        <p className="card-head">Lunch Wrapped {w.year}</p>
        <div className="card-emoji" aria-hidden="true">{p.archetype.emoji}</div>
        <h2 className="card-name">{p.person}</h2>
        <p className="card-type">{p.archetype.name}</p>
        <dl className="card-grid">
          <div><dt>Orders</dt><dd>{p.orders}</dd></div>
          <div><dt>Office rank</dt><dd>#{p.rank}</dd></div>
          <div><dt>Healthy-ness</dt><dd>{p.health}</dd></div>
          <div><dt>Consistency</dt><dd>{p.consistency}</dd></div>
          <div className="wide"><dt>Top restaurant</dt><dd>{top.cuisine.emoji} {top.name}</dd></div>
          <div className="wide"><dt>Lunch buddy</dt><dd>{p.buddy ? `🤝 ${p.buddy.person}` : '🧍 Flying solo'}</dd></div>
        </dl>
      </div>
      <div className="actions rise" style={rise(3)}>
        <button className="btn btn-light" onClick={copy}>{copied ? 'Link copied ✓' : 'Copy link'}</button>
        <button className="btn btn-ghost" onClick={replay}>Replay</button>
        <button className="btn btn-ghost" onClick={exit}>Someone else</button>
      </div>
    </div>
  );
}

export const SLIDES: Slide[] = [
  { id: 'intro', theme: 'intro', render: (c) => <Intro {...c} /> },
  { id: 'frequency', theme: 'grape', render: (c) => <Frequency {...c} /> },
  { id: 'top', theme: 'pink', render: (c) => <TopRestaurant {...c} /> },
  { id: 'taste', theme: 'teal', render: (c) => <Taste {...c} /> },
  { id: 'rhythm', theme: 'navy', render: (c) => <Rhythm {...c} /> },
  { id: 'health', theme: 'lime', render: (c) => <Health {...c} /> },
  { id: 'pack', theme: 'tomato', render: (c) => <Pack {...c} /> },
  { id: 'animal', theme: 'animal', render: (c) => <Animal {...c} /> },
  { id: 'office', theme: 'cream', render: (c) => <Office {...c} /> },
  { id: 'zoo', theme: 'grape', render: (c) => <Zoo {...c} /> },
  { id: 'summary', theme: 'night', render: (c) => <Summary {...c} /> },
];
