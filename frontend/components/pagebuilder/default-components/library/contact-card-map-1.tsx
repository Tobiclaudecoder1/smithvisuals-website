import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export type ContactCardMap1Props = {
  title?: string;
  address?: string;
  hours?: string;
  mapHref?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export default function ContactCardMap1({
  title,
  address,
  hours,
  mapHref,
  ctaLabel,
  ctaHref,
}: ContactCardMap1Props) {
  return (
    <section className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          {title ? <CardTitle>{title}</CardTitle> : null}
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          {address ? <p>{address}</p> : null}
          {hours ? <p>{hours}</p> : null}
          <div className="flex flex-wrap gap-2 pt-2">
            {ctaLabel && ctaHref ? (
              <Button asChild>
                <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
              </Button>
            ) : null}
            {mapHref ? (
              <Button variant="outline" asChild>
                <SmartLink href={mapHref}>Open Maps</SmartLink>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
      <Card className="overflow-hidden">
        <div className="h-full min-h-56 bg-linear-to-br from-muted via-card to-muted/40 p-6">
          <p className="text-sm text-muted-foreground">Map Placeholder</p>
          {address ? <p className="mt-2 text-xl font-semibold">{address}</p> : null}
        </div>
      </Card>
    </section>
  );
}
