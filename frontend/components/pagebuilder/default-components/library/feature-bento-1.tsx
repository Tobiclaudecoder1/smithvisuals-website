import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type FeatureBento1Item = {
  id: string;
  title: string;
  text: string;
  badge?: string;
};

export type FeatureBento1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  items?: FeatureBento1Item[];
};

const fallbackItems: FeatureBento1Item[] = [
  { id: "f1", title: "Smart Tracking", text: "Check-ins, Kennzahlen und Updates in einem System.", badge: "Core" },
  { id: "f2", title: "Fast Feedback", text: "Direkte Anpassungen statt Wartezeiten.", badge: "24h" },
  { id: "f3", title: "Clear Priorities", text: "Jede Woche klare To-dos mit Fokus.", badge: "Weekly" },
  { id: "f4", title: "Data-Driven", text: "Entscheidungen anhand realer Daten.", badge: "Metric" },
];

export default function FeatureBento1({
  label,
  title,
  subtitle,
  items = fallbackItems,
}: FeatureBento1Props) {
  return (
    <section className="space-y-8">
      <div className="space-y-3">
        {label ? <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs uppercase tracking-[0.2em]">{label}</Badge> : null}
        {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">{title}</h2> : null}
        {subtitle ? <p className="max-w-2xl text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-6">
        {items.map((item, index) => (
          <Card
            key={item.id}
            className={index % 3 === 0 ? "md:col-span-3" : "md:col-span-3 lg:col-span-2"}
          >
            <CardHeader className="space-y-3">
              <Badge className="w-fit rounded-full">{item.badge ?? "Plus"}</Badge>
              <CardTitle className="text-xl">{item.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{item.text}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
