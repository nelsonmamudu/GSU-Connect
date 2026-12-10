// Kept dependency-free on purpose: the eager auth service throws this before
// sign-in, and neither it nor its importers should drag the entry-error
// formatter (and its allowlist/rules) into the first download.
export class ClientCooldownError extends Error {
  constructor(readonly seconds: number) {
    super('Client cooldown');
  }
}
