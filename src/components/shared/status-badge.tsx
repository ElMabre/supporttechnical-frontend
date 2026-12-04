import type * as React from "react";
import {
  ArrowBendUpRight,
  Camera,
  ChatCircle,
  CheckCircle,
  Clock,
  Coins,
  Cube,
  CurrencyCircleDollar,
  Eye,
  EyeSlash,
  Globe,
  Lock,
  MagnifyingGlass,
  Package,
  Prohibit,
  SealCheck,
  ShoppingBag,
  Sparkle,
  Storefront,
  Tray,
  Truck,
  Wrench,
  XCircle,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type {
  DeliveryMode,
  GalleryStatus,
  OrderStatus,
  PartSourceType,
  PaymentStatus,
  PhotoStage,
  ReviewRequestStatus,
} from "@/lib/domain/enums";
import {
  DELIVERY_MODE_SHORT_LABELS,
  GALLERY_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PART_SOURCE_LABELS,
  PAYMENT_STATUS_LABELS,
  PHOTO_STAGE_LABELS,
  REVIEW_REQUEST_STATUS_LABELS,
} from "@/lib/domain/labels";

const BASE_BADGE_CLASS =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-tight whitespace-nowrap";

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
  { className: string; icon: React.ReactNode }
> = {
  RECEIVED: {
    className: "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]",
    icon: <Tray className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  DIAGNOSING: {
    className: "bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]",
    icon: <MagnifyingGlass className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  AWAITING_APPROVAL: {
    className: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]",
    icon: <Clock className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  AWAITING_PART: {
    className: "bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]",
    icon: <Package className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  IN_PROGRESS: {
    className: "bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]",
    icon: <Wrench className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  READY_FOR_PICKUP: {
    className: "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]",
    icon: <CheckCircle className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  DELIVERED: {
    className: "bg-[#CCFBF1] text-[#115E59] border-[#5EEAD4]",
    icon: <SealCheck className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  CANCELLED: {
    className: "bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]",
    icon: <XCircle className="size-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const style = ORDER_STATUS_STYLES[status];
  return (
    <span className={cn(BASE_BADGE_CLASS, style.className, className)}>
      {style.icon}
      <span>{ORDER_STATUS_LABELS[status]}</span>
    </span>
  );
}

const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  { className: string; icon: React.ReactNode }
> = {
  PENDING: {
    className: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
    icon: (
      <CurrencyCircleDollar className="size-3.5 shrink-0" aria-hidden="true" />
    ),
  },
  PARTIAL: {
    className: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]",
    icon: <Coins className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  PAID: {
    className: "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]",
    icon: <SealCheck className="size-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const style = PAYMENT_STATUS_STYLES[status];
  return (
    <span className={cn(BASE_BADGE_CLASS, style.className, className)}>
      {style.icon}
      <span>{PAYMENT_STATUS_LABELS[status]}</span>
    </span>
  );
}

const REVIEW_STATUS_STYLES: Record<
  ReviewRequestStatus,
  { className: string; icon: React.ReactNode }
> = {
  NEW: {
    className: "bg-[#DBEAFE] text-[#1E40AF] border-[#93C5FD]",
    icon: <Sparkle className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  CONTACTED: {
    className: "bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]",
    icon: <ChatCircle className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  CONVERTED: {
    className: "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]",
    icon: <ArrowBendUpRight className="size-3.5 shrink-0" aria-hidden="true" />,
  },
  DISCARDED: {
    className: "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
    icon: <Prohibit className="size-3.5 shrink-0" aria-hidden="true" />,
  },
};

export function ReviewRequestStatusBadge({
  status,
  className,
}: {
  status: ReviewRequestStatus;
  className?: string;
}) {
  const style = REVIEW_STATUS_STYLES[status];
  return (
    <span className={cn(BASE_BADGE_CLASS, style.className, className)}>
      {style.icon}
      <span>{REVIEW_REQUEST_STATUS_LABELS[status]}</span>
    </span>
  );
}

export function DeliveryModeBadge({
  mode,
  className,
}: {
  mode: DeliveryMode;
  className?: string;
}) {
  const isInPerson = mode === "IN_PERSON";
  return (
    <span
      className={cn(
        BASE_BADGE_CLASS,
        isInPerson
          ? "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]"
          : "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
        className
      )}
    >
      {isInPerson ? (
        <Storefront className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Truck className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{DELIVERY_MODE_SHORT_LABELS[mode]}</span>
    </span>
  );
}

export function PartSourceBadge({
  sourceType,
  className,
}: {
  sourceType: PartSourceType;
  className?: string;
}) {
  const isInventory = sourceType === "INVENTORY";
  return (
    <span
      className={cn(
        BASE_BADGE_CLASS,
        isInventory
          ? "bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]"
          : "bg-[#FFEDD5] text-[#9A3412] border-[#FDBA74]",
        className
      )}
    >
      {isInventory ? (
        <Cube className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <ShoppingBag className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{PART_SOURCE_LABELS[sourceType]}</span>
    </span>
  );
}

export function PhotoStageBadge({
  stage,
  className,
}: {
  stage: PhotoStage;
  className?: string;
}) {
  const isBefore = stage === "BEFORE";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-xs)] px-2 py-0.5 text-xs font-semibold uppercase tracking-wide whitespace-nowrap",
        isBefore
          ? "bg-[#0F172A] text-white"
          : "bg-[#065F46] text-white",
        className
      )}
    >
      {isBefore ? (
        <Camera className="size-3 shrink-0" aria-hidden="true" />
      ) : (
        <Sparkle className="size-3 shrink-0" aria-hidden="true" />
      )}
      <span>{PHOTO_STAGE_LABELS[stage]}</span>
    </span>
  );
}

export function PhotoVisibilityBadge({
  isPublic,
  className,
}: {
  isPublic: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        BASE_BADGE_CLASS,
        isPublic
          ? "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]"
          : "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
        className
      )}
    >
      {isPublic ? (
        <Globe className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Lock className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{isPublic ? "Apta público" : "Privada"}</span>
    </span>
  );
}

export function GalleryStatusBadge({
  status,
  className,
}: {
  status: GalleryStatus;
  className?: string;
}) {
  const isPublished = status === "PUBLISHED";
  return (
    <span
      className={cn(
        BASE_BADGE_CLASS,
        isPublished
          ? "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]"
          : "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
        className
      )}
    >
      {isPublished ? (
        <Eye className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <EyeSlash className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{GALLERY_STATUS_LABELS[status]}</span>
    </span>
  );
}
