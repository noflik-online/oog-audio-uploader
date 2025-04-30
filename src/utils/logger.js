class Logger {
  info(message, ...args) {
    console.log(message, ...args);
  }

  error(message, ...args) {
    console.error(message, ...args);
  }

  debug(message, ...args) {
    if (process.env.DEBUG) {
      console.debug(message, ...args);
    }
  }
}

export const logger = new Logger();
