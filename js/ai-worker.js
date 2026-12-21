// Runs the AI away from the page so the app stays responsive.
import { WebWorkerMLCEngineHandler } from '../lib/web-llm/index.js';
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (m) => handler.onmessage(m);
