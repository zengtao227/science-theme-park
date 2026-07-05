/**
 * Math i18n entry — registers math translations into the runtime
 * registry as a module-load side effect, then re-exports the runtime API.
 * Math chamber pages/components import from HERE instead of the legacy
 * full barrel so their bundle carries only math + common data.
 */

import { enMath } from "./en/math";
import { cnMath } from "./cn/math";
import { deMath } from "./de/math";
import { registerSubject } from "./runtime";

registerSubject({ EN: enMath, CN: cnMath, DE: deMath });

export * from "./runtime";
