export interface Order {
  person: string;
  slug: string;
  restaurant: string;
  /** Lunch day in Europe/Amsterdam, YYYY-MM-DD */
  date: string;
  /** Epoch ms the order was placed */
  orderedAt: number;
}
