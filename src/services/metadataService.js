import { parseFile } from "music-metadata";
import { logger } from "../utils/logger.js";

export class MetadataService {
  async getAudioDuration(filePath) {
    try {
      const metadata = await parseFile(filePath);
      return metadata.format.duration;
    } catch (error) {
      logger.debug(
        `Not an audio file or unable to read metadata: ${error.message}`,
      );
      return null;
    }
  }
}
