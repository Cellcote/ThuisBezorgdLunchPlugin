const FOOD = ['🍣', '🍕', '🌮', '🥗', '🍔', '🍜', '🥪', '🍩', '🥡', '🍝', '🥙', '🍟'];

/** Slow-drifting food emoji behind a slide. Purely decorative. */
export function FoodRain({ count = 12 }: { count?: number }) {
  return (
    <div className="food-rain" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37 + 8) % 92}%`,
            top: `${(i * 53 + 5) % 90}%`,
            fontSize: `${1.6 + ((i * 7) % 5) * 0.45}rem`,
            animationDelay: `${-((i * 1.7) % 9)}s`,
            animationDuration: `${7 + (i % 5) * 1.5}s`,
          }}
        >
          {FOOD[i % FOOD.length]}
        </span>
      ))}
    </div>
  );
}
