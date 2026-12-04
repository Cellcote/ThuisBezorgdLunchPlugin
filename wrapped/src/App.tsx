import { useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { fetchOrders, signedInName } from './lib/data.ts';
import { demoOrders } from './lib/demoData.ts';
import { availableYears, buildWrapped, findPerson } from './lib/analytics.ts';
import type { Order } from './lib/types.ts';
import { Start } from './components/Start';
import { Story } from './components/Story';
import { Splash } from './components/Splash';

// `?user=…&year=…` deep-links a Wrapped; `?demo` runs on made-up data without
// signing in. The OAuth redirect drops the query string, so park it first.
const PARKED = 'wrapped:query';
function readQuery(): URLSearchParams {
  const live = new URLSearchParams(window.location.search);
  if (live.has('code') || live.has('state')) {
    try { return new URLSearchParams(sessionStorage.getItem(PARKED) ?? ''); } catch { return new URLSearchParams(); }
  }
  try { sessionStorage.setItem(PARKED, live.toString()); } catch { /* private mode */ }
  return live;
}
const query = readQuery();
const IS_DEMO = query.has('demo');

function Wrapped({ orders, suggestedName, onSignOut }: { orders: Order[]; suggestedName: string; onSignOut?: () => void }) {
  const years = useMemo(() => availableYears(orders), [orders]);
  const [year, setYear] = useState(() => {
    const q = Number(query.get('year'));
    return years.includes(q) ? q : years[0];
  });
  const wrapped = useMemo(() => buildWrapped(orders, year), [orders, year]);
  const [person, setPerson] = useState<string | null>(() => findPerson(wrapped, query.get('user') ?? ''));
  const stats = person ? wrapped.byPerson.get(person) : undefined;

  if (stats) {
    return <Story key={`${person}-${year}`} stats={stats} wrapped={wrapped} demo={IS_DEMO} onExit={() => setPerson(null)} />;
  }
  return (
    <Start
      wrapped={wrapped}
      year={year}
      onYear={setYear}
      suggestedName={suggestedName}
      demo={IS_DEMO}
      onPick={setPerson}
      onSignOut={onSignOut}
    />
  );
}

function LiveApp() {
  const { isAuthenticated, isLoading, error, login, logout, sdk } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetchOrders(sdk)
      .then((o) => { if (!cancelled) setOrders(o); })
      .catch((e: unknown) => {
        console.error('Loading lunch orders failed:', e);
        if (!cancelled) setLoadError(e instanceof Error ? e.message : 'Could not load the lunch orders.');
      });
    return () => { cancelled = true; };
  }, [isAuthenticated, sdk]);

  if (isLoading) return <Splash title="Warming up the scooter…" />;
  if (!isAuthenticated) {
    return (
      <Splash
        title="Thuisbezorgd Wrapped"
        text={error ?? 'A year of office lunches, unwrapped. Sign in with UiPath to see yours.'}
        action={{ label: 'Sign in with UiPath', onClick: login }}
        link={{ label: 'or peek at the demo', href: '?demo' }}
      />
    );
  }
  if (loadError) {
    return (
      <Splash
        title="The delivery got lost"
        text={`We couldn't read the lunch orders: ${loadError}`}
        action={{ label: 'Try again', onClick: () => window.location.reload() }}
        link={{ label: 'or peek at the demo', href: '?demo' }}
      />
    );
  }
  if (!orders) return <Splash title="Counting your lunches…" />;
  if (!orders.length) {
    return <Splash title="No lunches yet" text="Nobody has ordered through the Lunch Filter extension so far. Go get something tasty." />;
  }
  return <Wrapped orders={orders} suggestedName={signedInName(sdk)} onSignOut={logout} />;
}

export default function App() {
  if (IS_DEMO) return <Wrapped orders={demoOrders()} suggestedName="" />;
  return (
    <AuthProvider>
      <LiveApp />
    </AuthProvider>
  );
}
