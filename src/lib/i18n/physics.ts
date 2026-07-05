/**
 * Physics i18n entry — registers physics translations into the runtime
 * registry as a module-load side effect, then re-exports the runtime API.
 * Physics chamber pages/components import from HERE instead of the legacy
 * full barrel so their bundle carries only physics + common data.
 */

import { enPhysics } from "./en/physics";
import { cnPhysics } from "./cn/physics";
import { dePhysics } from "./de/physics";
import { registerSubject } from "./runtime";

registerSubject({ EN: enPhysics, CN: cnPhysics, DE: dePhysics });

export * from "./runtime";
