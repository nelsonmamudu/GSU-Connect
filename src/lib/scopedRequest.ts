import { useEffect, useRef } from 'react';

/** Ignore late UI effects without pretending to cancel an accepted server write. */
export class RequestScope {
  private context: readonly unknown[] = [];
  private version = 0;
  private busy = false;

  setContext(context: readonly unknown[]): void {
    if (
      context.length !== this.context.length ||
      context.some((v, i) => !Object.is(v, this.context[i]))
    ) {
      this.context = context;
      this.invalidate();
    }
  }

  invalidate(): void {
    this.version += 1;
    this.busy = false;
  }

  capture(): () => boolean {
    const version = this.version;
    return () => this.version === version;
  }

  start(): { isCurrent: () => boolean; finish: () => void } | null {
    if (this.busy) return null;
    this.busy = true;
    this.version += 1;
    const isCurrent = this.capture();
    return {
      isCurrent,
      finish: () => {
        if (isCurrent()) this.busy = false;
      },
    };
  }
}

export function useRequestScope(context: readonly unknown[]): RequestScope {
  const scope = useRef(new RequestScope()).current;
  scope.setContext(context);
  useEffect(() => () => scope.invalidate(), [scope]);
  return scope;
}
