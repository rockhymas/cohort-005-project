import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus, UserRole } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLanding, NEWEST_COURSE_LIMIT } from "../index.server";

let db: TestDb;
let instructorId: number;
let categoryId: number;
let baseCourseId: number;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  instructorId = base.instructor.id;
  categoryId = base.category.id;
  baseCourseId = base.course.id;
});

// ─── Fixtures ───
// The landing module only reads, so rows go in directly. Kept in one place
// so a schema change touches only this block.

let slugCounter = 0;

function addInstructor(name: string) {
  return db
    .insert(schema.users)
    .values({
      name,
      email: `${name.toLowerCase().replaceAll(" ", ".")}@example.com`,
      role: UserRole.Instructor,
    })
    .returning()
    .get().id;
}

function addCategory(name: string) {
  return db
    .insert(schema.categories)
    .values({ name, slug: name.toLowerCase() })
    .returning()
    .get().id;
}

function addCourse(
  title: string,
  {
    status = CourseStatus.Published,
    createdAt = "2026-01-01T00:00:00.000Z",
    instructor = instructorId,
    category = categoryId,
  } = {}
) {
  slugCounter += 1;
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: `course-${slugCounter}`,
      description: `${title} description`,
      salesCopy: markdown(title),
      instructorId: instructor,
      categoryId: category,
      status,
      createdAt,
    })
    .returning()
    .get().id;
}

function addLessons(courseId: number, perModule: number[]) {
  perModule.forEach((lessonCount, moduleIndex) => {
    const moduleId = db
      .insert(schema.modules)
      .values({
        courseId,
        title: `Module ${moduleIndex}`,
        position: moduleIndex,
      })
      .returning()
      .get().id;
    for (let position = 0; position < lessonCount; position++) {
      db.insert(schema.lessons)
        .values({ moduleId, title: `Lesson ${position}`, position })
        .run();
    }
  });
}

function unpublishEveryCourse() {
  db.update(schema.courses).set({ status: CourseStatus.Draft }).run();
}

function removeEveryCourse() {
  db.delete(schema.courses).run();
}

const landingPage = () => createLanding(db).get();

// ─── Stats ───

describe("stats", () => {
  it("counts only published courses", () => {
    addCourse("Draft", { status: CourseStatus.Draft });
    addCourse("Archived", { status: CourseStatus.Archived });
    addCourse("Second published");

    expect(landingPage().stats.courses).toBe(2);
  });

  it("counts lessons across every module of published courses only", () => {
    addLessons(baseCourseId, [2, 3]);
    const draft = addCourse("Draft", { status: CourseStatus.Draft });
    addLessons(draft, [4]);

    expect(landingPage().stats.lessons).toBe(5);
  });

  it("counts each instructor and category with a published course once", () => {
    const other = addInstructor("Olive Other");
    const design = addCategory("Design");
    addCourse("Same instructor, same category");
    addCourse("Other instructor", { instructor: other, category: design });
    addCourse("Draft only", {
      status: CourseStatus.Draft,
      instructor: addInstructor("Dee Draft"),
      category: addCategory("Unused"),
    });

    const { stats } = landingPage();
    expect(stats.instructors).toBe(2);
    expect(stats.categories).toBe(2);
  });

  it("reports zeros when nothing is published", () => {
    unpublishEveryCourse();

    expect(landingPage()).toEqual({
      stats: { courses: 0, lessons: 0, instructors: 0, categories: 0 },
      newestCourses: [],
    });
  });
});

// ─── Newest courses ───

describe("newestCourses", () => {
  it(`lists the ${NEWEST_COURSE_LIMIT} newest published courses, newest first`, () => {
    removeEveryCourse();
    addCourse("Oldest", { createdAt: "2020-01-01T00:00:00.000Z" });
    addCourse("Newest", { createdAt: "2026-06-03T00:00:00.000Z" });
    addCourse("Middle", { createdAt: "2026-06-01T00:00:00.000Z" });
    addCourse("Newer draft", {
      status: CourseStatus.Draft,
      createdAt: "2026-07-01T00:00:00.000Z",
    });
    addCourse("Second newest", { createdAt: "2026-06-02T00:00:00.000Z" });

    expect(landingPage().newestCourses.map((c) => c.title)).toEqual([
      "Newest",
      "Second newest",
      "Middle",
    ]);
  });

  it("breaks a tie in creation time by the later course", () => {
    removeEveryCourse();
    const at = "2026-06-01T00:00:00.000Z";
    addCourse("First added", { createdAt: at });
    addCourse("Second added", { createdAt: at });

    expect(landingPage().newestCourses.map((c) => c.title)).toEqual([
      "Second added",
      "First added",
    ]);
  });

  it("gives each course its own lesson count, and zero when it has none", () => {
    removeEveryCourse();
    const big = addCourse("Big", { createdAt: "2026-06-03T00:00:00.000Z" });
    const small = addCourse("Small", { createdAt: "2026-06-02T00:00:00.000Z" });
    addCourse("Empty", { createdAt: "2026-06-01T00:00:00.000Z" });
    addLessons(big, [3, 4]);
    addLessons(small, [1]);

    expect(
      landingPage().newestCourses.map((c) => [c.title, c.lessonCount])
    ).toEqual([
      ["Big", 7],
      ["Small", 1],
      ["Empty", 0],
    ]);
  });

  it("carries what a course card shows", () => {
    expect(landingPage().newestCourses).toEqual([
      {
        id: baseCourseId,
        title: "Test Course",
        slug: "test-course",
        description: "A test course",
        coverImageUrl: null,
        instructorName: "Test Instructor",
        categoryName: "Programming",
        lessonCount: 0,
      },
    ]);
  });
});
