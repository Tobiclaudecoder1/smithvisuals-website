import { Card, CardContent } from "@/components/ui/card";
import Image from "next/image";

export type TeamShowcase1Member = {
  id: string;
  name: string;
  role: string;
  imageSrc?: string;
};

export type TeamShowcase1Props = {
  title?: string;
  subtitle?: string;
  members?: TeamShowcase1Member[];
};

const fallbackMembers: TeamShowcase1Member[] = [
  { id: "m1", name: "Team Member 1", role: "Role", imageSrc: "" },
  { id: "m2", name: "Team Member 2", role: "Role", imageSrc: "" },
  { id: "m3", name: "Team Member 3", role: "Role", imageSrc: "" },
];

export default function TeamShowcase1({
  title,
  subtitle,
  members = fallbackMembers,
}: TeamShowcase1Props) {
  return (
    <section className="space-y-6">
      <div className="space-y-2">
        {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
        {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {members.map((member) => (
          <Card key={member.id} className="overflow-hidden">
            <div className="relative h-64 w-full bg-muted">
              {member.imageSrc ? (
                <Image
                  src={member.imageSrc}
                  alt={member.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover"
                />
              ) : null}
            </div>
            <CardContent className="space-y-1 p-4">
              <p className="text-lg font-semibold">{member.name}</p>
              {member.role ? <p className="text-sm text-muted-foreground">{member.role}</p> : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
