/**
 * Pure arithmetic primitives shared across grading, diagnosis, balance helpers,
 * and content schemas. Zero dependencies on other domains.
 */

export type Op = "+" | "-" | "*" | "/";

export type Expr = number | { left: number; op: Op; right: number };

const FLOAT_EPSILON = 1e-9;

/** Apply a binary arithmetic operator. Exhaustive over `Op`; division by zero returns `NaN`. */
export function applyOp(a: number, op: Op, b: number): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return b === 0 ? Number.NaN : a / b;
    default: {
      const _exhaustive: never = op;
      return _exhaustive;
    }
  }
}

/** Evaluate a literal number or single binary expression. */
export function evalExpr(e: Expr): number {
  return typeof e === "number" ? e : applyOp(e.left, e.op, e.right);
}

/** Return the typographic operator symbol for display or accessible labels. */
export function opSymbol(op: Op): string {
  switch (op) {
    case "+":
      return "+";
    case "-":
      return "−";
    case "*":
      return "×";
    case "/":
      return "÷";
    default: {
      const _exhaustive: never = op;
      return _exhaustive;
    }
  }
}

/** Compare two numbers with floating-point tolerance (supports decimals and fractions). */
export function nearlyEqual(a: number, b: number, epsilon = FLOAT_EPSILON): boolean {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= epsilon;
}
