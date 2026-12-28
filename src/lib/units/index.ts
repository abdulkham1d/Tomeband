import { UnitFullContent } from "./types";
import { UNIT_01_CONTENT } from "./unit-01";

export type { UnitFullContent } from "./types";

export const UNITS_CONTENT_MAP: Record<number, UnitFullContent> = {
  1: UNIT_01_CONTENT,
};

export function getUnitFullContent(unitId: number): UnitFullContent | null {
  return UNITS_CONTENT_MAP[unitId] ?? null;
}

export function hasFullUnitContent(unitId: number): boolean {
  return Boolean(UNITS_CONTENT_MAP[unitId]);
}
