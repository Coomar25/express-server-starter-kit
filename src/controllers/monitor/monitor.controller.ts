import type { Container } from "#container.js";
import marketValueController from "./sub/market-value.controller.js";
import positionsController from "./sub/positions.controller.js";
// @gen:imports — new sub-controller imports are added above this line

/**
 * Combines every sub-controller of the monitor feature into one object,
 * so monitor.route.ts only has to deal with a single controller.
 */
export default function monitorController(container: Container) {
  return {
    ...marketValueController(container),
    ...positionsController(container),
    // @gen:controllers — new sub-controllers are added above this line
  };
}
