import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export type StepsZigzag1Step = {
  id: string;
  title: string;
  text: string;
};

export type StepsZigzag1Props = {
  title?: string;
  steps?: StepsZigzag1Step[];
};

const fallbackSteps: StepsZigzag1Step[] = [
  { id: "z1", title: "Analyse", text: "Status, Ziele und Hebel sauber aufsetzen." },
  { id: "z2", title: "Blueprint", text: "Passendes System für deinen Ablauf." },
  { id: "z3", title: "Execution", text: "Woche für Woche messen und feinjustieren." },
  { id: "z4", title: "Scaling", text: "Langfristig stabil bleiben und weiter aufbauen." },
];

export default function StepsZigzag1({
  title,
  steps = fallbackSteps,
}: StepsZigzag1Props) {
  return (
    <section className="space-y-6">
      {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
      <div className="space-y-4">
        {steps.map((step, index) => (
          <Card key={step.id} className={index % 2 ? "md:ml-16" : "md:mr-16"}>
            <CardContent className="flex items-start gap-4 p-5">
              <Badge className="mt-0.5 rounded-full">{index + 1}</Badge>
              <div>
                <p className="font-semibold">{step.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
