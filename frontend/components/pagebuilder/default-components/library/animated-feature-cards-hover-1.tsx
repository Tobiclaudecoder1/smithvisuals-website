import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type AnimatedFeatureCardsHover1Item = {
  id: string;
  title: string;
  text: string;
};

export type AnimatedFeatureCardsHover1Props = {
  items?: AnimatedFeatureCardsHover1Item[];
};

const fallbackItems: AnimatedFeatureCardsHover1Item[] = [
  { id: "af1", title: "Adaptive Plan", text: "System passt sich deinem Alltag an." },
  { id: "af2", title: "Clear Inputs", text: "Du weißt jeden Tag exakt was zu tun ist." },
  { id: "af3", title: "Fast Loops", text: "Schnelle Feedback-Schleifen für mehr Progress." },
];

export default function AnimatedFeatureCardsHover1({ items = fallbackItems }: AnimatedFeatureCardsHover1Props) {
  return (
    <section className="grid gap-4 md:grid-cols-3">
      {items.map((item) => (
        <Card key={item.id} className="group border-border/70 transition-transform duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/15">
          <CardHeader>
            <CardTitle className="transition-colors duration-300 group-hover:text-primary">{item.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{item.text}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
