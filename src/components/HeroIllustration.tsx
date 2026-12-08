export function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Glow dekoratif */}
      <div
        aria-hidden="true"
        className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-sky-400/20 via-amber-400/15 to-transparent blur-2xl"
      />

      <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0F294D]/90 p-6 shadow-2xl backdrop-blur-sm">
        <svg
          viewBox="0 0 460 340"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full"
          role="img"
          aria-label="Ilustrasi komunikasi digital anonim mahasiswa dan fasilitas kampus Saintek"
        >
          {/* Latar grid halus */}
          <rect width="460" height="340" rx="20" fill="#0B1F3B" />
          <circle cx="390" cy="60" r="70" fill="#1E4B8A" fillOpacity="0.35" />
          <circle cx="70" cy="285" r="85" fill="#0284C7" fillOpacity="0.16" />

          {/* Siluet Gedung Kampus Saintek */}
          <rect
            x="44"
            y="148"
            width="160"
            height="142"
            rx="12"
            fill="#13315C"
            stroke="#38BDF8"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
          <rect x="64" y="128" width="120" height="22" rx="6" fill="#1E4B8A" />
          <rect x="86" y="135" width="76" height="8" rx="4" fill="#FBBF24" />
          {/* Jendela gedung */}
          <rect x="64" y="168" width="24" height="20" rx="4" fill="#38BDF8" fillOpacity="0.35" />
          <rect x="98" y="168" width="24" height="20" rx="4" fill="#FBBF24" fillOpacity="0.55" />
          <rect x="132" y="168" width="24" height="20" rx="4" fill="#38BDF8" fillOpacity="0.35" />
          <rect x="166" y="168" width="20" height="20" rx="4" fill="#38BDF8" fillOpacity="0.25" />

          <rect x="64" y="202" width="24" height="20" rx="4" fill="#38BDF8" fillOpacity="0.25" />
          <rect x="98" y="202" width="24" height="20" rx="4" fill="#38BDF8" fillOpacity="0.4" />
          <rect x="132" y="202" width="24" height="20" rx="4" fill="#FBBF24" fillOpacity="0.45" />
          <rect x="166" y="202" width="20" height="20" rx="4" fill="#38BDF8" fillOpacity="0.35" />

          {/* Pintu kampus */}
          <rect x="104" y="242" width="40" height="48" rx="6" fill="#071426" stroke="#38BDF8" strokeOpacity="0.4" />

          {/* Kartu Aspirasi Digital Melayang */}
          <rect
            x="196"
            y="54"
            width="224"
            height="130"
            rx="16"
            fill="#FFFFFF"
          />
          <rect x="214" y="72" width="84" height="20" rx="10" fill="#FEF3C7" />
          <circle cx="226" cy="82" r="4" fill="#D97706" />
          <rect x="236" y="79" width="50" height="6" rx="3" fill="#B45309" />

          {/* Badge Status Terverifikasi */}
          <rect x="332" y="72" width="70" height="20" rx="10" fill="#E0F2FE" />
          <rect x="344" y="79" width="46" height="6" rx="3" fill="#0369A1" />

          {/* Baris teks kartu */}
          <rect x="214" y="106" width="180" height="10" rx="5" fill="#0B1F3B" />
          <rect x="214" y="125" width="152" height="8" rx="4" fill="#94A3B8" />
          <rect x="214" y="140" width="120" height="8" rx="4" fill="#CBD5E1" />

          {/* Kode Pelacakan */}
          <rect x="214" y="158" width="108" height="14" rx="7" fill="#F1F5F9" />
          <rect x="224" y="162" width="88" height="6" rx="3" fill="#0284C7" />

          {/* Perisai Privasi Anonim */}
          <rect
            x="232"
            y="204"
            width="188"
            height="86"
            rx="16"
            fill="#0F2D56"
            stroke="#FBBF24"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <path
            d="M266 226L250 232.5V245.5C250 255.8 256.8 265 266 267.5C275.2 265 282 255.8 282 245.5V232.5L266 226Z"
            fill="#1E4B8A"
            stroke="#FBBF24"
            strokeWidth="2"
          />
          <path
            d="M260 247L264.5 251.5L273 242"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="296" y="232" width="96" height="9" rx="4.5" fill="#FFFFFF" />
          <rect x="296" y="248" width="108" height="7" rx="3.5" fill="#7DD3FC" fillOpacity="0.7" />
          <rect x="296" y="261" width="76" height="7" rx="3.5" fill="#FBBF24" fillOpacity="0.75" />

          {/* Garis koneksi digital */}
          <path
            d="M170 132C170 96 196 96 196 96"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="5 5"
          />
          <circle cx="170" cy="132" r="4" fill="#FBBF24" />
        </svg>
      </div>
    </div>
  );
}
