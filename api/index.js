// Vercel runs the whole app as one function: vercel.json sends every path that isn't a file in public/ here.
import { createApp } from '../server.js';

export default createApp();
