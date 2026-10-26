import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type FaqSplit1Item = {
  id: string;
  question: string;
  answer: string;
};

export type FaqSplit1Props = {
  title?: string;
  intro?: string;
  items?: FaqSplit1Item[];
};

const fallbackItems: FaqSplit1Item[] = [
  { id: "q1", question: "Wie schnell starten wir?", answer: "In der Regel innerhalb weniger Tage nach dem Kickoff." },
  { id: "q2", question: "Ist das für Einsteiger geeignet?", answer: "Ja, das System wird auf dein Niveau skaliert." },
  { id: "q3", question: "Wie läuft die Kommunikation?", answer: "Direkt, klar und mit festen Check-in Slots." },
];

export default function FaqSplit1({
  title,
  intro,
  items = fallbackItems,
}: FaqSplit1Props) {
  return (
    <section className="grid gap-6 md:grid-cols-2 md:items-start">
      <div className="space-y-3 md:sticky md:top-24">
        {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
        {intro ? <p className="text-sm text-muted-foreground">{intro}</p> : null}
      </div>
      <div className="space-y-4">
        {items.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <CardTitle className="text-base">{item.question}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{item.answer}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
