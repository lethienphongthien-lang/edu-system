import { createHash } from "node:crypto";
import { one, rows } from "./db";

const bucketFor = (kind: "teacher" | "student", user: string) => createHash("sha256").update(`${kind}:${user}`).digest("hex");

export async function takeLoginAttempt(kind: "teacher" | "student", user: string) {
  const recorded = await one<{ bucket: string }>(`
    INSERT INTO learn.login_budget(bucket,count,expires_at) VALUES ($1,1,now()+interval '10 minutes')
    ON CONFLICT (bucket) DO UPDATE
      SET count=CASE WHEN login_budget.expires_at <= now() THEN 1 ELSE login_budget.count+1 END,
          expires_at=CASE WHEN login_budget.expires_at <= now() THEN EXCLUDED.expires_at ELSE login_budget.expires_at END
      WHERE login_budget.expires_at <= now() OR login_budget.count<12
    RETURNING bucket`, [bucketFor(kind, user)]);
  return !!recorded;
}

export async function resetLoginAttempts(kind: "teacher" | "student", user: string) {
  await rows("DELETE FROM learn.login_budget WHERE bucket=$1 OR expires_at < now() - interval '1 day'", [bucketFor(kind, user)]);
}
