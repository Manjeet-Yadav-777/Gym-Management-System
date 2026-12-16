import { Suspense, type ComponentType } from "react";

export function LazyRoute({
  component: Component,
}: {
  component: ComponentType;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}
