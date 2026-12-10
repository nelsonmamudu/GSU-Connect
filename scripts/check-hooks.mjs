#!/usr/bin/env node
/**
 * React hook-order guardrail.
 *
 * Production went blank on a signed-in render because a `useState` sat below the
 * shell's early returns: signed out it never ran, signed in it did, and React threw
 * #310. Typecheck, tests and the build all passed, because none of them look at hook
 * order. This does.
 *
 * It parses src/ with @babel/parser and reports the two ways a hook can change the
 * number of hooks between renders:
 *
 *   1. A hook that runs after a `return` on the same render path.
 *   2. A hook inside a conditional, logical expression, optional chain, loop,
 *      switch case or try/catch.
 *   3. A hook inside a render helper that the component itself calls — the
 *      classic `const renderCard = (post) => { useHook(); ... }` inside a map.
 *      React counts hooks per component, so a helper called once per list item
 *      runs a different number of hooks every render. This case shipped once and
 *      the scan passed because the helper is just another function to the
 *      parser.
 *
 * It is deliberately narrow: no exhaustive-deps, and it trusts the `use[A-Z]`
 * convention the project already follows.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parse } from '@babel/parser';

const ROOT = new URL('..', import.meta.url).pathname;
// `npm run lint:hooks` scans src; tests pass a directory to check a fixture.
const TARGET = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, 'src');
const HOOK = /^use[A-Z0-9]/;

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'ObjectMethod',
  'ClassMethod',
  'ClassPrivateMethod',
]);

const CONDITIONAL_TYPES = new Set([
  'IfStatement',
  'ConditionalExpression',
  'LogicalExpression',
  'OptionalCallExpression',
  'OptionalMemberExpression',
  'WhileStatement',
  'DoWhileStatement',
  'ForStatement',
  'ForOfStatement',
  'ForInStatement',
  'SwitchStatement',
  'SwitchCase',
  'CatchClause',
  'TryStatement',
]);

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

/** Visit nodes without descending into nested functions. */
function withinFunction(root, visit) {
  const descend = (node) => {
    if (node !== root && FUNCTION_TYPES.has(node.type)) return;
    visit(node);
    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'parent' || key.endsWith('Comments')) continue;
      const value = node[key];
      if (Array.isArray(value)) {
        for (const child of value) if (child && typeof child.type === 'string') descend(child);
      } else if (value && typeof value.type === 'string') {
        descend(value);
      }
    }
  };
  descend(root);
}

const isHookCall = (node) =>
  node.type === 'CallExpression' && node.callee.type === 'Identifier' && HOOK.test(node.callee.name);

function conditionalAncestor(node, fnBody) {
  // Only the part of a construct that may not evaluate makes a hook conditional:
  // the test of an if/while, the left of `&&`, the callee of `?.(`. A hook in those
  // positions runs on every render, so it is fine.
  let child = node;
  let current = node.parent;
  while (current && current !== fnBody) {
    const type = current.type;
    if (type === 'LogicalExpression') {
      if (child === current.right) return current;
    } else if (type === 'ConditionalExpression') {
      if (child === current.consequent || child === current.alternate) return current;
    } else if (type === 'IfStatement' || type === 'WhileStatement' || type === 'DoWhileStatement') {
      if (child !== current.test) return current;
    } else if (type === 'OptionalCallExpression' || type === 'OptionalMemberExpression') {
      if (child !== current.callee && child !== current.object) return current;
    } else if (CONDITIONAL_TYPES.has(type)) {
      return current;
    }
    child = current;
    current = current.parent;
  }
  return null;
}

/** True when a return executes before this node on the same render path. */
function precededByReturn(node, fnBody) {
  let child = node;
  let current = node.parent;
  while (current) {
    const statements = current.body ?? current.consequent;
    if (Array.isArray(statements)) {
      const index = statements.indexOf(child);
      for (let i = 0; i < index; i += 1) {
        // A function declared earlier is not part of this render path.
        if (FUNCTION_TYPES.has(statements[i].type)) continue;
        let found = null;
        withinFunction(statements[i], (inner) => {
          if (!found && inner.type === 'ReturnStatement') found = inner;
        });
        if (found) return found;
      }
    }
    if (current === fnBody) break;
    child = current;
    current = current.parent;
  }
  return null;
}

const problems = [];
let checkedFiles = 0;

for (const file of walk(TARGET)) {
  const text = readFileSync(file, 'utf8');
  const ast = parse(text, {
    sourceType: 'module',
    plugins: ['typescript', 'jsx'],
    errorRecovery: false,
  });
  checkedFiles += 1;

  const attach = (node, parent) => {
    node.parent = parent;
    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'parent' || key.endsWith('Comments')) continue;
      const value = node[key];
      if (Array.isArray(value)) {
        for (const child of value) if (child && typeof child.type === 'string') attach(child, node);
      } else if (value && typeof value.type === 'string') {
        attach(value, node);
      }
    }
  };
  attach(ast, null);

  const visit = (node) => {
    if (FUNCTION_TYPES.has(node.type) && node.body) {
      const body = node.body;
      const hooks = [];
      withinFunction(body, (inner) => {
        if (isHookCall(inner)) hooks.push(inner);
      });
      for (const hook of hooks) {
        const label = `${relative(process.cwd(), file)}:${hook.loc.start.line}:${hook.loc.start.column + 1}`;
        const name = hook.callee.name;
        const conditional = conditionalAncestor(hook, body);
        if (conditional) {
          problems.push(`${label}  ${name}() is called conditionally (inside ${conditional.type}).`);
          continue;
        }
        const early = precededByReturn(hook, body);
        if (early) {
          problems.push(
            `${label}  ${name}() runs after an early return (line ${early.loc.start.line}), so the hook count changes between renders.`
          );
        }
      }
    }
    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'parent' || key.endsWith('Comments')) continue;
      const value = node[key];
      if (Array.isArray(value)) {
        for (const child of value) if (child && typeof child.type === 'string') visit(child);
      } else if (value && typeof value.type === 'string') {
        visit(value);
      }
    }
  };
  // Third check: a hook inside a *nested* function declared within a component.
  // A helper defined inside the component body (`const renderCard = (post) => {
  // useHook(...) }`) is not a component of its own — React counts its hooks as
  // the component's. Called once per list item, that changes the hook count on
  // every render. The first two checks miss it because the helper looks like a
  // perfectly ordinary function.
  const nested = [];
  const collectNested = (node, inComponent) => {
    if (!node || typeof node.type !== 'string') return;
    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'parent' || key.endsWith('Comments')) continue;
      const value = node[key];
      const children = Array.isArray(value) ? value : value && value.type ? [value] : [];
      for (const child of children) {
        if (!child || typeof child.type !== 'string') continue;
        const isFn = FUNCTION_TYPES.has(child.type) && child.body;
        const childName = child.id?.name || (child.parent?.id?.name ?? null);
        const isComponent = Boolean(childName) && /^[A-Z]/.test(childName);
        if (isFn && inComponent && !isComponent) {
          const hooksHere = [];
          withinFunction(child.body, (inner) => {
            if (isHookCall(inner)) hooksHere.push(inner);
          });
          for (const hook of hooksHere) nested.push({ hook, name: childName || 'helper' });
        }
        collectNested(child, isFn ? isComponent : inComponent);
      }
    }
  };
  collectNested(ast, false);
  for (const { hook, name } of nested) {
    problems.push(
      `${relative(process.cwd(), file)}:${hook.loc.start.line}:${hook.loc.start.column + 1}  ${hook.callee.name}() is inside \`${name}\`, a helper declared in a component. Move it to the top of the component.`,
    );
  }

  visit(ast);
}

if (problems.length > 0) {
  console.error(`Hook order guardrail: ${problems.length} problem${problems.length === 1 ? '' : 's'}\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('\nA hook must run on every render: before any return, outside any branch.');
  process.exit(1);
}

console.log(`Hook order guardrail: ${checkedFiles} files, no conditional or post-return hooks.`);
