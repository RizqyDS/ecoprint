
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const bcrypt = require("bcrypt");
const db = require("../config/database");

const rl = readline.createInterface({
  input: stdin,
  output: stdout,
});

async function createOwner() {
  try {
    console.log("\n=== Create Arkaz Owner Account ===\n");

    const name = (await rl.question("Owner name: ")).trim();
    const email = (await rl.question("Owner email: "))
      .trim()
      .toLowerCase();
    const password = await rl.question("Owner password: ");

    if (!name || !email || !password) {
      throw new Error("All fields are required.");
    }

    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    // Check whether an Owner already exists
    const ownerCheck = await db.query(
      "SELECT id FROM users WHERE role = 'owner' LIMIT 1"
    );

    if (ownerCheck.rows.length > 0) {
      throw new Error("An Owner account already exists.");
    }

    // Check whether the email is already registered
    const emailCheck = await db.query(
      "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
      [email]
    );

    if (emailCheck.rows.length > 0) {
      throw new Error("This email is already registered.");
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Insert Owner account
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'owner')
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );

    console.log("\nOwner account created successfully!");
    console.table(result.rows);
  } catch (error) {
    console.error("\nFailed:", error.message);
  } finally {
    rl.close();
    await db.end();
  }
}

createOwner();
