import { cn } from "@/lib/utils";

export function CoinEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7", className)}
    >
      <circle cx="16" cy="16" r="14" fill="#E59A54" fillOpacity="0.18" />
      <circle
        cx="16"
        cy="16"
        r="11"
        fill="#E59A54"
        stroke="#F6C68E"
        strokeWidth="1.5"
      />
      <circle cx="16" cy="16" r="7.2" stroke="#5E370D" strokeWidth="1.2" strokeDasharray="2 2" />
      <path
        d="M16 11V21M13.5 13.5H17.2C18.2 13.5 19 14.2 19 15.1C19 16 18.2 16.7 17.2 16.7H14.8C13.8 16.7 13 17.4 13 18.3C13 19.2 13.8 19.9 14.8 19.9H18.5"
        stroke="#3A2004"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GrowthSparkEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7", className)}
    >
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#B8E62E" fillOpacity="0.14" />
      <path
        d="M7 21L13 15L17.5 19L25 10.5"
        stroke="#B8E62E"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 10.5H25V15"
        stroke="#B8E62E"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="13" cy="15" r="2.2" fill="#39B98A" />
      <circle cx="25" cy="10.5" r="2.2" fill="#F4F4F0" />
    </svg>
  );
}

export function GuildOrbitEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-8", className)}
    >
      <rect x="2" y="2" width="32" height="32" rx="9" fill="#4F8EF7" fillOpacity="0.14" />
      <circle cx="18" cy="18" r="9.5" stroke="#4F8EF7" strokeWidth="1.6" strokeDasharray="3 3" />
      <circle cx="18" cy="18" r="4" fill="#39B98A" />
      <circle cx="25.5" cy="12" r="2.8" fill="#E59A54" />
      <circle cx="10.5" cy="23.5" r="2.8" fill="#B8E62E" />
    </svg>
  );
}

export function PrivacyShieldEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7", className)}
    >
      <path
        d="M16 3L26 7V15.2C26 21.4 21.7 26.8 16 28.5C10.3 26.8 6 21.4 6 15.2V7L16 3Z"
        fill="#39B98A"
        fillOpacity="0.18"
        stroke="#39B98A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M12.2 16L14.8 18.6L20 13.4"
        stroke="#B8E62E"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
