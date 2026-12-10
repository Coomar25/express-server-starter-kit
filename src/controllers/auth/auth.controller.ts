import type { Container } from "#container.js";
import meController from "./sub/me.controller.js";
// @gen:imports — new sub-controller imports are added above this line

/** Combines every sub-controller of the auth feature. */
export default function authController(_container: Container) {
  return {
    ...meController(),
    // @gen:controllers — new sub-controllers are added above this line
  };
}
