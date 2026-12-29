import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getRegistrationState } from "@/lib/registration.functions";

/** How often an already-open student tab re-checks its access. */
const POLL_MS = 15_000;
/**
 * Two consecutive "no access" reads are required before signing out, so a
 * single transient database blip never kicks a legitimate student.
 */
const CONFIRM_READS = 2;

/**
 * Keeps an already-open student tab in sync with the admin's decisions.
 *
 * When a teacher revokes or blocks a student the server closes the
 * registration and deletes the Supabase user, but a tab that stays open keeps
 * showing cached course content until it reloads. This hook re-reads the
 * registration state while the tab is open and signs the student out (then
 * reloads back to the registration gate) the moment their access ends.
 *
 * `enabled` must be true only for a signed-in visitor who is not a teacher.
 */
export function useStudentKick(enabled: boolean) {
  const readState = useServerFn(getRegistrationState);
  const busy = useRef(false);
  const misses = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;

    const check = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const state = await readState({});
        if (!alive) return;
        if (state.known) {
          misses.current = 0;
          return;
        }
        misses.current += 1;
        if (misses.current < CONFIRM_READS) return;
        // Access is gone: clear the local session and return to the gate. The
        // reload must happen even if signOut fails, so swallow that error.
        await supabase.auth.signOut().catch(() => undefined);
        window.location.reload();
      } catch {
        // A network blip must never sign a student out.
      } finally {
        busy.current = false;
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    const onFocus = () => void check();

    const timer = window.setInterval(() => void check(), POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled, readState]);
}
