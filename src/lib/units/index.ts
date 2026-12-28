import { UnitFullContent } from "./types";
import { UNIT_01_CONTENT } from "./unit-01";
import { UNIT_02_CONTENT } from "./unit-02";
import { UNIT_03_CONTENT } from "./unit-03";
import { UNIT_04_CONTENT } from "./unit-04";
import { UNIT_05_CONTENT } from "./unit-05";
import { UNIT_06_CONTENT } from "./unit-06";
import { UNIT_07_CONTENT } from "./unit-07";
import { UNIT_08_CONTENT } from "./unit-08";
import { UNIT_09_CONTENT } from "./unit-09";
import { UNIT_10_CONTENT } from "./unit-10";
import { UNIT_11_CONTENT } from "./unit-11";
import { UNIT_12_CONTENT } from "./unit-12";
import { UNIT_13_CONTENT } from "./unit-13";
import { UNIT_14_CONTENT } from "./unit-14";
import { UNIT_15_CONTENT } from "./unit-15";
import { UNIT_16_CONTENT } from "./unit-16";
import { UNIT_17_CONTENT } from "./unit-17";
import { UNIT_18_CONTENT } from "./unit-18";
import { UNIT_19_CONTENT } from "./unit-19";
import { UNIT_20_CONTENT } from "./unit-20";
import { UNIT_21_CONTENT } from "./unit-21";
import { UNIT_22_CONTENT } from "./unit-22";
import { UNIT_23_CONTENT } from "./unit-23";
import { UNIT_24_CONTENT } from "./unit-24";
import { UNIT_25_CONTENT } from "./unit-25";
import { UNIT_26_CONTENT } from "./unit-26";
import { UNIT_27_CONTENT } from "./unit-27";
import { UNIT_28_CONTENT } from "./unit-28";
import { UNIT_29_CONTENT } from "./unit-29";
import { UNIT_30_CONTENT } from "./unit-30";

export type { UnitFullContent } from "./types";

export const UNITS_CONTENT_MAP: Record<number, UnitFullContent> = {
  1: UNIT_01_CONTENT,
  2: UNIT_02_CONTENT,
  3: UNIT_03_CONTENT,
  4: UNIT_04_CONTENT,
  5: UNIT_05_CONTENT,
  6: UNIT_06_CONTENT,
  7: UNIT_07_CONTENT,
  8: UNIT_08_CONTENT,
  9: UNIT_09_CONTENT,
  10: UNIT_10_CONTENT,
  11: UNIT_11_CONTENT,
  12: UNIT_12_CONTENT,
  13: UNIT_13_CONTENT,
  14: UNIT_14_CONTENT,
  15: UNIT_15_CONTENT,
  16: UNIT_16_CONTENT,
  17: UNIT_17_CONTENT,
  18: UNIT_18_CONTENT,
  19: UNIT_19_CONTENT,
  20: UNIT_20_CONTENT,
  21: UNIT_21_CONTENT,
  22: UNIT_22_CONTENT,
  23: UNIT_23_CONTENT,
  24: UNIT_24_CONTENT,
  25: UNIT_25_CONTENT,
  26: UNIT_26_CONTENT,
  27: UNIT_27_CONTENT,
  28: UNIT_28_CONTENT,
  29: UNIT_29_CONTENT,
  30: UNIT_30_CONTENT,
};

export function getUnitFullContent(unitId: number): UnitFullContent | null {
  return UNITS_CONTENT_MAP[unitId] ?? null;
}

export function hasFullUnitContent(unitId: number): boolean {
  return Boolean(UNITS_CONTENT_MAP[unitId]);
}
