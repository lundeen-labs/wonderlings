import { describe, it, expect } from "vitest";
import { applyOp, evalExpr, nearlyEqual, opSymbol } from "./math";
import {
  balanceAnswerValue,
  balanceMissingAddend,
  balanceMissingSide,
  checkBalanceJudgment,
  checkBalanceNumeric,
  isBalanceTrueFalse,
  isEquationBalanced,
  type BalanceEquation,
} from "./balance";

const base = { skills: ["equality.relation"], cpa: "bridge" as const, promptAudio: "a" };

describe("core/math", () => {
  it("evaluates all four arithmetic operators", () => {
    expect(applyOp(4, "+", 5)).toBe(9);
    expect(applyOp(9, "-", 4)).toBe(5);
    expect(applyOp(6, "*", 7)).toBe(42);
    expect(applyOp(12, "/", 3)).toBe(4);
    expect(Number.isNaN(applyOp(5, "/", 0))).toBe(true);
  });

  it("evaluates literals and binary expressions", () => {
    expect(evalExpr(8)).toBe(8);
    expect(evalExpr({ left: 3, op: "*", right: 4 })).toBe(12);
  });

  it("returns typographic symbols and floating tolerance", () => {
    expect(opSymbol("+")).toBe("+");
    expect(opSymbol("-")).toBe("−");
    expect(opSymbol("*")).toBe("×");
    expect(opSymbol("/")).toBe("÷");
    expect(nearlyEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(nearlyEqual(0.1, 0.2)).toBe(false);
  });
});

describe("core/balance", () => {
  it("checks both-side equality and missing-side recovery", () => {
    const eq: BalanceEquation = {
      ...base,
      id: "bal:1",
      type: "balance_equation",
      left: { left: 3, op: "+", right: 5 },
      right: { left: 2, op: "*", right: 4 },
      missing: "right",
    };
    expect(isEquationBalanced(eq.left, eq.right)).toBe(true);
    expect(balanceMissingSide(eq)).toBe("right");
    expect(balanceAnswerValue(eq)).toBe(8);
    expect(checkBalanceNumeric(eq, 8)).toBe(true);
    expect(checkBalanceNumeric(eq, 7)).toBe(false);
    expect(isBalanceTrueFalse(eq)).toBe(false);
    expect(balanceMissingAddend(3, 8)).toBe(5);
  });

  it("respects leftMissing/rightMissing overrides and true/false judge mode", () => {
    const judged: BalanceEquation = {
      ...base,
      id: "bal:judge",
      type: "balance_equation",
      left: { left: 4, op: "+", right: 2 },
      right: 7,
      missing: "right",
      judge: true,
      leftMissing: true,
    };
    expect(isBalanceTrueFalse(judged)).toBe(true);
    expect(balanceMissingSide(judged)).toBe("left");
    expect(checkBalanceJudgment(judged, false)).toBe(true);
    expect(checkBalanceJudgment(judged, true)).toBe(false);
  });
});
