import fs from "fs-extra";
import { join } from "path";
import { logger } from "../utils/logger.js";

export class FileService {
  constructor(directories) {
    this.directories = directories;
  }

  async ensureDirectories() {
    await Promise.all(
      Object.values(this.directories).map((dir) => fs.ensureDir(dir)),
    );
  }

  async getFilesToProcess() {
    return fs.readdir(this.directories.scan);
  }

  async moveToTemp(fileName) {
    const sourcePath = join(this.directories.scan, fileName);
    const tmpPath = join(this.directories.temp, fileName);
    await fs.move(sourcePath, tmpPath, { overwrite: true });
    logger.info(`Moved ${fileName} to temporary directory`);
    return tmpPath;
  }

  async moveToCompleted(tmpPath, fileName) {
    const targetPath = join(this.directories.completed, fileName);
    await fs.move(tmpPath, targetPath, { overwrite: true });
    logger.info(`Moved ${fileName} to completed directory`);
  }

  async moveToFailed(fileName) {
    const sourcePath = join(this.directories.temp, fileName);
    const targetPath = join(this.directories.failed, fileName);
    await fs.move(sourcePath, targetPath, { overwrite: true });
    logger.info(`Moved ${fileName} to failed directory`);
  }
}
