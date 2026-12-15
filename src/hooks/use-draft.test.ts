import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDraft } from "@/hooks/use-draft";

describe("useDraft", () => {
  it("sin tocar, muestra el dato y lo sigue cuando cambia", () => {
    const { result, rerender } = renderHook(({ v }) => useDraft(v), {
      initialProps: { v: 80 },
    });
    expect(result.current[0]).toBe(80);
    rerender({ v: 90 });
    expect(result.current[0]).toBe(90);
  });

  it("lo escrito se conserva mientras el dato no cambie", () => {
    const { result, rerender } = renderHook(({ v }) => useDraft(v), {
      initialProps: { v: 80 },
    });
    act(() => result.current[1](95));
    expect(result.current[0]).toBe(95);
    rerender({ v: 80 });
    expect(result.current[0]).toBe(95);
  });

  it("si el dato cambia, gana el dato", () => {
    const { result, rerender } = renderHook(({ v }) => useDraft(v), {
      initialProps: { v: 80 },
    });
    act(() => result.current[1](95));
    rerender({ v: 120 });
    expect(result.current[0]).toBe(120);
  });

  it("el setter con función parte del valor mostrado", () => {
    const { result, rerender } = renderHook(({ v }) => useDraft(v), {
      initialProps: { v: 80 },
    });
    act(() => result.current[1]((g) => g + 5));
    expect(result.current[0]).toBe(85);
    rerender({ v: 100 });
    act(() => result.current[1]((g) => g + 5));
    expect(result.current[0]).toBe(105);
  });

  it("reset descarta lo escrito", () => {
    const { result } = renderHook(() => useDraft(80));
    act(() => result.current[1](95));
    act(() => result.current[2]());
    expect(result.current[0]).toBe(80);
  });
});
