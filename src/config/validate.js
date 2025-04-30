export function validateConfig(config) {
  const requiredPaths = {
    "Scan directory": config?.directories?.scan,
    "Temporary directory": config?.directories?.temp,
    "Completed directory": config?.directories?.completed,
    "Failed directory": config?.directories?.failed,
    "AWS bucket name": config?.aws?.bucket,
  };

  const missingPaths = Object.entries(requiredPaths)
    .filter(([_, value]) => !value)
    .map(([name]) => name);

  if (missingPaths.length > 0) {
    throw new Error(
      `Missing required configuration: ${missingPaths.join(", ")}`,
    );
  }
}
