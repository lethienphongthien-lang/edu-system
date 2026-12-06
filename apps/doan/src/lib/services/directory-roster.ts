import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/** Current school chapters use enrollment. Teacher chapters and archived years retain their own roster. */
export async function directoryRosterScope(departmentId?: string | null): Promise<Prisma.MemberWhereInput> {
  if (!departmentId) return {};
  const [directory] = await db.$queryRaw<{ ready: boolean }[]>`
    SELECT to_regclass('directory.current_doan_roster') IS NOT NULL AS ready`;
  if (!directory.ready) return {};

  const [scope] = await db.$queryRaw<{ ids: string[] }[]>`
    SELECT ARRAY(SELECT member_id FROM directory.current_doan_roster WHERE department_id = ${departmentId}) AS ids
    WHERE EXISTS (
      SELECT 1 FROM directory.school_class c JOIN directory.academic_year y ON y.id = c."academicYearId"
      WHERE c."departmentId" = ${departmentId} AND y."schoolYear" = edu.cur_school_year()
    )`;
  return scope ? { id: { in: scope.ids } } : {};
}

export function isHistoricalRosterStatus(status: string | null | undefined) {
  return status === "TRANSFERRED" || status === "GRADUATED";
}
