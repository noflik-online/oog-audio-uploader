import { initializeConfig } from "./config/index.js";
import { S3Service } from "./services/s3Service.js";
import { FileService } from "./services/fileService.js";
import { MetadataService } from "./services/metadataService.js";
import { logger } from "./utils/logger.js";

async function processFiles() {
  try {
    const config = await initializeConfig();
    const s3Service = new S3Service(config.aws);
    const fileService = new FileService(config.directories);
    const metadataService = new MetadataService();

    await s3Service.verifyAccess();
    await fileService.ensureDirectories();

    const files = await fileService.getFilesToProcess();

    if (files.length === 0) {
      logger.info("No files found in scan directory");
      return;
    }

    logger.info(`Found ${files.length} files to process`);

    for (const file of files) {
      try {
        const tmpPath = await fileService.moveToTemp(file);
        const duration = await metadataService.getAudioDuration(tmpPath);
        await s3Service.uploadFile(tmpPath, file, { duration }, "new/");
        await fileService.moveToCompleted(tmpPath, file);
      } catch (error) {
        logger.error(`Error processing file ${file}:`, error);
        await fileService.moveToFailed(file);
      }
    }

    logger.info("All files processed");
  } catch (error) {
    logger.error("Fatal error in main process:", error);
    process.exit(1);
  }
}

processFiles();
