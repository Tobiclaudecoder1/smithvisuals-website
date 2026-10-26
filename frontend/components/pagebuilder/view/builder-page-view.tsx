import { getPropsClassName } from "@/lib/page-builder/runtime-html";
import { renderBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { buildBuilderRuntimeCss, builderComponentScopeId } from "@/lib/page-builder/runtime-css";
import type { BuilderPage } from "@/lib/page-builder/types";
import { cn } from "@/lib/utils";

type BuilderPageViewProps = {
  page: BuilderPage;
};

export default function BuilderPageView({ page }: BuilderPageViewProps) {
  const runtimeCss = buildBuilderRuntimeCss(page);

  return (
    <main className="min-h-[70vh]" data-builder-page={page.slug}>
      <style dangerouslySetInnerHTML={{ __html: runtimeCss }} />
      <div className="builder-page-inner w-full">
        {page.sections.length === 0 ? (
          <div className="mx-auto w-full max-w-3xl px-6 py-20">
            <h1 className="text-3xl font-semibold">{page.title ?? page.slug}</h1>
            <p className="mt-3 text-muted-foreground">
              Diese Seite hat noch keine Bereiche.
            </p>
          </div>
        ) : (
          page.sections.map((section) => (
            <section key={section.id} className={cn("relative", `builder-section-${section.id}`)}>
              {section.components.map((component) => (
                <div
                  key={component.id}
                  className={cn(
                    `builder-component-${component.id}`,
                    component.css ?? undefined,
                    getPropsClassName(component.props),
                  )}
                  data-component-key={component.componentKey}
                  data-builder-component={builderComponentScopeId(section.id, component.id, component.stableId)}
                >
                  {renderBuilderComponent(component.componentKey, component.props, {
                    templateHtml: component.componentTemplateHtml,
                  })}
                </div>
              ))}
            </section>
          ))
        )}
      </div>
    </main>
  );
}
