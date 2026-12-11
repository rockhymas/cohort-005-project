import { db } from "~/db";
import { getLandingPage, type Db } from "./lib/landing";

export type {
  FeaturedCourse,
  LandingPage,
  LandingStats,
} from "./lib/landing";
export { FEATURED_COURSE_LIMIT } from "./lib/landing";

/**
 * The landing page's content bound to a database. The app uses `landing`,
 * which reads the app database; tests build their own against a test
 * database.
 */
export function createLanding(database: Db) {
  return {
    /**
     * What the landing page shows: totals across published courses, and the
     * newest published courses with their lesson counts.
     */
    get() {
      return getLandingPage(database);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const landing = /* @__PURE__ */ createLanding(db);
