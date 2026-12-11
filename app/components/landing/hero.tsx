import { Link } from "react-router";
import { ArrowRight, BookOpen, Sparkles, User } from "lucide-react";
import { Button } from "~/components/ui/button";
import { CourseImage } from "~/components/course-image";
import type {
  FeaturedCourse,
  LandingStats,
} from "~/modules/landing/index.server";

export function Hero({
  stats,
  spotlight,
  signedIn,
}: {
  stats: LandingStats;
  spotlight: FeaturedCourse[];
  signedIn: boolean;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10rem] size-[36rem] rounded-full bg-chart-1/15 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-6 py-20 lg:grid-cols-[1.15fr_1fr] lg:py-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-chart-1" />
            {stats.courses} courses · {stats.lessons} lessons and counting
          </p>
          <h1 className="mt-6 text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
            Learn to code,
            <br />
            <span className="text-chart-1">at your own pace.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Structured courses built by experienced instructors. Track your
            progress, take quizzes, and build real-world skills.
          </p>
          <HeroActions signedIn={signedIn} />
          <StatRow stats={stats} />
        </div>
        <CourseStack courses={spotlight} />
      </div>
    </section>
  );
}

function HeroActions({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="mt-10 flex flex-wrap items-center gap-3">
      <Button asChild size="lg">
        <Link to="/courses">
          Browse Courses
          <ArrowRight className="ml-2 size-4" />
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline">
        {signedIn ? (
          <Link to="/dashboard">Go to your dashboard</Link>
        ) : (
          <Link to="/signup">Create a free account</Link>
        )}
      </Button>
    </div>
  );
}

function StatRow({ stats }: { stats: LandingStats }) {
  const items = [
    { value: stats.courses, label: "Courses" },
    { value: stats.lessons, label: "Lessons" },
    { value: stats.instructors, label: "Instructors" },
    { value: stats.categories, label: "Topics" },
  ];
  return (
    <dl className="mt-14 grid max-w-xl grid-cols-2 gap-6 border-t border-border pt-8 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 text-3xl font-bold tracking-tight">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function CourseStack({ courses }: { courses: FeaturedCourse[] }) {
  const [front, ...behind] = courses;
  if (!front) return null;
  return (
    <div className="relative mx-auto hidden w-full max-w-md lg:block">
      {behind.slice(0, 2).map((course, index) => (
        <div
          key={course.id}
          aria-hidden
          className={`absolute inset-x-6 top-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm ${
            index === 0
              ? "-translate-y-6 rotate-3"
              : "-translate-y-10 -rotate-3"
          }`}
        >
          <CourseImage
            src={course.coverImageUrl}
            alt=""
            className="aspect-video w-full object-cover opacity-70"
          />
        </div>
      ))}
      <SpotlightCard course={front} />
    </div>
  );
}

function SpotlightCard({ course }: { course: FeaturedCourse }) {
  return (
    <Link
      to={`/courses/${course.slug}`}
      className="group relative block overflow-hidden rounded-xl border border-border bg-card shadow-xl transition-transform hover:-translate-y-1"
    >
      <CourseImage
        src={course.coverImageUrl}
        alt={course.title}
        className="aspect-video w-full object-cover"
      />
      <div className="p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-chart-1">
          New · {course.categoryName}
        </p>
        <p className="mt-1 text-lg font-semibold group-hover:underline">
          {course.title}
        </p>
        <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <User className="size-3" />
            {course.instructorName}
          </span>
          <span className="flex items-center gap-1">
            <BookOpen className="size-3" />
            {course.lessonCount} lessons
          </span>
        </div>
      </div>
    </Link>
  );
}
