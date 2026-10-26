import SmartLink from "@/components/ui/smart-link";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export type BlogTeaserGrid1Post = {
  id: string;
  title: string;
  teaser: string;
  href: string;
};

export type BlogTeaserGrid1Props = {
  title?: string;
  posts?: BlogTeaserGrid1Post[];
};

const fallbackPosts: BlogTeaserGrid1Post[] = [
  { id: "b1", title: "Mehr Energie im Alltag", teaser: "3 konkrete Stellschrauben für diese Woche.", href: "/blog" },
  { id: "b2", title: "Planung ohne Stress", teaser: "So triffst du dein Ziel einfacher.", href: "/blog" },
  { id: "b3", title: "Progress messen", teaser: "Was wirklich zählt und was nicht.", href: "/blog" },
];

export default function BlogTeaserGrid1({ title, posts = fallbackPosts }: BlogTeaserGrid1Props) {
  return (
    <section className="space-y-6">
      {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
      <div className="grid gap-4 md:grid-cols-3">
        {posts.map((post) => (
          <Card key={post.id}>
            <CardHeader>
              <CardTitle className="text-xl">{post.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{post.teaser}</p>
            </CardContent>
            <CardFooter>
              <SmartLink href={post.href} className="text-sm font-medium text-primary hover:underline">
                Weiterlesen
              </SmartLink>
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );
}
