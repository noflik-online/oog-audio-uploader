const AWS = require("aws-sdk");
const fs = require("fs-extra");
const path = require("path");

let config;
try {
  config = require("./config.json");
} catch (error) {
  console.error("Error loading config.json:", error.message);
  console.error(
    "Please ensure config.json exists in the same directory as this script",
  );
  process.exit(1);
}

const {
  directories: {
    scan: SCAN_DIR,
    temp: TMP_DIR,
    completed: COMPLETED_DIR,
    failed: FAILED_DIR,
  },
  aws: { bucket: BUCKET_NAME, region: AWS_REGION, credentials },
} = config;

async function configureAWS() {
  // Configure AWS SDK
  AWS.config.update({
    region: AWS_REGION || "us-east-1",
    maxRetries: 3,
  });

  // If access keys are provided in environment variables, use them
  if (credentials?.accessKeyId && credentials?.secretAccessKey) {
    AWS.config.update({
      credentials: new AWS.Credentials({
        accessKeyId: credentials.accessKeyId,
        secretAccessKey: credentials.secretAccessKey,
      }),
    });
  }

  // Create an S3 instance
  const s3 = new AWS.S3();

  // Test authentication by listing buckets
  try {
    await s3.headBucket({ Bucket: BUCKET_NAME }).promise();
    console.log("Successfully authenticated with AWS S3");
    return s3;
  } catch (error) {
    if (error.code === "Forbidden") {
      throw new Error(
        "AWS authentication failed. Please check your credentials and bucket permissions",
      );
    } else if (error.code === "NotFound") {
      throw new Error(`Bucket ${BUCKET_NAME} not found`);
    } else {
      throw new Error(`AWS S3 authentication error: ${error.message}`);
    }
  }
}

async function moveFile(sourcePath, targetDir, filename) {
  const targetPath = path.join(targetDir, filename);
  await fs.ensureDir(targetDir);
  await fs.move(sourcePath, targetPath, { overwrite: true });
}

async function validateConfig() {
  const requiredPaths = {
    "Scan directory": SCAN_DIR,
    "Temporary directory": TMP_DIR,
    "Completed directory": COMPLETED_DIR,
    "Failed directory": FAILED_DIR,
  };

  const missingPaths = Object.entries(requiredPaths)
    .filter(([_, path]) => !path)
    .map(([name]) => name);

  if (!BUCKET_NAME) {
    missingPaths.push("AWS bucket name");
  }

  if (missingPaths.length > 0) {
    throw new Error(
      `Missing required configuration: ${missingPaths.join(", ")}`,
    );
  }
}

async function processFiles() {
  let s3;

  try {
    // Validate configuration
    await validateConfig();

    // Configure and verify AWS authentication
    s3 = await configureAWS();

    // Ensure directories exist
    await fs.ensureDir(SCAN_DIR);
    await fs.ensureDir(TMP_DIR);
    await fs.ensureDir(COMPLETED_DIR);
    await fs.ensureDir(FAILED_DIR);

    // Get all files from SCAN_DIR
    const files = await fs.readdir(SCAN_DIR);

    if (files.length === 0) {
      console.log("No files found in scan directory");
      return;
    }

    console.log(`Found ${files.length} files to process`);

    for (const file of files) {
      const sourcePath = path.join(SCAN_DIR, file);
      const tmpPath = path.join(TMP_DIR, file);

      try {
        // Move file to temporary directory
        await fs.move(sourcePath, tmpPath, { overwrite: true });
        console.log(`Moved ${file} to temporary directory`);

        // Read file content
        const fileContent = await fs.readFile(tmpPath);

        // Upload to S3
        const params = {
          Bucket: BUCKET_NAME,
          Key: file,
          Body: fileContent,
        };

        await s3.upload(params).promise();
        console.log(`Uploaded ${file} to S3 bucket ${BUCKET_NAME}`);

        // Move to completed directory after successful upload
        await moveFile(tmpPath, COMPLETED_DIR, file);
        console.log(`Moved ${file} to completed directory`);
      } catch (error) {
        console.error(`Error processing file ${file}:`, error);

        // If file is in tmp directory, move it to failed directory
        if (await fs.pathExists(tmpPath)) {
          try {
            await moveFile(tmpPath, FAILED_DIR, file);
            console.log(`Moved ${file} to failed directory`);
          } catch (moveError) {
            console.error(`Error moving failed file ${file}:`, moveError);
          }
        } else {
          // If error occurred before moving to tmp, move from source to failed
          try {
            await moveFile(sourcePath, FAILED_DIR, file);
            console.log(`Moved ${file} to failed directory`);
          } catch (moveError) {
            console.error(`Error moving failed file ${file}:`, moveError);
          }
        }
      }
    }

    console.log("All files processed");
  } catch (error) {
    console.error("Fatal error in main process:", error);
    process.exit(1);
  }
}

processFiles();
