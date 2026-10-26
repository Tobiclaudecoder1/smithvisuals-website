import { Card, CardContent } from "@/components/ui/card";

export type AnimatedKpiCounterStyle1Item = {
  id: string;
  value: string;
  label: string;
};

export type AnimatedKpiCounterStyle1Props = {
  items?: AnimatedKpiCounterStyle1Item[];
};

const fallbackItems: AnimatedKpiCounterStyle1Item[] = [
  { id: "ak1", value: "+37%", label: "Effizienz" },
  { id: "ak2", value: "-18%", label: "Kosten" },
  { id: "ak3", value: "4.9", label: "Rating" },
  { id: "ak4", value: "24h", label: "Feedback" },
];

export default function AnimatedKpiCounterStyle1({ items = fallbackItems }: AnimatedKpiCounterStyle1Props) {
  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, index) => (
        <Card key={item.id} className="overflow-hidden border-border/60">
          <CardContent className="relative p-6">
            <div className="pointer-events-none absolute inset-0 animate-pulse bg-linear-to-br from-primary/10 via-transparent to-primary/5" style={{ animationDelay: `${index * 120}ms` }} />
            <p className="relative text-4xl font-semibold tracking-tight">{item.value}</p>
            <p className="relative mt-1 text-sm text-muted-foreground">{item.label}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
