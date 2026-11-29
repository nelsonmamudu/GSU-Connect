// `jsr:` is Deno's package registry specifier, which npm's TypeScript does not
// resolve on its own. The edge functions import exactly one JSR package, and the
// same client is already a dependency of the app, so the installed types stand in
// for it here. Versions are aligned rather than pinned twice.
declare module 'jsr:@supabase/supabase-js@2' {
  export * from '@supabase/supabase-js';
}
