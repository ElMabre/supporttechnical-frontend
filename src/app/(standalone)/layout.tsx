import type * as React from "react";

export default function StandaloneLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[100svh] flex-col bg-[#0B1120] text-slate-100 selection:bg-[#0F80F7]/30 selection:text-white">
      {children}
    </div>
  );
}
