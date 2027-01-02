function write(level, message, fields = {}) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...fields,
  };

  process.stdout.write(`${JSON.stringify(entry)}\n`);
}

export const logger = {
  info(message, fields) {
    write("info", message, fields);
  },
  error(message, fields) {
    write("error", message, fields);
  },
};
