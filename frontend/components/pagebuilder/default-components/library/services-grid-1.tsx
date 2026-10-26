import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type ServicesGrid1Service = {
  id: string;
  name: string;
  description: string;
};

export type ServicesGrid1Props = {
  title?: string;
  subtitle?: string;
  services?: ServicesGrid1Service[];
};

const fallbackServices: ServicesGrid1Service[] = [
  { id: "s1", name: "Strategie", description: "Individuelle Steuerung von Zielen, Ressourcen und Terminen." },
  { id: "s2", name: "Umsetzung", description: "Ergebnisse verbessern ohne unnötige Komplexität." },
  { id: "s3", name: "Finalisierung", description: "Feintuning für Launch, Messe oder Event." },
  { id: "s4", name: "Longevity Plan", description: "Langfristige Gesundheit mit leistungsfähigem Alltag." },
];

export default function ServicesGrid1({
  title,
  subtitle,
  services = fallbackServices,
}: ServicesGrid1Props) {
  return (
    <section className="space-y-6">
      <div className="space-y-2">
        {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
        {subtitle ? <p className="text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {services.map((service) => (
          <Card key={service.id} className="border-border/60 bg-card/80 backdrop-blur">
            <CardHeader>
              <CardTitle>{service.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{service.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
