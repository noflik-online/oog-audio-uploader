import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { validateConfig } from "./validate.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function initializeConfig() {
  try {
    const configPath = join(__dirname, "../../config.json");
    const configFile = await readFile(configPath, "utf8");
    const config = JSON.parse(configFile);
    await validateConfig(config);
    return config;
  } catch (error) {
    throw new Error(`Configuration error: ${error.message}`);
  }
}

export { initializeConfig };
