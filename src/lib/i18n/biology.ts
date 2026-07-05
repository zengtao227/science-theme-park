/**
 * Biology i18n entry — registers biology translations into the runtime
 * registry as a module-load side effect, then re-exports the runtime API.
 * Biology chamber pages/components import from HERE instead of the legacy
 * full barrel so their bundle carries only biology + common data.
 */

import { enBiology } from "./en/biology";
import { cnBiology } from "./cn/biology";
import { deBiology } from "./de/biology";
import { registerSubject } from "./runtime";

registerSubject({ EN: enBiology, CN: cnBiology, DE: deBiology });

export * from "./runtime";
