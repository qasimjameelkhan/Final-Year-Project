// Make an account an admin, or list all accounts.
//   node makeAdmin.js                -> shows every account and its type
//   node makeAdmin.js you@email.com  -> makes that account an ADMIN
require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const listUsers = async () => {
  const users = await prisma.user.findMany({
    select: { userid: true, email: true, username: true, type: true },
    orderBy: { userid: "asc" },
  });
  console.table(users);
};

(async () => {
  const email = (process.argv[2] || "").trim();
  if (!email) {
    console.log("All accounts:");
    return listUsers();
  }
  const user = await prisma.user.findFirst({ where: { email: { equals: email } } });
  if (!user) {
    console.log(`No account found with the email "${email}". These are the accounts:`);
    return listUsers();
  }
  await prisma.user.update({ where: { userid: user.userid }, data: { type: "ADMIN" } });
  console.log(`Done: ${user.email} (userid ${user.userid}) is now ADMIN.`);
  console.log("Now log out on the website and log in again.");
})()
  .catch((e) => console.error("Error:", e.message))
  .finally(() => prisma.$disconnect());