import type { UiPath, PaginationCursor } from '@uipath/uipath-typescript/core';
import { Entities } from '@uipath/uipath-typescript/entities';
import type { Order } from './types.ts';

// Tenant-level Data Fabric entity written by the PostLunchOrder API workflow
// (see ../../backend/LunchOrders).
const ENTITY = 'LunchOrder';

/** Field lookup that ignores casing: the API returns `person`, some paths `Person`. */
function field(record: Record<string, unknown>, name: string): string {
  const key = Object.keys(record).find((k) => k.toLowerCase() === name.toLowerCase());
  const v = key ? record[key] : undefined;
  return v == null ? '' : String(v).trim();
}

export function toOrder(record: Record<string, unknown>): Order | null {
  const person = field(record, 'person');
  const slug = field(record, 'restaurantSlug');
  const date = field(record, 'orderDate');
  const orderedAt = Date.parse(field(record, 'orderedAt'));
  if (!person || !slug || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(orderedAt)) return null;
  return { person, slug, restaurant: field(record, 'restaurantName') || slug, date, orderedAt };
}

/** Every lunch order, all years. Loops the cursor: one call returns one page only. */
export async function fetchOrders(sdk: UiPath): Promise<Order[]> {
  const entities = new Entities(sdk);
  const orders: Order[] = [];
  let cursor: PaginationCursor | undefined;
  for (;;) {
    const page = await entities.getRecordsByName(ENTITY, cursor ? { pageSize: 500, cursor } : { pageSize: 500 });
    for (const r of page.items) {
      const o = toOrder(r);
      if (o) orders.push(o);
    }
    if (!page.hasNextPage || !page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return orders;
}

/** Display name of the signed-in user, to prefill the name box. Never used for authorization. */
export function signedInName(sdk: UiPath): string {
  try {
    const part = (sdk.getToken() ?? '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
    const c = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, string | undefined>;
    return [c.first_name, c.last_name].filter(Boolean).join(' ') || [c.given_name, c.family_name].filter(Boolean).join(' ');
  } catch {
    return '';
  }
}
