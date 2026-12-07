
const { initializeDatabase, db } = require("./database/db");

async function main() {
  try {
    await initializeDatabase();

    const result = await db.execute(
      "SELECT COUNT(*) AS count FROM employees"
    );

    console.log(
      "Cloud employees currently:",
      result.rows[0].count
    );
  } catch (error) {
    console.error("Initialization failed:", error);
  } finally {
    await db.close();
  }
}

main();
