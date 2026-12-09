import type { ComponentType } from "react";
import { CONTENT } from "../content";
import type { Experiment } from "../types";
import { BIOLOGY_MORE_COMPONENTS } from "./more-biology";
import { CHEMISTRY_MORE_COMPONENTS } from "./more-chemistry";
import { PHYSICS_MORE_COMPONENTS } from "./more-physics";
import { CircuitLab } from "./circuit";
import { Mendel } from "./mendel";
import { NaturalSelection } from "./natural-selection";
import { Pendulum } from "./pendulum";
import { PredatorPrey } from "./predator-prey";
import { Projectile } from "./projectile";
import { ReactionRate } from "./reaction-rate";
import { Titration } from "./titration";

const COMPONENTS: Record<string, ComponentType> = {
  "nem-xien": Projectile,
  "con-lac": Pendulum,
  "mach-dien": CircuitLab,
  "chuan-do": Titration,
  "toc-do-phan-ung": ReactionRate,
  "moi-thu-san-moi": PredatorPrey,
  "chon-loc-tu-nhien": NaturalSelection,
  "lai-mendel": Mendel,
  ...PHYSICS_MORE_COMPONENTS,
  ...CHEMISTRY_MORE_COMPONENTS,
  ...BIOLOGY_MORE_COMPONENTS,
};

export const EXPERIMENTS: Experiment[] = CONTENT.map((c) => ({ ...c, Component: COMPONENTS[c.id] }));
