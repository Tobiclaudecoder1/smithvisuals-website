"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";

type SmartLinkProps = ComponentPropsWithoutRef<"a"> & {
  href: string;
  prefetch?: boolean;
};

function isExternal(href: string): boolean {
  return /^https?:\/\/|^\/\/|^mailto:|^tel:/.test(href);
}

export default function SmartLink({
  href,
  children,
  prefetch,
  ...rest
}: SmartLinkProps) {
  if (isExternal(href)) {
    return (
      <a
        href={href}
        target={rest.target ?? "_blank"}
        rel={rest.rel ?? "noopener noreferrer"}
        {...rest}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} prefetch={prefetch} {...rest}>
      {children}
    </Link>
  );
}
