import { Pool } from "pg";
import { PG_CONFIG } from "../../configs";

export const pg = new Pool({
  user: PG_CONFIG.USERNAME,
  host: PG_CONFIG.HOST,
  database: PG_CONFIG.DATABASE,
  password: PG_CONFIG.PASSWORD,
  port: PG_CONFIG.PORT,
  max: PG_CONFIG.MAX_CONNECTIONS,
  min: PG_CONFIG.MIN_CONNECTIONS,
  idleTimeoutMillis: PG_CONFIG.IDLE_TIMEOUT_MILLIS,
  connectionTimeoutMillis: PG_CONFIG.CONNECTION_TIMEOUT_MILLIS,
});
