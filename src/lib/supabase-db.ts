import "server-only";

import { Pool } from "pg";

let pool: Pool | null = null;

function parseJdbcUrl(jdbcUrl: string) {
    const cleanUrl = jdbcUrl.replace(/^jdbc:/, "");
    return new URL(cleanUrl);
}

function buildPool() {
    const jdbcUrl = process.env.SUPABASE_DB_URL;
    const user = process.env.SUPABASE_DB_USERNAME;
    const password = process.env.SUPABASE_DB_PASSWORD;

    if (!jdbcUrl || !user || !password) {
        throw new Error(
            "Missing Supabase DB env. Required: SUPABASE_DB_URL, SUPABASE_DB_USERNAME, SUPABASE_DB_PASSWORD.",
        );
    }

    const parsed = parseJdbcUrl(jdbcUrl);
    const sslMode = parsed.searchParams.get("sslmode");

    return new Pool({
        host: parsed.hostname,
        port: Number(parsed.port || 5432),
        database: parsed.pathname.replace(/^\//, "") || "postgres",
        user,
        password,
        max: 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
        ssl: sslMode === "require" ? { rejectUnauthorized: false } : false,
    });
}

export function getDbPool() {
    if (!pool) {
        pool = buildPool();
    }

    return pool;
}
