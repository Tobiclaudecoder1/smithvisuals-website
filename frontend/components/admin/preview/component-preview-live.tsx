"use client";

import { renderBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { useEffect, useState } from "react";

type Props = {
  componentKey: string;
  initialProps: Record<string, unknown>;
};

export default function ComponentPreviewLive({ componentKey, initialProps }: Props) {
  const [props, setProps] = useState(initialProps);

  useEffect(() => {
    // Signal parent that iframe is ready to receive prop updates
    window.parent.postMessage({ type: "PREVIEW_READY" }, "*");

    const handler = (event: MessageEvent) => {
      if (event.data?.type === "PREVIEW_PROPS_UPDATE") {
        setProps(event.data.props as Record<string, unknown>);
      }
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {renderBuilderComponent(componentKey, props)}
    </div>
  );
}
