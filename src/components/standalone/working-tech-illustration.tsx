export function WorkingTechIllustration() {
  return (
    <div className="mx-auto w-full max-w-[440px]">
      <svg
        viewBox="0 0 420 310"
        fill="none"
        role="img"
        aria-label="Ilustración de un técnico desarrollador trabajando en su computador"
        className="h-auto w-full"
      >
        <defs>
          <linearGradient
            id="screenGlow"
            x1="262"
            y1="168"
            x2="178"
            y2="210"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#3898FF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#3898FF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Fondo suave para enmarcar la escena */}
        <circle
          cx="214"
          cy="168"
          r="122"
          fill="#0F172A"
          stroke="#1E293B"
          strokeWidth="1.5"
        />

        {/* Repisa pequeña de taller arriba a la izquierda */}
        <g aria-hidden="true">
          <rect x="64" y="96" width="66" height="5" rx="2.5" fill="#1E293B" />
          {/* Libros / manuales */}
          <rect x="70" y="74" width="9" height="22" rx="1.5" fill="#334155" />
          <rect x="81" y="78" width="8" height="18" rx="1.5" fill="#0F80F7" />
          <rect x="91" y="72" width="10" height="24" rx="1.5" fill="#1E293B" stroke="#334155" strokeWidth="1" />
          {/* Pequeña llave técnica de taller */}
          <path
            d="M114 82.5a4.5 4.5 0 1 0 3.2 4.3h7.8v-3h-7.8a4.5 4.5 0 0 0-3.2-1.3Z"
            fill="#64748B"
          />
          <circle cx="113" cy="86.8" r="1.7" fill="#0F172A" />
        </g>

        {/* Luz suave proyectada por el monitor */}
        <polygon
          points="254,132 174,166 196,254 254,212"
          fill="url(#screenGlow)"
        />

        {/* Silla de escritorio detrás del técnico */}
        <rect
          x="96"
          y="156"
          width="26"
          height="74"
          rx="12"
          fill="#162238"
          stroke="#334155"
          strokeWidth="1.5"
        />
        <rect x="106" y="230" width="8" height="30" rx="3" fill="#1E293B" />

        {/* Taza de café sobre el escritorio con vapor animado */}
        <g aria-hidden="true">
          <path
            d="M68 228 C 65 222, 72 218, 69 212"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="wip-steam-1"
          />
          <path
            d="M76 228 C 73 221, 80 217, 77 210"
            stroke="#94A3B8"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="wip-steam-2"
          />
          <path
            d="M60 239 C 52 239, 52 252, 60 252"
            stroke="#475569"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect
            x="60"
            y="234"
            width="24"
            height="26"
            rx="4"
            fill="#1E293B"
            stroke="#334155"
            strokeWidth="1.5"
          />
          <rect x="60" y="243" width="24" height="5" fill="#0F80F7" />
        </g>

        {/* Brazo trasero (derecho) y mano tecleando */}
        <g className="wip-hand-right">
          <path
            d="M174 188 C 190 202, 198 224, 214 238 L 228 248"
            stroke="#17253D"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="231" cy="249" r="6.5" fill="#E6B68F" />
        </g>

        {/* Torso / polerón técnico */}
        <path
          d="M126 260 L 132 184 C 134 170, 146 164, 162 164 C 178 164, 189 172, 191 188 L 194 260 Z"
          fill="#1E293B"
          stroke="#334155"
          strokeWidth="1.5"
        />
        {/* Capucha descansando detrás del cuello */}
        <path
          d="M134 166 C 122 168, 120 182, 134 186 L 154 176 Z"
          fill="#17253D"
        />
        {/* Detalle azul del cuello / cierre del polerón */}
        <path
          d="M158 166 L 166 196"
          stroke="#3898FF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Bolsillo / insignia mínima en el pecho */}
        <rect x="171" y="192" width="10" height="3.5" rx="1.75" fill="#3898FF" />

        {/* Cuello */}
        <rect x="154" y="145" width="16" height="22" rx="7" fill="#E6B68F" />

        {/* Cabeza animada (asentimiento suave mientras trabaja) */}
        <g className="wip-head-bob">
          {/* Base del rostro */}
          <rect x="139" y="96" width="52" height="56" rx="25" fill="#F2C6A0" />
          {/* Oreja */}
          <circle cx="141" cy="126" r="6" fill="#E6B68F" />
          {/* Cabello limpio y moderno */}
          <path
            d="M138 119 C 136 96, 155 88, 178 93 C 191 96, 196 105, 192 113 C 181 104, 160 105, 146 116 Z"
            fill="#0F172A"
          />
          <path
            d="M150 96 C 162 92, 176 94, 184 100"
            stroke="#334155"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Lentes */}
          <rect
            x="164"
            y="116"
            width="13"
            height="11"
            rx="3.5"
            fill="#0B1120"
            fillOpacity="0.14"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <rect
            x="180"
            y="116"
            width="12"
            height="11"
            rx="3.5"
            fill="#0B1120"
            fillOpacity="0.14"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <line
            x1="177"
            y1="121"
            x2="180"
            y2="121"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <line
            x1="145"
            y1="120"
            x2="164"
            y2="120"
            stroke="#0F172A"
            strokeWidth="2"
          />

          {/* Ojos con parpadeo natural */}
          <g className="wip-eyes">
            <circle cx="171" cy="121.5" r="2.1" fill="#0F172A" />
            <circle cx="186" cy="121.5" r="2.1" fill="#0F172A" />
          </g>

          {/* Expresión tranquila / concentrada */}
          <path
            d="M174 136 Q 180 139.5 185 135.5"
            stroke="#A16E4B"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Audífonos de estudio / dev */}
          <path
            d="M141 122 C 139 88, 187 86, 189 109"
            stroke="#334155"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <rect
            x="133"
            y="114"
            width="13"
            height="22"
            rx="6"
            fill="#0F172A"
            stroke="#3898FF"
            strokeWidth="2"
          />
          <rect x="137" y="120" width="4" height="10" rx="2" fill="#3898FF" />
        </g>

        {/* Brazo delantero (izquierdo) y mano tecleando */}
        <g className="wip-hand-left">
          <path
            d="M144 190 C 142 218, 152 240, 174 246 L 208 250"
            stroke="#26354D"
            strokeWidth="16"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="212" cy="250" r="6.8" fill="#F2C6A0" />
        </g>

        {/* Teclado y mouse sobre el escritorio */}
        <rect
          x="198"
          y="253"
          width="62"
          height="7"
          rx="3"
          fill="#334155"
        />
        <rect x="204" y="251.5" width="50" height="2" rx="1" fill="#475569" />
        <rect
          x="268"
          y="254"
          width="16"
          height="6"
          rx="3"
          fill="#334155"
        />

        {/* Monitor principal */}
        <g>
          {/* Base y soporte */}
          <rect x="309" y="214" width="10" height="40" fill="#1E293B" />
          <rect x="292" y="253" width="44" height="7" rx="3.5" fill="#334155" />

          {/* Marco del monitor */}
          <rect
            x="252"
            y="124"
            width="124"
            height="92"
            rx="9"
            fill="#1E293B"
            stroke="#334155"
            strokeWidth="2"
          />
          {/* Pantalla interior */}
          <rect x="259" y="131" width="110" height="76" rx="5" fill="#0B1120" />

          {/* Barra superior mínima de ventana */}
          <circle cx="267" cy="138" r="2" fill="#475569" />
          <circle cx="274" cy="138" r="2" fill="#475569" />
          <circle cx="281" cy="138" r="2" fill="#475569" />
          <line
            x1="259"
            y1="144"
            x2="369"
            y2="144"
            stroke="#1E293B"
            strokeWidth="1"
          />

          {/* Líneas de código / diseño animándose en pantalla */}
          <rect x="267" y="152" width="32" height="4" rx="2" fill="#3898FF" />
          <rect x="304" y="152" width="22" height="4" rx="2" fill="#334155" />

          <rect x="275" y="162" width="46" height="4" rx="2" fill="#475569" />
          <rect x="326" y="162" width="18" height="4" rx="2" fill="#34D399" />

          <rect
            x="275"
            y="172"
            width="58"
            height="4"
            rx="2"
            fill="#3898FF"
            className="wip-code-line"
          />

          <rect
            x="275"
            y="182"
            width="42"
            height="4"
            rx="2"
            fill="#64748B"
            className="wip-code-line-delay"
          />

          <rect x="267" y="192" width="24" height="4" rx="2" fill="#334155" />
          <rect
            x="295"
            y="191"
            width="5"
            height="6"
            rx="1"
            fill="#3898FF"
            className="wip-caret"
          />

          {/* Indicador LED discreto del monitor */}
          <circle cx="314" cy="211.5" r="1.5" fill="#3898FF" />
        </g>

        {/* Superficie del escritorio */}
        <rect x="34" y="260" width="352" height="10" rx="5" fill="#1E293B" />
        <rect
          x="64"
          y="270"
          width="292"
          height="4"
          rx="2"
          fill="#060A14"
          opacity="0.7"
        />
      </svg>
    </div>
  );
}
