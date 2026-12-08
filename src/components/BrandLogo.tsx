export function BrandLogo({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const isDarkBg = variant === "dark";

  return (
    <div className="inline-flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B1F3B] to-[#1A3B6E] shadow-sm ring-1 ring-amber-400/30">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="h-6 w-6"
        >
          {/* Perisai Anonimitas */}
          <path
            d="M18 4L7 8.5V17.2C7 24.1 11.7 30.3 18 32C24.3 30.3 29 24.1 29 17.2V8.5L18 4Z"
            stroke="#FBBF24"
            strokeWidth="2"
            fill="#0F294D"
          />
          {/* Gelombang Suara Aspirasi */}
          <path
            d="M13 18.5C13 15.7 15.2 13.5 18 13.5C20.8 13.5 23 15.7 23 18.5"
            stroke="#38BDF8"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M15.5 19.5C15.5 18.1 16.6 17 18 17C19.4 17 20.5 18.1 20.5 19.5"
            stroke="#FBBF24"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="18" cy="22" r="2" fill="#FFFFFF" />
        </svg>
      </div>
      <div className="leading-tight">
        <span
          className={`block font-[family-name:var(--font-poppins)] text-base font-bold tracking-tight ${
            isDarkBg ? "text-white" : "text-[#0B1F3B]"
          }`}
        >
          SUARA <span className="text-amber-500">SAINTEK</span>
        </span>
        <span
          className={`block text-[11px] font-medium ${
            isDarkBg ? "text-sky-200/80" : "text-slate-500"
          }`}
        >
          FST UIN SAIZU Purwokerto
        </span>
      </div>
    </div>
  );
}
