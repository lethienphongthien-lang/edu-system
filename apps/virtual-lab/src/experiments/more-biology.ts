import type { ComponentType } from "react";
import { Dihybrid } from "./dihybrid";
import { EnergyPyramid } from "./energy-pyramid";
import { Enzyme } from "./enzyme";
import { HardyWeinberg } from "./hardy-weinberg";
import { Osmosis } from "./osmosis";
import { Photosynthesis } from "./photosynthesis";
import { PopulationGrowth } from "./population-growth";

/** id thí nghiệm -> component, cho các thí nghiệm bổ sung môn biology. */
export const BIOLOGY_MORE_COMPONENTS: Record<string, ComponentType> = {
  "quang-hop": Photosynthesis,
  "tham-thau": Osmosis,
  "tang-truong-quan-the": PopulationGrowth,
  enzym: Enzyme,
  "hardy-weinberg": HardyWeinberg,
  "thap-nang-luong": EnergyPyramid,
  "lai-hai-cap": Dihybrid,
};
