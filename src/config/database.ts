import pg from "pg";

// One connection pool for the whole app. It logs in as sf_api (from DATABASE_URL in .env).
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

// Runs your queries as a signed-in user, so the database security rules (RLS) apply.
// Example:
//   const result = await queryAsUser(userId, (client) =>
//     client.query("select * from leads where id = $1", [id]),
//   );
export const queryAsUser = <T>(
  userId: string,
  run: (client: pg.PoolClient) => Promise<T>,
): Promise<T> => {
  return runInTransaction(
    "authenticated",
    { sub: userId, role: "authenticated" },
    run,
  );
};

// Runs your queries as the system: ignores the security rules. Only for login and admin jobs.
export const queryAsService = <T>(
  run: (client: pg.PoolClient) => Promise<T>,
): Promise<T> => {
  return runInTransaction("service_role", { role: "service_role" }, run);
};

// Runs your queries as nobody signed in.
export const queryAsAnon = <T>(
  run: (client: pg.PoolClient) => Promise<T>,
): Promise<T> => {
  return runInTransaction("anon", { role: "anon" }, run);
};

// Opens a transaction, says WHO is asking, runs the queries, then commits (or rolls back on error).
const runInTransaction = async <T>(
  role: "authenticated" | "service_role" | "anon",
  claims: Record<string, string>,
  run: (client: pg.PoolClient) => Promise<T>,
): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(`set local role ${role}`);
    await client.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(claims),
    ]);
    const result = await run(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
};
