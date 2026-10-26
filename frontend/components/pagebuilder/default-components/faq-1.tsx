"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

type Faq1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  items?: FaqItem[];
};

export default function Faq1({
  label,
  title,
  subtitle,
  items,
}: Faq1Props) {
  const [openId, setOpenId] = useState<string | null>((Array.isArray(items) ? items : [])[0]?.id ?? null);

  return (
    <InViewLift delayMs={300}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-4xl">
          <InViewLift delayMs={330}>
            <div className="mb-6 text-center">
              {label ? (
                <div className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
                  {label}
                </div>
              ) : null}
              {title ? (
                <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? <p className="mt-3 text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
            </div>
          </InViewLift>

          <div className="space-y-3">
            {(Array.isArray(items) ? items : []).map((item, index) => {
              const isOpen = openId === item.id;

              return (
                <InViewLift key={item.id} delayMs={370 + index * 65}>
                  <Collapsible
                    open={isOpen}
                    onOpenChange={(open) => setOpenId(open ? item.id : null)}
                    className="overflow-hidden rounded-3xl border border-border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-sm"
                  >
                    <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-sm font-semibold md:px-5">
                      <span>{item.question}</span>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary">
                        <ChevronDown
                          className={`h-4 w-4 text-muted-foreground transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="px-4 pb-4 text-sm leading-7 text-muted-foreground md:px-5 md:pb-5">
                      {item.answer}
                    </CollapsibleContent>
                  </Collapsible>
                </InViewLift>
              );
            })}
          </div>
        </div>
      </section>
    </InViewLift>
  );
}
