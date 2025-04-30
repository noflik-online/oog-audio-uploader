export class ApplicationError extends Error {
  constructor(message, code) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ConfigurationError extends ApplicationError {
  constructor(message) {
    super(message, "CONFIG_ERROR");
  }
}

export class FileProcessingError extends ApplicationError {
  constructor(message) {
    super(message, "FILE_PROCESSING_ERROR");
  }
}

export class S3Error extends ApplicationError {
  constructor(message) {
    super(message, "S3_ERROR");
  }
}
