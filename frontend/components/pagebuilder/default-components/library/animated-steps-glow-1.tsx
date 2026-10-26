import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export type AnimatedStepsGlow1Props = {
  steps?: string[];
};

export default function AnimatedStepsGlow1({
  steps,
}: AnimatedStepsGlow1Props) {
  if (!steps || steps.length === 0) return null;

  return (
    <section className="grid gap-4 md:grid-cols-4">
      {steps.map((step, index) => (
        <Card key={step} className="relative overflow-hidden border-border/70">
          <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/20 via-transparent to-primary/5 opacity-70 animate-pulse" style={{ animationDelay: `${index * 140}ms` }} />
          <CardContent className="relative space-y-3 p-5">
            <Badge className="rounded-full">{index + 1}</Badge>
            <p className="font-semibold">{step}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
