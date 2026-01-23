/**
 * Configurations for PostgreSQL
 */
export const PG_CONFIG = {
  HOST: process.env.PG_HOST,
  PORT: +process.env.PG_PORT,
  DATABASE: process.env.PG_DB_NAME,
  USERNAME: process.env.PG_USERNAME,
  PASSWORD: process.env.PG_PASSWORD,
  MAX_CONNECTIONS: Number(process.env.PG_MAX_CONNECTIONS),
  MIN_CONNECTIONS: Number(process.env.PG_MIN_CONNECTIONS),
  IDLE_TIMEOUT_MILLIS: Number(process.env.PG_IDLE_TIMEOUT_MILLIS),
  CONNECTION_TIMEOUT_MILLIS: Number(process.env.PG_CONNECTION_TIMEOUT_MILLIS),
}
