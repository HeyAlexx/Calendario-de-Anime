import runtime from '../scripts/edge-config.generated.mjs';
import { createHandler } from '../scripts/edge-handler.mjs';
export const onRequest = createHandler(runtime);
