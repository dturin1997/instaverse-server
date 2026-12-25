// Raw driver messages may contain credentials, connection strings or duplicate emails.
const hints = new Map([
  [
    11000,
    "Duplicate emails prevent the unique index. Review case-insensitive duplicates in users before retrying.",
  ],
  [
    85,
    "Index options conflict. Compare existing users indexes with the email index definition.",
  ],
  [86, "Index keys conflict. Check the existing users indexes."],
  [
    13,
    "Insufficient database permissions. Check the target database and index creation privileges.",
  ],
  [
    18,
    "Authentication failed. Check the database user, encoded password and authSource.",
  ],
  [8000, "Atlas rejected the request. Check credentials and cluster access."],
  [
    "ENOTFOUND",
    "DNS lookup failed. Check the MongoDB hostname and cluster status.",
  ],
  ["EAI_AGAIN", "DNS lookup temporarily failed. Check DNS availability."],
  ["ECONNREFUSED", "Connection refused. Check the database host and port."],
  [
    "ETIMEDOUT",
    "Connection timed out. Check network access and the Atlas IP access list.",
  ],
  [
    "MongoParseError",
    "Check the MONGO_URI format, encoded credentials and supported driver options.",
  ],
  [
    "MongooseServerSelectionError",
    "No server available. Check cluster status, TLS and the Atlas IP access list for Railway egress.",
  ],
]);

export function databaseError(stage, error) {
  const failures = [error, error?.cause, error?.reason?.error];
  for (const server of error?.reason?.servers?.values?.() ?? []) {
    failures.push(server.error, server.error?.cause);
  }
  for (const key of ["code", "name"]) {
    for (const failure of failures) {
      const code = failure?.[key];
      if (hints.has(code))
        return `MongoDB ${stage} failed (${code}). ${hints.get(code)}`;
    }
  }
  const code = Number.isInteger(error?.code) ? ` (code ${error.code})` : "";
  return `MongoDB ${stage} failed${code}. Check database logs for details.`;
}
