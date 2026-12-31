import { expect, test } from '@playwright/test';
import {
  bootstrapParentFamily,
  bootstrapTeacherMembership,
  callRpc,
  createLocalUser,
  deleteLocalUser,
  insertRest,
  queryRest,
  seedBrowserSession,
  signInLocalUser,
  uniqueTag,
} from './helpers/localStack';

test.describe('Multi-Tenant Teacher Classroom & PostgREST RLS Isolation', () => {
  const createdUserIds: string[] = [];

  test.afterAll(async () => {
    for (const id of createdUserIds) {
      await deleteLocalUser(id);
    }
  });

  test('Teacher A unlocks level, Parent A links Child A by class_code, and Tenant B gets 0 cross-tenant rows', async ({
    page,
  }) => {
    const tag = uniqueTag('rls');
    const password = 'LocalPassword!2026';

    // Seed 4 real local GoTrue accounts across two independent tenants
    const [teacherA, teacherB, parentA, parentB] = await Promise.all([
      createLocalUser({
        email: `teacher-a-${tag}@school-a.local`,
        password,
        role: 'teacher',
        displayName: `Ms. Eleni ${tag}`,
      }),
      createLocalUser({
        email: `teacher-b-${tag}@school-b.local`,
        password,
        role: 'teacher',
        displayName: `Mr. Kostas ${tag}`,
      }),
      createLocalUser({
        email: `parent-a-${tag}@family-a.local`,
        password,
        role: 'parent',
        displayName: `Parent A ${tag}`,
      }),
      createLocalUser({
        email: `parent-b-${tag}@family-b.local`,
        password,
        role: 'parent',
        displayName: `Parent B ${tag}`,
      }),
    ]);
    createdUserIds.push(teacherA.id, teacherB.id, parentA.id, parentB.id);

    const [sessionTA, sessionTB, sessionPA, sessionPB] = await Promise.all([
      signInLocalUser(teacherA.email, password),
      signInLocalUser(teacherB.email, password),
      signInLocalUser(parentA.email, password),
      signInLocalUser(parentB.email, password),
    ]);

    await Promise.all([
      bootstrapTeacherMembership({
        userId: teacherA.id,
        accessToken: sessionTA.access_token,
        displayName: teacherA.displayName,
      }),
      bootstrapTeacherMembership({
        userId: teacherB.id,
        accessToken: sessionTB.access_token,
        displayName: teacherB.displayName,
      }),
    ]);

    const [familyA, familyB] = await Promise.all([
      bootstrapParentFamily({
        userId: parentA.id,
        accessToken: sessionPA.access_token,
        displayName: parentA.displayName,
      }),
      bootstrapParentFamily({
        userId: parentB.id,
        accessToken: sessionPB.access_token,
        displayName: parentB.displayName,
      }),
    ]);

    // Seed School A (Platform-Admin provisioned in production) & Teacher A membership
    const schoolA = await insertRest<{ id: string; name: string }>('schools', {
      name: `Alpha Greek School ${tag}`,
      country_code: 'GB',
      teacher_join_code: `SCHA-${tag.slice(-5).toUpperCase()}`,
      created_by_user_id: teacherA.id,
    });
    await insertRest('school_memberships', {
      school_id: schoolA.id,
      user_id: teacherA.id,
      role: 'school_admin',
      status: 'active',
    });

    const classCodeA = `ALPHA-${tag.slice(-4).toUpperCase()}`;
    const classroomA = await insertRest<{ id: string; class_code: string }>(
      'classrooms',
      {
        teacher_user_id: teacherA.id,
        school_id: schoolA.id,
        school_name: schoolA.name,
        class_name: 'Year 1 Alpha',
        teacher_display_name: teacherA.displayName,
        class_code: classCodeA,
        active_term: 1,
      },
      sessionTA.access_token,
    );

    const dueAtIso = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    await insertRest(
      'class_level_releases',
      {
        classroom_id: classroomA.id,
        level_id: 'alpha-01',
        status: 'unlocked',
        release_at: new Date(Date.now() - 3600 * 1000).toISOString(),
        due_at: dueAtIso,
      },
      sessionTA.access_token,
    );

    // Seed separate School B & Classroom B (Tenant B)
    const schoolB = await insertRest<{ id: string; name: string }>('schools', {
      name: `Beta Greek School ${tag}`,
      country_code: 'GB',
      teacher_join_code: `SCHB-${tag.slice(-5).toUpperCase()}`,
      created_by_user_id: teacherB.id,
    });
    await insertRest('school_memberships', {
      school_id: schoolB.id,
      user_id: teacherB.id,
      role: 'school_admin',
      status: 'active',
    });

    await insertRest(
      'classrooms',
      {
        teacher_user_id: teacherB.id,
        school_id: schoolB.id,
        school_name: schoolB.name,
        class_name: 'Year 2 Beta',
        teacher_display_name: teacherB.displayName,
        class_code: `BETA-${tag.slice(-4).toUpperCase()}`,
        active_term: 1,
      },
      sessionTB.access_token,
    );

    // Parent A creates Child A & links to Teacher A via real class_code RPC
    const childA = await insertRest<{ id: string; display_name: string }>(
      'child_profiles',
      {
        family_id: familyA.familyId,
        display_name: `ElenaA${tag.slice(-3)}`,
        age: 6,
      },
      sessionPA.access_token,
    );
    const linkRes = await callRpc<{ ok: boolean; classroom?: { id: string } }>(
      'link_child_by_class_code',
      { p_child_id: childA.id, p_class_code: classCodeA, p_policy_version: 'v1.0' },
      sessionPA.access_token,
    );
    expect(linkRes.ok).toBe(true);
    expect(linkRes.classroom?.id).toBe(classroomA.id);

    // Parent B creates unlinked Child B
    const childB = await insertRest<{ id: string }>(
      'child_profiles',
      {
        family_id: familyB.familyId,
        display_name: `NikosB${tag.slice(-3)}`,
        age: 7,
      },
      sessionPB.access_token,
    );

    // Assert Tenant A authorised reads succeed
    const parentAReleases = await queryRest<{ level_id: string; status: string }>(
      'class_level_releases',
      `classroom_id=eq.${classroomA.id}`,
      sessionPA.access_token,
    );
    expect(parentAReleases.some((r) => r.level_id === 'alpha-01' && r.status === 'unlocked')).toBe(
      true,
    );

    const teacherAChildren = await queryRest<{ id: string }>(
      'child_profiles',
      `classroom_id=eq.${classroomA.id}`,
      sessionTA.access_token,
    );
    expect(teacherAChildren.map((c) => c.id)).toEqual([childA.id]);

    // Assert strict cross-tenant RLS isolation (0 rows leaked to Parent B or Teacher B)
    expect(
      await queryRest('child_profiles', `id=eq.${childA.id}`, sessionPB.access_token),
    ).toEqual([]);
    expect(
      await queryRest('classrooms', `id=eq.${classroomA.id}`, sessionPB.access_token),
    ).toEqual([]);
    expect(
      await queryRest(
        'class_level_releases',
        `classroom_id=eq.${classroomA.id}`,
        sessionPB.access_token,
      ),
    ).toEqual([]);

    expect(
      await queryRest('classrooms', `id=eq.${classroomA.id}`, sessionTB.access_token),
    ).toEqual([]);
    expect(
      await queryRest('child_profiles', `id=eq.${childA.id}`, sessionTB.access_token),
    ).toEqual([]);
    expect(
      await queryRest(
        'class_level_releases',
        `classroom_id=eq.${classroomA.id}`,
        sessionTB.access_token,
      ),
    ).toEqual([]);

    // Teacher A must not see unlinked Child B either
    expect(
      await queryRest('child_profiles', `id=eq.${childB.id}`, sessionTA.access_token),
    ).toEqual([]);

    // UI Verification: Parent A enters Child A -> sees unlocked alpha-01 homework
    await seedBrowserSession(page, sessionPA);
    await page.goto('/profiles');
    await expect(page.getByText(childA.display_name)).toBeVisible({ timeout: 12_000 });
    await page.getByText(childA.display_name).first().click();
    await expect(page).toHaveURL(/\/kid/, { timeout: 10_000 });
    await page.goto('/kid/alphabet');
    await expect(page.getByText(/Εργασία Εβδομάδας • Due Next/i)).toBeVisible({ timeout: 12_000 });
    await expect(page.getByText(/Α\s*α|Άλφα|Alpha/i).first()).toBeVisible();
  });
});
