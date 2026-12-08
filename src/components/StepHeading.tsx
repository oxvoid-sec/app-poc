import { useEffect, useRef } from "react";

export function StepHeading({ children }: { children: string }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [children]);

  return <h2 ref={heading} tabIndex={-1}>{children}</h2>;
}
