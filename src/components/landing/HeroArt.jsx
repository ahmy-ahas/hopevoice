export default function HeroArt({ className = '' }) {
  return (
    <div className={`relative w-full max-w-lg mx-auto bg-navy-tint/60 rounded-dev border-2 border-ink p-4 sm:p-6 shadow-dev select-none pointer-events-none ${className}`} aria-hidden="true">
      <svg viewBox="0 0 520 320" className="w-full h-auto overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="keycap-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="0" floodColor="#1D2421" />
          </filter>
          <filter id="navy-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="0" floodColor="#0B1B33" />
          </filter>
        </defs>

        {/* Central Eye Instrument */}
        <g transform="translate(140, 75)">
          {/* Eye Outline Sclera */}
          <path
            d="M 10 85 C 60 20, 180 20, 230 85 C 180 150, 60 150, 10 85 Z"
            fill="#FFFFFF"
            stroke="#1D2421"
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Iris */}
          <circle cx="120" cy="85" r="46" fill="#12294A" />

          {/* Pupil */}
          <circle cx="120" cy="85" r="24" fill="#0B1B33" />

          {/* Catchlight */}
          <circle cx="112" cy="77" r="6" fill="#FFFFFF" opacity="0.9" />

          {/* Conic Gaze Dwell Ring around Iris */}
          <circle
            cx="120"
            cy="85"
            r="53"
            stroke="#0B1B33"
            strokeWidth="5"
            strokeOpacity="0.35"
            fill="none"
          />
          <circle
            cx="120"
            cy="85"
            r="53"
            stroke="#E0A53A"
            strokeWidth="5"
            strokeDasharray="240 100"
            strokeDashoffset="30"
            strokeLinecap="round"
            fill="none"
          />
        </g>

        {/* Keycap A (Top Left) */}
        <g transform="translate(30, 25)" filter="url(#keycap-shadow)">
          <rect width="48" height="48" rx="6" fill="#F6F3EC" stroke="#1D2421" strokeWidth="2.5" />
          <text x="24" y="32" textAnchor="middle" fill="#1D2421" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="20">A</text>
        </g>

        {/* Keycap B (Top Left inner) */}
        <g transform="translate(90, 25)" filter="url(#keycap-shadow)">
          <rect width="48" height="48" rx="6" fill="#FFFFFF" stroke="#1D2421" strokeWidth="2.5" />
          <text x="24" y="32" textAnchor="middle" fill="#1D2421" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="20">B</text>
        </g>

        {/* Keycap E (Top Right - Gazed Active Key) */}
        <g transform="translate(420, 35)" filter="url(#keycap-shadow)">
          <rect width="56" height="56" rx="6" fill="#E0A53A" stroke="#1D2421" strokeWidth="2.5" />
          <text x="28" y="37" textAnchor="middle" fill="#0B1B33" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="24">E</text>
          {/* Subtle Gaze focus ring */}
          <rect x="-4" y="-4" width="64" height="64" rx="8" fill="none" stroke="#E0A53A" strokeWidth="2" strokeDasharray="6 3" />
        </g>

        {/* Keycap Speak (Bottom Left) */}
        <g transform="translate(40, 230)" filter="url(#navy-shadow)">
          <rect width="90" height="48" rx="6" fill="#12294A" stroke="#1D2421" strokeWidth="2.5" />
          <text x="45" y="31" textAnchor="middle" fill="#F6F3EC" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="15">SPEAK</text>
        </g>

        {/* Keycap Y (Bottom Right inner) */}
        <g transform="translate(390, 235)" filter="url(#keycap-shadow)">
          <rect width="48" height="48" rx="6" fill="#FFFFFF" stroke="#1D2421" strokeWidth="2.5" />
          <text x="24" y="32" textAnchor="middle" fill="#1D2421" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="20">Y</text>
        </g>

        {/* Keycap Z (Bottom Right) */}
        <g transform="translate(450, 235)" filter="url(#keycap-shadow)">
          <rect width="48" height="48" rx="6" fill="#F6F3EC" stroke="#1D2421" strokeWidth="2.5" />
          <text x="24" y="32" textAnchor="middle" fill="#1D2421" fontFamily="Manrope, sans-serif" fontWeight="800" fontSize="20">Z</text>
        </g>
      </svg>
    </div>
  )
}
