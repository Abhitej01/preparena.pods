import fs from "node:fs";

import { closeDb, getDb, localDbPath } from "@/lib/db";
import { DEMO_PASSWORD } from "@/lib/constants";
import { SEED_USER_EMAILS } from "@/lib/db/seed-data";

const reset = process.argv.includes("--reset");
const dbPath = localDbPath();

if (reset) {
  closeDb();
  for (const suffix of ["", "-wal", "-shm"]) {
    fs.rmSync(`${dbPath}${suffix}`, { force: true });
  }
}

const db = getDb();

const counts = {
  students: (db.prepare("SELECT COUNT(*) AS count FROM profiles").get() as { count: number }).count,
  pods: (db.prepare("SELECT COUNT(*) AS count FROM pods").get() as { count: number }).count,
  memberships: (
    db.prepare("SELECT COUNT(*) AS count FROM pod_members").get() as { count: number }
  ).count,
  goals: (db.prepare("SELECT COUNT(*) AS count FROM goals").get() as { count: number }).count,
  messages: (db.prepare("SELECT COUNT(*) AS count FROM messages").get() as { count: number })
    .count,
};

console.log(`\nPrepArena local database ${reset ? "reset" : "ready"}`);
console.log(`  Path:         ${dbPath}`);
console.log(`  Students:     ${counts.students}`);
console.log(`  Pods:         ${counts.pods}`);
console.log(`  Memberships:  ${counts.memberships}`);
console.log(`  Goals:        ${counts.goals}`);
console.log(`  Messages:     ${counts.messages}`);
console.log(`\n  Demo login:   ananya@preparena.demo / ${DEMO_PASSWORD}`);
console.log(`  Demo login:   rohan@preparena.demo / ${DEMO_PASSWORD}`);
console.log(`  Seeded users: ${SEED_USER_EMAILS.length}`);

closeDb();
