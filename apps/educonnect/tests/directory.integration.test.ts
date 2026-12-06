import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { prisma } from "../src/lib/prisma";

class Rollback extends Error {}

test("Danh bạ local giữ một hồ sơ, dùng chung kiểm tra xếp lớp và ghi lịch sử từ Cổng Đoàn", {
  skip: process.env.RUN_DATABASE_TESTS !== "1",
}, async (t) => {
  const [{ ready }] = await prisma.$queryRaw<{ ready: boolean }[]>`
    SELECT to_regprocedure('directory.place_student(text,text,date,text,text,text)') IS NOT NULL AS ready`;
  if (!ready) return t.skip("Chưa cài Danh bạ trên DB kiểm thử");

  await assert.rejects(prisma.$transaction(async (tx) => {
    const suffix = randomUUID().slice(0, 7).toUpperCase();
    const [{ year, today }] = await tx.$queryRaw<{ year: number; today: string }[]>`
      SELECT edu.cur_school_year() AS year, (now() AT TIME ZONE 'UTC')::date::text AS today`;
    const academicYear = await tx.academicYear.findUniqueOrThrow({ where: { schoolYear: year } });
    const first = await tx.doanDepartment.create({ data: { name: `10DA${suffix}`, startYear: year } });
    const second = await tx.doanDepartment.create({ data: { name: `10DB${suffix}`, startYear: year } });
    const from = await tx.schoolClass.findFirstOrThrow({ where: { departmentId: first.id, academicYearId: academicYear.id } });
    const to = await tx.schoolClass.findFirstOrThrow({ where: { departmentId: second.id, academicYearId: academicYear.id } });
    const [{ id: firstAlias }] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM directory.ensure_doan_class_alias(${first.id}, ${first.name}, 10)`;
    const [{ id: secondAlias }] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM directory.ensure_doan_class_alias(${second.id}, ${second.name}, 10)`;
    const admin = await tx.doanUser.create({ data: { username: `directory_admin_${suffix}`, fullName: "Quản trị kiểm thử", role: "ADMIN", passwordHash: "x" } });
    const account = await tx.doanUser.create({ data: { username: `directory_student_${suffix}`, fullName: "Học Sinh Đầu Tiên", role: "MEMBER", passwordHash: "x" } });
    await tx.$queryRaw`SELECT set_config('app.directory_doan_actor', ${admin.id}, true)`;
    const member = await tx.doanMember.create({ data: {
      userId: account.id, code: account.username, fullName: "Học Sinh Đầu Tiên", departmentId: first.id, classId: firstAlias,
    } });
    const student = await tx.student.findUniqueOrThrow({ where: { memberId: member.id } });
    const enrollment = await tx.studentClassEnrollment.findUniqueOrThrow({ where: { studentId_academicYearId: { studentId: student.id, academicYearId: academicYear.id } } });
    assert.equal(enrollment.schoolClassId, from.id);

    await tx.doanDepartment.update({ where: { id: first.id }, data: { name: `10DC${suffix}` } });
    await tx.doanMember.update({ where: { id: member.id }, data: {
      fullName: "Học Sinh Đổi Tên", departmentId: second.id, classId: secondAlias,
    } });
    assert.equal((await tx.schoolClass.findUniqueOrThrow({ where: { id: from.id } })).className, `10DC${suffix}`);
    assert.equal((await tx.student.findUniqueOrThrow({ where: { id: student.id } })).fullName, "Học Sinh Đổi Tên");
    assert.equal((await tx.studentClassEnrollment.findUniqueOrThrow({ where: { id: enrollment.id } })).schoolClassId, to.id);
    const history = await tx.classTransfer.findFirstOrThrow({ where: { studentId: student.id } });
    assert.equal(history.fromClassId, from.id);
    assert.equal(history.toClassId, to.id);
    assert.equal(history.actorEmail, `doan:${admin.username}`);

    await tx.student.update({ where: { id: student.id }, data: { fullName: "Học Sinh Một Nguồn" } });
    assert.equal((await tx.doanMember.findUniqueOrThrow({ where: { id: member.id } })).fullName, "Học Sinh Một Nguồn");
    const [copies] = await tx.$queryRaw<{ profile: boolean; label: boolean }[]>`
      SELECT (m.code IS NOT NULL OR m."fullName" IS NOT NULL OR m.gender IS NOT NULL OR m."dateOfBirth" IS NOT NULL) AS profile,
        d.name IS NOT NULL AS label FROM public."MemberData" m, public."DepartmentData" d WHERE m.id = ${member.id} AND d.id = ${first.id}`;
    assert.deepEqual(copies, { profile: false, label: false });

    await tx.$executeRawUnsafe("SAVEPOINT duplicate_placement");
    await assert.rejects(tx.$queryRaw`
      SELECT id FROM directory.place_student(${student.id}, ${to.id}, ${today}::date, 'Thử xếp trùng', 'QA-1', 'qa@example.test')`, /Học sinh đang ở lớp này/);
    await tx.$executeRawUnsafe("ROLLBACK TO SAVEPOINT duplicate_placement");

    await tx.studentClassEnrollment.delete({ where: { id: enrollment.id } });
    assert.equal((await tx.doanMember.findUniqueOrThrow({ where: { id: member.id } })).status, "TRANSFERRED");
    const [{ activeCount, storedDepartment, storedClass, membershipStatus }] = await tx.$queryRaw<{
      activeCount: bigint; storedDepartment: string | null; storedClass: string | null; membershipStatus: string;
    }[]>`SELECT (SELECT count(*) FROM directory.current_doan_roster WHERE member_id = ${member.id}) AS "activeCount",
      "departmentId" AS "storedDepartment", "classId" AS "storedClass", status::text AS "membershipStatus"
      FROM public."MemberData" WHERE id = ${member.id}`;
    assert.deepEqual([Number(activeCount), storedDepartment, storedClass, membershipStatus], [0, null, null, "ACTIVE"]);
    await tx.$queryRaw`SELECT * FROM edu.sync_reconcile()`;
    assert.equal(await tx.studentClassEnrollment.count({ where: { studentId: student.id } }), 0);
    await tx.studentClassEnrollment.create({ data: { studentId: student.id, schoolClassId: to.id, academicYearId: academicYear.id } });
    assert.equal((await tx.doanMember.findUniqueOrThrow({ where: { id: member.id } })).status, "ACTIVE");
    throw new Rollback();
  }), Rollback);
});
