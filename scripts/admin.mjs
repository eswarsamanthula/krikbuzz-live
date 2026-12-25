import pg from "pg";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run admin -- verified@example.org");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const result = await db.query(
    "UPDATE fans SET role='admin' WHERE email=$1 RETURNING id,email,name",
    [email],
  );
  const row = result.rows[0];
  if (!row) {
    console.error("No account found. Sign up with that email first.");
    process.exitCode = 1;
  } else {
    console.log(`Promoted ${row.name} <${row.email}> (${row.id}) to admin.`);
  }
} finally {
  await db.end();
}
