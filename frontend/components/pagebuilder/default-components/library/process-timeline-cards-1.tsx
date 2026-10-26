import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type ProcessTimelineCards1Item = {
  id: string;
  phase: string;
  text: string;
};

export type ProcessTimelineCards1Props = {
  title?: string;
  items?: ProcessTimelineCards1Item[];
};

const fallbackItems: ProcessTimelineCards1Item[] = [
  { id: "p1", phase: "Woche 1", text: "Kickoff, Analyse und Zieldefinition." },
  { id: "p2", phase: "Woche 2-4", text: "System aufsetzen und Routinen stabilisieren." },
  { id: "p3", phase: "Woche 5-8", text: "Progress messen und Plan schärfen." },
  { id: "p4", phase: "Ab Woche 9", text: "Skalieren, automatisieren, halten." },
];

export default function ProcessTimelineCards1({
  title,
  items = fallbackItems,
}: ProcessTimelineCards1Props) {
  return (
    <section className="space-y-6">
      {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => (
          <Card key={item.id}>
            <CardHeader className="space-y-2">
              <Badge className="w-fit rounded-full">{item.phase}</Badge>
              <CardTitle>{item.id.toUpperCase()}</CardTitle>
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
