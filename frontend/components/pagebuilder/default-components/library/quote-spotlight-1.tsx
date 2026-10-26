import { Card, CardContent } from "@/components/ui/card";

export type QuoteSpotlight1Props = {
  quote?: string;
  person?: string;
  role?: string;
};

export default function QuoteSpotlight1({
  quote,
  person,
  role,
}: QuoteSpotlight1Props) {
  return (
    <Card className="overflow-hidden border-primary/30 bg-linear-to-br from-card via-card to-primary/5">
      <CardContent className="space-y-4 p-8">
        {quote ? <p className="text-2xl font-medium leading-relaxed md:text-3xl">&quot;{quote}&quot;</p> : null}
        {(person || role) ? (
          <p className="text-sm text-muted-foreground">
            {[person, role].filter(Boolean).join(" - ")}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
