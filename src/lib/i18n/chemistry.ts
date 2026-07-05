/**
 * Chemistry i18n entry — registers chemistry translations into the runtime
 * registry as a module-load side effect, then re-exports the runtime API.
 * Chemistry chamber pages/components import from HERE instead of the legacy
 * full barrel so their bundle carries only chemistry + common data.
 */

import { enChemistry } from "./en/chemistry";
import { cnChemistry } from "./cn/chemistry";
import { deChemistry } from "./de/chemistry";
import { registerSubject } from "./runtime";

registerSubject({ EN: enChemistry, CN: cnChemistry, DE: deChemistry });

export * from "./runtime";
