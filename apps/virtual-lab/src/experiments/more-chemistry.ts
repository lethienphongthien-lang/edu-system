import type { ComponentType } from "react";
import { Calorimetry } from "./calorimetry";
import { Dilution } from "./dilution";
import { Equilibrium } from "./equilibrium";
import { GasLaws } from "./gas-laws";
import { Galvanic } from "./galvanic";
import { HalfLife } from "./half-life";
import { Solubility } from "./solubility";
import { WeakAcid } from "./weak-acid";

/** id thí nghiệm -> component, cho các thí nghiệm bổ sung môn chemistry. */
export const CHEMISTRY_MORE_COMPONENTS: Record<string, ComponentType> = {
  "dinh-luat-khi": GasLaws,
  "pha-loang": Dilution,
  "pin-dien-hoa": Galvanic,
  "chu-ky-ban-ra": HalfLife,
  "nhiet-luong": Calorimetry,
  "do-tan": Solubility,
  "can-bang-hoa-hoc": Equilibrium,
  "axit-yeu": WeakAcid,
};
