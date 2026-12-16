import type { AvatarStyleId } from '../types/study';

/**
 * Hero sculptural 3D-inspired vector composition directly translating the reference's
 * forest-green hero aesthetic: layered pink organic sphere cluster, mint curved ribbon,
 * and translucent ice-blue faceted crystal with soft studio depth.
 */
export function HeroSculpturalArtwork() {
  return (
    <svg
      viewBox="0 0 280 180"
      className="h-full w-full max-w-[260px] select-none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="heroPinkOrb" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FCE0F0" />
          <stop offset="52%" stopColor="#F2A7D3" />
          <stop offset="100%" stopColor="#C95E9E" />
        </radialGradient>
        <radialGradient id="heroPinkBubble" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFEBF6" />
          <stop offset="65%" stopColor="#F5B4DA" />
          <stop offset="100%" stopColor="#D46CA9" />
        </radialGradient>
        <linearGradient id="heroMintRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8BF5CA" />
          <stop offset="55%" stopColor="#45CE9A" />
          <stop offset="100%" stopColor="#1B8F69" />
        </linearGradient>
        <linearGradient id="heroIceCrystal" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#DDF6FF" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#94DDF7" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#56B7DB" stopOpacity="0.88" />
        </linearGradient>
        <filter id="heroSoftShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#132A21" floodOpacity="0.32" />
        </filter>
      </defs>

      {/* Subtle ambient light arc */}
      <circle cx="195" cy="72" r="74" fill="#FFFFFF" fillOpacity="0.06" />
      <circle cx="96" cy="128" r="44" fill="#5CE0A8" fillOpacity="0.08" />

      {/* Translucent faceted crystal on left */}
      <g filter="url(#heroSoftShadow)">
        <polygon
          points="72,62 110,74 114,132 82,150 48,128 52,82"
          fill="url(#heroIceCrystal)"
        />
        <polygon points="72,62 110,74 84,106 52,82" fill="#FFFFFF" fillOpacity="0.38" />
        <polygon points="84,106 110,74 114,132 82,150" fill="#5DBADF" fillOpacity="0.4" />
        <polygon points="52,82 84,106 82,150 48,128" fill="#BAEBFB" fillOpacity="0.32" />
      </g>

      {/* Clustered organic berry/sphere on upper right */}
      <g filter="url(#heroSoftShadow)">
        <circle cx="176" cy="64" r="38" fill="url(#heroPinkOrb)" />
        {/* Tactile cluster spheres */}
        <circle cx="152" cy="48" r="11" fill="url(#heroPinkBubble)" />
        <circle cx="172" cy="36" r="12" fill="url(#heroPinkBubble)" />
        <circle cx="194" cy="44" r="11" fill="url(#heroPinkBubble)" />
        <circle cx="144" cy="68" r="11.5" fill="url(#heroPinkBubble)" />
        <circle cx="164" cy="59" r="13" fill="url(#heroPinkBubble)" />
        <circle cx="187" cy="62" r="12" fill="url(#heroPinkBubble)" />
        <circle cx="206" cy="64" r="10.5" fill="url(#heroPinkBubble)" />
        <circle cx="154" cy="86" r="11" fill="url(#heroPinkBubble)" />
        <circle cx="177" cy="83" r="12.5" fill="url(#heroPinkBubble)" />
        <circle cx="199" cy="84" r="10.5" fill="url(#heroPinkBubble)" />
        <circle cx="175" cy="98" r="10" fill="url(#heroPinkBubble)" />
      </g>

      {/* Mint green sculpted curved ribbon sweeping forward */}
      <g filter="url(#heroSoftShadow)">
        <path
          d="M 122 108 C 122 142, 166 156, 202 134 C 234 115, 246 82, 232 68"
          fill="none"
          stroke="url(#heroMintRibbon)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M 122 108 C 122 138, 164 150, 198 131 C 228 114, 240 84, 229 72"
          fill="none"
          stroke="#C2FCE4"
          strokeOpacity="0.45"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>

      {/* Crisp geometric sparkles */}
      <circle cx="128" cy="40" r="3" fill="#FDE68A" fillOpacity="0.85" />
      <circle cx="250" cy="138" r="2.5" fill="#99F6E4" fillOpacity="0.85" />
    </svg>
  );
}

/**
 * 5 sculptural 3D-style subject card illustrations inspired by the reference's
 * Active Courses cards (pink torus, coral cylinders, violet stacked discs, mint prism, ochre arch).
 */
export function SubjectSculpture({ index }: { index: number }) {
  const variant = ((index % 5) + 5) % 5;

  if (variant === 0) {
    // Pink sculptural torus + floating arc
    return (
      <svg viewBox="0 0 140 88" className="h-20 w-32 select-none" aria-hidden="true">
        <defs>
          <radialGradient id="subjTorusPink" cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FF9BD3" />
            <stop offset="55%" stopColor="#EA469E" />
            <stop offset="100%" stopColor="#9C1D64" />
          </radialGradient>
        </defs>
        <ellipse cx="86" cy="74" rx="34" ry="7" fill="#0F172A" fillOpacity="0.08" />
        <path
          d="M 20 56 C 14 48, 24 38, 34 45"
          fill="none"
          stroke="#EA469E"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <circle cx="84" cy="42" r="30" fill="url(#subjTorusPink)" />
        <circle cx="84" cy="42" r="10.5" fill="#F6F7F4" />
        <path
          d="M 64 26 A 24 24 0 0 1 102 26"
          fill="none"
          stroke="#FFD6ED"
          strokeOpacity="0.55"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === 1) {
    // Coral orange stepped cylinders + metallic ring
    return (
      <svg viewBox="0 0 140 88" className="h-20 w-32 select-none" aria-hidden="true">
        <defs>
          <linearGradient id="subjCoralCyl" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFA07A" />
            <stop offset="55%" stopColor="#FF6B3D" />
            <stop offset="100%" stopColor="#C8401B" />
          </linearGradient>
        </defs>
        <ellipse cx="78" cy="74" rx="40" ry="7" fill="#0F172A" fillOpacity="0.08" />
        {/* Fluted white pedestal */}
        <rect x="66" y="34" width="44" height="36" rx="14" fill="#E6E9E4" />
        <rect x="74" y="38" width="6" height="28" rx="3" fill="#D5D9D2" />
        <rect x="86" y="38" width="6" height="28" rx="3" fill="#D5D9D2" />
        <rect x="98" y="38" width="6" height="28" rx="3" fill="#D5D9D2" />
        {/* Three coral rods */}
        <rect x="34" y="20" width="42" height="12" rx="6" transform="rotate(-8 34 20)" fill="url(#subjCoralCyl)" />
        <rect x="30" y="36" width="46" height="12" rx="6" transform="rotate(-6 30 36)" fill="url(#subjCoralCyl)" />
        <rect x="38" y="52" width="40" height="12" rx="6" transform="rotate(-4 38 52)" fill="url(#subjCoralCyl)" />
        {/* Floating slate metallic loop */}
        <rect
          x="92"
          y="10"
          width="24"
          height="12"
          rx="6"
          transform="rotate(-24 92 10)"
          fill="none"
          stroke="#8D9590"
          strokeWidth="4"
        />
      </svg>
    );
  }

  if (variant === 2) {
    // Violet stacked soft cushions + metallic arc
    return (
      <svg viewBox="0 0 140 88" className="h-20 w-32 select-none" aria-hidden="true">
        <defs>
          <linearGradient id="subjVioletStack" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C8B6FF" />
            <stop offset="55%" stopColor="#9474F4" />
            <stop offset="100%" stopColor="#6543C8" />
          </linearGradient>
        </defs>
        <ellipse cx="82" cy="76" rx="36" ry="6" fill="#0F172A" fillOpacity="0.08" />
        <rect x="52" y="54" width="58" height="18" rx="9" transform="rotate(-6 52 54)" fill="url(#subjVioletStack)" />
        <rect x="46" y="36" width="56" height="18" rx="9" transform="rotate(-8 46 36)" fill="url(#subjVioletStack)" />
        <rect x="54" y="18" width="48" height="17" rx="8.5" transform="rotate(-5 54 18)" fill="url(#subjVioletStack)" />
        <rect
          x="18"
          y="24"
          width="24"
          height="12"
          rx="6"
          transform="rotate(14 18 24)"
          fill="none"
          stroke="#8A928E"
          strokeWidth="4"
        />
      </svg>
    );
  }

  if (variant === 3) {
    // Forest emerald & mint architectural blocks
    return (
      <svg viewBox="0 0 140 88" className="h-20 w-32 select-none" aria-hidden="true">
        <defs>
          <linearGradient id="subjMintBlock" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7CF0C2" />
            <stop offset="60%" stopColor="#2D8B6A" />
            <stop offset="100%" stopColor="#1B5642" />
          </linearGradient>
        </defs>
        <ellipse cx="74" cy="76" rx="38" ry="6" fill="#0F172A" fillOpacity="0.08" />
        <rect x="38" y="34" width="38" height="38" rx="12" fill="url(#subjMintBlock)" />
        <circle cx="88" cy="40" r="22" fill="#3F88E5" />
        <circle cx="83" cy="34" r="8" fill="#8CC0FF" fillOpacity="0.65" />
        <circle cx="44" cy="24" r="10" fill="#E5B418" />
      </svg>
    );
  }

  // Ochre & Cobalt kinetic arch
  return (
    <svg viewBox="0 0 140 88" className="h-20 w-32 select-none" aria-hidden="true">
      <defs>
        <linearGradient id="subjOchreArch" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE169" />
          <stop offset="60%" stopColor="#E5B418" />
          <stop offset="100%" stopColor="#B8860B" />
        </linearGradient>
      </defs>
      <ellipse cx="76" cy="76" rx="36" ry="6" fill="#0F172A" fillOpacity="0.08" />
      <path
        d="M 38 66 A 32 32 0 0 1 102 66"
        fill="none"
        stroke="url(#subjOchreArch)"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <circle cx="106" cy="28" r="13" fill="#2D5E4C" />
      <circle cx="38" cy="28" r="9" fill="#EA469E" />
    </svg>
  );
}

/**
 * 4 bespoke illustrated student avatars with cohesive vector portrait styling.
 */
export function StudentAvatar({
  avatarId,
  sizeClass = 'h-10 w-10',
}: {
  avatarId: AvatarStyleId;
  sizeClass?: string;
}) {
  const palette: Record<
    AvatarStyleId,
    { bg: string; shirt: string; hair: string; skin: string; accent: string }
  > = {
    scholar: {
      bg: '#DFECE6',
      shirt: '#2D5E4C',
      hair: '#292524',
      skin: '#F4C6A4',
      accent: '#E5B418',
    },
    botanist: {
      bg: '#FCE7F3',
      shirt: '#8F34E5',
      hair: '#4A2C2A',
      skin: '#D69E76',
      accent: '#45CE9A',
    },
    coder: {
      bg: '#DBEAFE',
      shirt: '#2B6FD9',
      hair: '#1E293B',
      skin: '#F8D4BA',
      accent: '#FF6B3D',
    },
    artist: {
      bg: '#FEF3C7',
      shirt: '#D95B43',
      hair: '#3F271E',
      skin: '#B77B57',
      accent: '#2D5E4C',
    },
  };

  const c = palette[avatarId];

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${sizeClass} rounded-full shrink-0 select-none`}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="32" fill={c.bg} />
      {/* Subtle backdrop accent */}
      <circle cx="50" cy="16" r="8" fill={c.accent} fillOpacity="0.22" />
      {/* Shoulders */}
      <path d="M 11 64 C 13 48, 22 44, 32 44 C 42 44, 51 48, 53 64 Z" fill={c.shirt} />
      {/* Collar */}
      <path d="M 25 44 L 32 51 L 39 44" fill="#FFFFFF" fillOpacity="0.9" />
      {/* Neck */}
      <rect x="27" y="37" width="10" height="9" rx="4" fill={c.skin} />
      {/* Hair back */}
      {avatarId === 'botanist' && (
        <ellipse cx="32" cy="28" rx="17" ry="18" fill={c.hair} />
      )}
      {avatarId === 'artist' && (
        <circle cx="32" cy="14" r="9" fill={c.hair} />
      )}
      {/* Face */}
      <ellipse cx="32" cy="28" rx="13" ry="14.5" fill={c.skin} />
      {/* Hair crown */}
      <path
        d="M 18.5 26 C 19 14, 45 13, 45.5 26 C 42 21, 36 19.5, 29 21 C 23 22, 20 24, 18.5 26 Z"
        fill={c.hair}
      />
      {/* Eyes */}
      <circle cx="27" cy="28.5" r="1.6" fill="#1E293B" />
      <circle cx="37" cy="28.5" r="1.6" fill="#1E293B" />
      {/* Glasses for scholar / coder */}
      {(avatarId === 'scholar' || avatarId === 'coder') && (
        <g stroke="#1E293B" strokeWidth="1.5" fill="none">
          <circle cx="27" cy="28.5" r="4.2" />
          <circle cx="37" cy="28.5" r="4.2" />
          <line x1="31.2" y1="28.5" x2="32.8" y2="28.5" />
        </g>
      )}
      {/* Warm smile */}
      <path
        d="M 28.5 34.2 Q 32 37.2 35.5 34.2"
        fill="none"
        stroke="#7C3F2C"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Subtle cheek warmth */}
      <circle cx="23.5" cy="32" r="2.2" fill="#E96D6D" fillOpacity="0.22" />
      <circle cx="40.5" cy="32" r="2.2" fill="#E96D6D" fillOpacity="0.22" />
    </svg>
  );
}

/**
 * Editorial empty-state study desk & notebook composition.
 */
export function EditorialEmptyIllustration({
  variant = 'analytics',
}: {
  variant?: 'analytics' | 'history' | 'exams' | 'todos';
}) {
  return (
    <svg
      viewBox="0 0 180 96"
      className="mx-auto h-24 w-44 select-none"
      aria-hidden="true"
    >
      <rect x="16" y="14" width="148" height="68" rx="14" fill="#F0F2EC" />
      {variant === 'exams' ? (
        <>
          <rect x="44" y="24" width="56" height="48" rx="8" fill="#FFFFFF" stroke="#D4DBD4" />
          <rect x="44" y="24" width="56" height="14" rx="8" fill="#2D5E4C" />
          <circle cx="58" cy="24" r="3" fill="#E5B418" />
          <circle cx="86" cy="24" r="3" fill="#E5B418" />
          <rect x="54" y="46" width="32" height="5" rx="2.5" fill="#CBD5E1" />
          <rect x="54" y="56" width="22" height="5" rx="2.5" fill="#CBD5E1" />
          <circle cx="122" cy="54" r="18" fill="#8F34E5" fillOpacity="0.18" />
          <circle cx="122" cy="54" r="11" fill="#8F34E5" />
          <path d="M122 48V54L126 57" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : variant === 'todos' ? (
        <>
          <rect x="38" y="22" width="104" height="52" rx="10" fill="#FFFFFF" stroke="#D4DBD4" />
          <rect x="48" y="33" width="12" height="12" rx="4" fill="#2D5E4C" />
          <path d="M51.5 39L53.5 41L57.5 36.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="66" y="36" width="60" height="6" rx="3" fill="#2D5E4C" fillOpacity="0.85" />
          <rect x="48" y="51" width="12" height="12" rx="4" fill="#E6EFEA" stroke="#2D5E4C" strokeWidth="1.5" />
          <rect x="66" y="54" width="46" height="6" rx="3" fill="#CBD5E1" />
          <circle cx="136" cy="30" r="8" fill="#E5B418" fillOpacity="0.9" />
          <circle cx="144" cy="40" r="5" fill="#5CE0A8" />
        </>
      ) : (
        <>
          <rect x="34" y="26" width="112" height="44" rx="10" fill="#FFFFFF" stroke="#D4DBD4" />
          <rect x="46" y="37" width="56" height="7" rx="3.5" fill="#2D5E4C" />
          <rect x="46" y="50" width="84" height="7" rx="3.5" fill="#E2E8F0" />
          <rect x="46" y="50" width="36" height="7" rx="3.5" fill="#E5B418" />
          <circle cx="128" cy="36" r="10" fill="#F2A7D3" />
          <circle cx="136" cy="40" r="6" fill="#45CE9A" />
        </>
      )}
    </svg>
  );
}

/**
 * Cute study cat resting atop stacked hardcover books with warm sparkles,
 * inspired by the Mini Study Timer reference and tuned to StudySprint Pro's palette.
 */
export function StudyCatIllustration({
  mood = 'idle',
  className = 'h-40 w-44',
}: {
  mood?: 'idle' | 'running' | 'paused' | 'completed';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 210 185"
      className={`${className} select-none`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="catBookTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3B82A6" />
          <stop offset="100%" stopColor="#1D5E7E" />
        </linearGradient>
        <linearGradient id="catBookBottom" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#58A8BE" />
          <stop offset="100%" stopColor="#2D5E4C" />
        </linearGradient>
        <linearGradient id="catGingerFur" x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#FBB85C" />
          <stop offset="65%" stopColor="#F2943B" />
          <stop offset="100%" stopColor="#DA7224" />
        </linearGradient>
        <filter id="catBookShadow" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#132A21" floodOpacity="0.14" />
        </filter>
      </defs>

      {/* Subtle warm ambient aura behind cat */}
      <ellipse cx="105" cy="158" rx="76" ry="12" fill="#2D5E4C" fillOpacity="0.1" />

      {/* Four-point study sparkles */}
      <path
        d="M36 44 L39 51 L46 54 L39 57 L36 64 L33 57 L26 54 L33 51 Z"
        fill="#E5B418"
        fillOpacity={mood === 'completed' ? '1' : '0.82'}
      />
      <path
        d="M170 30 L172 35 L177 37 L172 39 L170 44 L168 39 L163 37 L168 35 Z"
        fill="#E5B418"
        fillOpacity={mood === 'completed' ? '1' : '0.72'}
      />
      <circle cx="178" cy="64" r="3" fill="#45CE9A" fillOpacity="0.7" />
      <circle cx="28" cy="84" r="2.5" fill="#F2A7D3" fillOpacity="0.85" />

      {/* Stacked Study Books */}
      <g filter="url(#catBookShadow)">
        {/* Bottom Book */}
        <path
          d="M32 134 L164 134 C170 134 174 138 174 143 L174 152 C174 157 170 160 164 160 L34 160 C27 160 22 155 22 147 C22 139 26 134 32 134 Z"
          fill="url(#catBookBottom)"
        />
        {/* Bottom Book Pages */}
        <rect x="34" y="139" width="134" height="15" rx="5" fill="#FBF9F2" />
        <line x1="42" y1="145" x2="158" y2="145" stroke="#E2DFD3" strokeWidth="1.5" />
        <line x1="42" y1="149.5" x2="148" y2="149.5" stroke="#EAE7DC" strokeWidth="1.2" />
        {/* Bottom Book Spine Edge */}
        <path
          d="M22 147 C22 139 26 134 33 134 L42 134 L42 160 L33 160 C26 160 22 155 22 147 Z"
          fill="#224A3C"
        />

        {/* Top Book */}
        <path
          d="M38 110 L156 110 C162 110 166 114 166 119 L166 128 C166 133 162 136 156 136 L40 136 C33 136 28 131 28 123 C28 115 32 110 38 110 Z"
          fill="url(#catBookTop)"
        />
        {/* Top Book Pages */}
        <rect x="40" y="115" width="120" height="15" rx="5" fill="#FFFDF7" />
        <line x1="48" y1="121" x2="152" y2="121" stroke="#E5E2D7" strokeWidth="1.4" />
        <line x1="48" y1="125.5" x2="142" y2="125.5" stroke="#ECE9DF" strokeWidth="1.2" />
        {/* Top Book Spine */}
        <path
          d="M28 123 C28 115 32 110 39 110 L48 110 L48 136 L39 136 C32 136 28 131 28 123 Z"
          fill="#184C68"
        />
        {/* Bookmark ribbon peeking out */}
        <path d="M138 136 L138 150 L143 146 L148 150 L148 136 Z" fill="#E5B418" />
      </g>

      {/* Cute Cat Curled Body */}
      <g>
        {/* Curled Tail */}
        <path
          d="M143 108 C158 108 164 96 156 88 C150 83 142 89 144 96"
          fill="none"
          stroke="url(#catGingerFur)"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M155 88 C151 84 146 87 145 91"
          fill="none"
          stroke="#FFF7EC"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Rounded Back & Loaf Body */}
        <path
          d="M66 112 C64 90 86 78 114 80 C138 82 150 96 148 112 Z"
          fill="url(#catGingerFur)"
        />
        {/* Cream Back Patch */}
        <path
          d="M108 82 C124 84 136 93 138 111 L115 111 C116 97 113 88 108 82 Z"
          fill="#FFF7EC"
        />

        {/* Cat Ears */}
        <path d="M52 68 L47 41 C47 38 51 37 54 39 L72 54 Z" fill="url(#catGingerFur)" />
        <path d="M53 62 L51 46 L65 56 Z" fill="#FFD1DC" />
        <path d="M106 68 L111 41 C111 38 107 37 104 39 L86 54 Z" fill="url(#catGingerFur)" />
        <path d="M105 62 L107 46 L93 56 Z" fill="#FFD1DC" />

        {/* Cat Head */}
        <ellipse cx="79" cy="77" rx="32" ry="26" fill="url(#catGingerFur)" />

        {/* Cream Face Blaze & Cheeks */}
        <path
          d="M79 52 C83 62 88 68 99 74 C107 79 105 97 94 101 C85 103 73 103 64 101 C53 97 51 79 59 74 C70 68 75 62 79 52 Z"
          fill="#FFF9F0"
        />

        {/* Forehead Tabby Stripes */}
        <path d="M73 53 L75 61" stroke="#C7601B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M79 52 L79 62" stroke="#C7601B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M85 53 L83 61" stroke="#C7601B" strokeWidth="2.5" strokeLinecap="round" />

        {/* Eyes */}
        {mood === 'paused' ? (
          <>
            <circle cx="66" cy="78" r="3.4" fill="#1E293B" />
            <circle cx="67.2" cy="76.8" r="1.1" fill="#FFFFFF" />
            <circle cx="92" cy="78" r="3.4" fill="#1E293B" />
            <circle cx="93.2" cy="76.8" r="1.1" fill="#FFFFFF" />
          </>
        ) : mood === 'completed' ? (
          <>
            <path
              d="M61 79 Q66 73 71 79"
              fill="none"
              stroke="#2D2A32"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M87 79 Q92 73 97 79"
              fill="none"
              stroke="#2D2A32"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            {/* Peaceful sleeping / focusing closed eyes */}
            <path
              d="M61 78 Q66 83 71 78"
              fill="none"
              stroke="#2D2A32"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M87 78 Q92 83 97 78"
              fill="none"
              stroke="#2D2A32"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Rosy Cheeks */}
        <ellipse cx="58" cy="84" rx="4.5" ry="2.6" fill="#F48FB1" fillOpacity="0.45" />
        <ellipse cx="100" cy="84" rx="4.5" ry="2.6" fill="#F48FB1" fillOpacity="0.45" />

        {/* Cute Nose & Smile */}
        <polygon points="79,85 76.5,82.2 81.5,82.2" fill="#E86F7A" />
        <path
          d="M73.5 87.5 Q76.5 90.5 79 86.5 Q81.5 90.5 84.5 87.5"
          fill="none"
          stroke="#4A2E2B"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Whiskers */}
        <g stroke="#B8845B" strokeWidth="1.3" strokeLinecap="round" opacity="0.75">
          <line x1="43" y1="79" x2="54" y2="81" />
          <line x1="42" y1="85" x2="54" y2="85" />
          <line x1="104" y1="81" x2="115" y2="79" />
          <line x1="104" y1="85" x2="116" y2="85" />
        </g>

        {/* Resting Front Paws on Top Book */}
        <ellipse cx="64" cy="109" rx="10" ry="5.5" fill="#FFF9F0" stroke="#F0D8C0" strokeWidth="1" />
        <ellipse cx="94" cy="109" rx="10" ry="5.5" fill="#FFF9F0" stroke="#F0D8C0" strokeWidth="1" />
      </g>
    </svg>
  );
}

