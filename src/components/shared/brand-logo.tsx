import { cn } from "@/lib/utils";

interface BrandLogoProps {
  businessName?: string;
  logoUrl?: string | null;
  surface?: "light" | "dark";
  size?: "sm" | "md";
  className?: string;
}

export function formatBrandDomain(businessName: string): string {
  const trimmed = businessName.trim() || "SupportTechnical";
  return trimmed.toLowerCase().endsWith(".cl") ? trimmed : `${trimmed}.cl`;
}

function splitWordmark(businessName: string): { base: string; tld: string } {
  const domain = formatBrandDomain(businessName);
  return {
    base: domain.slice(0, -3),
    tld: domain.slice(-3),
  };
}

export function BrandLogo({
  businessName = "SupportTechnical",
  logoUrl = null,
  surface = "light",
  size = "md",
  className,
}: BrandLogoProps) {
  const { base, tld } = splitWordmark(businessName);
  const isDark = surface === "dark";
  const resolvedSrc =
    isDark && (!logoUrl || logoUrl === "/brand/logo-st.png")
      ? "/brand/logo-st-dark.png"
      : logoUrl || "/brand/logo-st.png";

  const imageSizeClass = size === "sm" ? "size-8" : "size-9";
  const imagePixelSize = size === "sm" ? 32 : 36;
  const textSizeClass = size === "sm" ? "text-base" : "text-lg";

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt=""
        aria-hidden="true"
        width={imagePixelSize}
        height={imagePixelSize}
        className={cn(
          imageSizeClass,
          "shrink-0 object-contain",
          !isDark && "mix-blend-multiply"
        )}
      />
      <span
        className={cn(
          "truncate font-heading font-bold tracking-tight",
          textSizeClass,
          isDark ? "text-white" : "text-brand-slate"
        )}
      >
        {base}
        <span className={isDark ? "text-[#3898FF]" : "text-cta"}>{tld}</span>
      </span>
    </span>
  );
}
