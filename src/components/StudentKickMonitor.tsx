import { useAuth } from "@/hooks/useAuth";
import { useStudentKick } from "@/hooks/useStudentKick";

/**
 * Mounted once in the root so every route benefits. Only a signed-in visitor
 * who is not a teacher is polled; teachers and guests are never touched.
 */
export function StudentKickMonitor() {
  const { user, isTeacher } = useAuth();
  useStudentKick(!!user && !isTeacher);
  return null;
}
