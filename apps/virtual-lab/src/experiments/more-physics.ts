import type { ComponentType } from "react";
import { Collision } from "./collision";
import { Incline } from "./incline";
import { Lens } from "./lens";
import { Newton2 } from "./newton2";
import { Refraction } from "./refraction";
import { SpringLab } from "./spring";
import { Waves } from "./waves";

/** id thí nghiệm -> component, cho các thí nghiệm bổ sung môn physics. */
export const PHYSICS_MORE_COMPONENTS: Record<string, ComponentType> = {
  "mat-phang-nghieng": Incline,
  "dinh-luat-newton-2": Newton2,
  "va-cham": Collision,
  "song-co": Waves,
  "khuc-xa": Refraction,
  "thau-kinh": Lens,
  "con-lac-lo-xo": SpringLab,
};
