import { useState } from 'react';
import type { FormEvent } from 'react';
import { findPerson, type Wrapped } from '../lib/analytics.ts';
import { FoodRain } from './FoodRain';

interface Props {
  wrapped: Wrapped;
  year: number;
  onYear: (y: number) => void;
  suggestedName: string;
  demo: boolean;
  onPick: (person: string) => void;
  onSignOut?: () => void;
}

/** Name entry: whose Wrapped do you want to see? */
export function Start({ wrapped, year, onYear, suggestedName, demo, onPick, onSignOut }: Props) {
  const [name, setName] = useState(() => findPerson(wrapped, suggestedName) ?? '');
  const [missing, setMissing] = useState<string | null>(null);
  const query = name.trim().toLowerCase();
  const matches = query
    ? wrapped.people.filter((p) => p.toLowerCase().includes(query) && p.toLowerCase() !== query).slice(0, 5)
    : [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const hit = findPerson(wrapped, name);
    if (hit) onPick(hit);
    else setMissing(name.trim());
  };

  return (
    <div className="stage">
      <div className="phone theme-intro">
        <FoodRain />
        <form className="start" onSubmit={submit}>
          <p className="kicker">Thuisbezorgd Lunch Filter presents</p>
          <h1 className="start-title">
            Lunch<br />Wrapped
            <span className="start-year">{year}</span>
          </h1>
          <p className="start-sub">
            {wrapped.office.orders} orders. {wrapped.office.people} colleagues. {wrapped.office.restaurants} restaurants.
            One question: what kind of lunch animal are you?
          </p>

          <label className="field">
            <span>Whose Wrapped?</span>
            <input
              value={name}
              onChange={(e) => { setName(e.target.value); setMissing(null); }}
              placeholder="Type a name…"
              autoComplete="off"
              spellCheck={false}
              autoFocus
            />
          </label>

          {matches.length > 0 && (
            <div className="chips">
              {matches.map((p) => (
                <button type="button" key={p} className="chip" onClick={() => onPick(p)}>{p}</button>
              ))}
            </div>
          )}
          {missing !== null && (
            <p className="start-missing">
              {missing ? <>No orders found for “{missing}” in {year}.</> : 'Type a name first.'} Names are the ones shown in the
              Lunch Filter extension.
            </p>
          )}

          <div className="start-actions">
            <button className="btn btn-dark" type="submit">Unwrap it →</button>
            {wrapped.years.length > 1 && (
              <select className="year-select" value={year} onChange={(e) => onYear(Number(e.target.value))} aria-label="Year">
                {wrapped.years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            )}
          </div>

          <p className="start-foot">
            {demo ? 'Demo mode: made-up colleagues, made-up lunches.' : 'Everyone who ordered through the extension has one.'}
            {onSignOut && <> · <button type="button" className="linkish" onClick={onSignOut}>Sign out</button></>}
          </p>
        </form>
      </div>
    </div>
  );
}
