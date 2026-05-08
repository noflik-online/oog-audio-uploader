import { S3Client, HeadBucketCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { createReadStream } from "fs";
import { logger } from "../utils/logger.js";

export class S3Service {
  constructor(config) {
    this.bucketName = config.bucket;
    this.client = new S3Client({
      region: config.region || "us-east-1",
      credentials: config.credentials,
      maxAttempts: 3,
    });
  }

  async verifyAccess() {
    try {
      await this.client.send(
        new HeadBucketCommand({ Bucket: this.bucketName }),
      );
      logger.info("Successfully authenticated with AWS S3");
    } catch (error) {
      this.handleS3Error(error);
    }
  }

  async uploadFile(filePath, fileName, metadata = {}, prefix = "") {
    const upload = new Upload({
      client: this.client,
      params: {
        Bucket: this.bucketName,
        Key: prefix + fileName,
        Body: createReadStream(filePath),
        Tagging: metadata.duration
          ? `duration=${metadata.duration}`
          : undefined,
      },
    });

    upload.on("httpUploadProgress", (progress) => {
      const percentage = Math.round((progress.loaded / progress.total) * 100);
      logger.info(`Upload progress for ${fileName}: ${percentage}%`);
    });

    await upload.done();
    logger.info(`Successfully uploaded ${fileName}`);
  }

  handleS3Error(error) {
    if (error.name === "Forbidden") {
      throw new Error(
        "AWS authentication failed. Please check your credentials",
      );
    } else if (error.name === "NotFound") {
      throw new Error(`Bucket ${this.bucketName} not found`);
    }
    throw error;
  }
}
