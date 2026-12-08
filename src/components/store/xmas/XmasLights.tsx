/**
 * Guirnalda de luces colgando del borde inferior del menú. Ampolletas de CSS
 * que titilan desfasadas; con movimiento reducido quedan encendidas quietas.
 */
const COLORS = ['#E8283F', '#F2C14E', '#2FAE6B', '#4B9BF0', '#F4F6F8'];
const BULBS = 48;

export function XmasLights() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-4 overflow-hidden">
      {/* El cable: una curva suave repetida a lo ancho. */}
      <svg className="absolute inset-x-0 top-0 h-2 w-full" preserveAspectRatio="none" viewBox="0 0 100 4">
        <path
          d="M0 0 Q 2.083 3 4.166 0 T 8.333 0 T 12.5 0 T 16.666 0 T 20.833 0 T 25 0 T 29.166 0 T 33.333 0 T 37.5 0 T 41.666 0 T 45.833 0 T 50 0 T 54.166 0 T 58.333 0 T 62.5 0 T 66.666 0 T 70.833 0 T 75 0 T 79.166 0 T 83.333 0 T 87.5 0 T 91.666 0 T 95.833 0 T 100 0"
          fill="none"
          stroke="#2A3038"
          strokeWidth="0.35"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="absolute inset-x-0 top-0 flex justify-around">
        {Array.from({ length: BULBS }, (_, i) => {
          const color = COLORS[i % COLORS.length];
          // En el celular va una de cada dos: con 48 quedarían apretadas.
          return (
            <span
              key={i}
              className={`mt-[3px] block h-[7px] w-[5px] animate-twinkle rounded-b-full rounded-t-[2px] ${i % 2 ? 'hidden sm:block' : ''}`}
              style={{
                background: color,
                boxShadow: `0 0 6px 1px ${color}99`,
                animationDelay: `${(i * 0.37) % 2.4}s`,
                animationDuration: `${2 + (i % 3) * 0.6}s`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
