import type * as React from "react";

type BrandIconProps = React.SVGProps<SVGSVGElement>;

export function WhatsappBrandIcon({ className = "size-4", ...props }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.77.46 3.49 1.34 5.01L2 22l5.12-1.34A9.96 9.96 0 0 0 12.03 22C17.55 22 22.04 17.52 22.04 12S17.55 2 12.03 2Zm5.84 14.12c-.25.7-1.45 1.33-2 1.41-.51.08-1.15.11-1.86-.12-.43-.14-.99-.32-1.71-.63-3.01-1.3-4.97-4.34-5.12-4.54-.15-.2-1.22-1.63-1.22-3.11 0-1.48.77-2.21 1.05-2.51.28-.3.61-.38.81-.38.2 0 .41.01.59.01.19.01.44-.07.69.53.25.6.86 2.08.93 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.63.18.3.79 1.3 1.7 2.11 1.17 1.04 2.16 1.36 2.46 1.51.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.68-.15.28.1 1.77.83 2.07.98.3.15.51.23.58.35.08.13.08.73-.17 1.43Z" />
    </svg>
  );
}

export function InstagramBrandIcon({ className = "size-4", ...props }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function TiktokBrandIcon({ className = "size-4", ...props }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.3 0 .6.04.88.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4c-.36 0-.71-.03-1.04-.1Z" />
    </svg>
  );
}

export function FacebookBrandIcon({ className = "size-4", ...props }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.13A22.7 22.7 0 0 0 14.31 3c-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.78V21h3.32Z" />
    </svg>
  );
}

export function SocialPlatformIcon({
  platform,
  className = "size-4",
}: {
  platform: string;
  className?: string;
}) {
  const normalized = platform.trim().toLowerCase();
  if (normalized === "instagram") return <InstagramBrandIcon className={className} />;
  if (normalized === "tiktok") return <TiktokBrandIcon className={className} />;
  if (normalized === "facebook") return <FacebookBrandIcon className={className} />;
  return <WhatsappBrandIcon className={className} />;
}
