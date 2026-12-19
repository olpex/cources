import { useCallback, useEffect, useRef, useState } from "react";
import { courses as seedCourses, fetchNotes, type SlideNote } from "@/data/courses";
import { extractDocId, type ParsedDoc, type ParsedSlide } from "@/lib/gdocs-parse";
import { supabase } from "@/integrations/supabase/client";
import { formatPracticalTask } from "@/lib/practical-format";
import { shortPracticalTopic } from "@/lib/practical-label";
import { countModules, isSuspiciousShrink, mayWriteContent } from "@/lib/content-guard";


export type ModuleItem = {
  id: string;
  title: string;
  url: string;
  slides?: number;
  /** id of a bundled notes JSON in /public/notes (read-only source) */
  builtinNotesId?: string;
  /** custom notes text; overrides builtin notes when present */
  notes?: string;
  /** structured notes imported from a Google Doc tab */
  notesDoc?: ParsedSlide[];
  /** Google Docs tab id this module was imported from */
  sourceTabId?: string;
  /** link to the PDF/Doc summary shown as "Конспект" */
  summaryUrl?: string;
  /** link to the self-check app shown as "Самоперевірка" */
  selfCheckUrl?: string;
  /** вбудована самоперевірка (питання з конспекту); має пріоритет над selfCheckUrl */
  selfCheck?: import("@/lib/self-check").SelfCheck;
  /** link to the Google Form shown as "Тест" */
  testUrl?: string;
  /** task text for AI-graded practical work */
  practicalTask?: string;
  /** Short button-only topic, without numbering. */
  practicalButtonTitle?: string;
  /** several practical tasks (Google Doc sub-tabs), keyed by sub-tab id */
  practicals?: { id: string; title: string; task: string; buttonTitle?: string }[];
  /** false = module is shown but locked for students */
  active?: boolean;
  /** extra links (Drive, OneDrive, Gemini, Claude…) */
  materials?: MaterialItem[];
};

export type MaterialItem = { id: string; title: string; url: string };

export type ExternalCourseItem = { id: string; title: string; url: string; description: string };

export type CourseItem = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  modules: ModuleItem[];
  /** false = course is visible but locked for students */
  active?: boolean;
  /** Google Doc this course was imported from */
  sourceDocId?: string;
  sourceDocUrl?: string;
  /** Viber community invite link shown on the course page */
  viberUrl?: string;
  /** Separate Viber community containing course knowledge-base materials. */
  knowledgeBaseUrl?: string;
  /** Google Drive PDF "Синхронізація очікувань" */
  expectationsUrl?: string;
  /** whether students see the expectations button */
  expectationsVisible?: boolean;
  /** YouTube recordings, sorted by publish date */
  videos?: VideoItem[];
  /** Ukrainian-language courses on external learning platforms. */
  externalCourses?: ExternalCourseItem[];
  /** test results removed by the admin (keys from resultKey) */
  hiddenResults?: string[];
};

export type VideoItem = {
  id: string;
  videoId: string;
  url: string;
  title: string;
  publishedAt?: string;
};

const LEGACY_STORAGE_KEY = "lms-content-v1";
const ROW_ID = "main";

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function seed(): CourseItem[] {
  return seedCourses.map((c) => ({
    id: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    description: c.description,
    ...(c.viberUrl ? { viberUrl: c.viberUrl } : {}),
    modules: c.presentations.map((p) => ({
      id: p.id,
      title: p.title,
      url: p.url,
      slides: p.slides,
      builtinNotesId: p.id,
    })),
  }));
}

/** Content saved in this browser before the shared database existed. */
function legacyLocal(): CourseItem[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CourseItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * A failed read is NOT an empty database. Treating the two the same once wiped
 * the shared row: the app fell back to the built-in seed and published it.
 */
type RemoteRead =
  | { status: "ok"; courses: CourseItem[] }
  | { status: "empty" }
  | { status: "error"; message: string };

async function fetchRemote(): Promise<RemoteRead> {
  try {
    // Вміст видає функція з перевіркою прав: гість отримує лише картки курсів
    // (назва, опис), слухач — повний вміст своїх курсів, викладач — усіх.
    const gated = await supabase.rpc("read_course_content");
    if (!gated.error) {
      const parsed = (gated.data ?? []) as unknown as CourseItem[];
      if (!Array.isArray(parsed) || parsed.length === 0) return { status: "empty" };
      return { status: "ok", courses: parsed };
    }
    // Функції ще немає в базі (міграцію не застосовано) — читаємо таблицю, як раніше.
    const { data, error } = await supabase
      .from("site_content")
      .select("data")
      .eq("id", ROW_ID)
      .maybeSingle();
    if (error) return { status: "error", message: error.message };
    if (!data) return { status: "empty" };
    const parsed = data.data as unknown as CourseItem[];
    if (!Array.isArray(parsed) || parsed.length === 0) return { status: "empty" };
    return { status: "ok", courses: parsed };
  } catch (e) {
    return { status: "error", message: e instanceof Error ? e.message : String(e) };
  }
}

async function saveRemote(courses: CourseItem[]) {
  const { error } = await supabase
    .from("site_content")
    .upsert({ id: ROW_ID, data: courses as never, updated_at: new Date().toISOString() });
  if (error) throw error;
}


/** Serialise bundled slide notes into editable plain text. */
export function slidesToText(slides: SlideNote[]): string {
  return slides
    .map((s) => {
      const head = `Слайд ${s.n}${s.kind ? ` — ${s.kind}` : ""}`;
      const body = s.paragraphs.join("\n\n");
      const src = s.sources ? `\n\nДжерела: ${s.sources}` : "";
      return `${head}\n\n${body}${src}`;
    })
    .join("\n\n———\n\n");
}

export function docSlidesToText(slides: ParsedSlide[]): string {
  return slides
    .map((s) => {
      const body = s.blocks
        .map((b) => (b.type === "li" ? `${"  ".repeat(b.level ?? 0)}• ${b.text}` : b.text))
        .join("\n\n");
      return `${s.title}\n\n${body}`;
    })
    .join("\n\n———\n\n");
}

export async function builtinNotesText(id: string): Promise<string> {
  const data = await fetchNotes(id);
  return slidesToText(data.slides);
}

function sameSlides(a: ParsedSlide[] | undefined, b: ParsedSlide[]) {
  return JSON.stringify(a ?? null) === JSON.stringify(b);
}

/** Merge a parsed Google Doc into an existing course (or build a new one), in place. */
export type SyncScope = "all" | "notes" | "practicals";

function mergeDoc(course: CourseItem | null, doc: ParsedDoc, url: string, scope: SyncScope = "all"): CourseItem {
  if (course && scope !== "all") {
    const full = mergeDoc(course, doc, url, "all");
    const byId = new Map(full.modules.map((m) => [m.id, m]));
    const practicalKeys = ["practicalTask", "practicalButtonTitle", "practicals"] as const;
    const modules: ModuleItem[] = [];
    for (const prev of course.modules) {
      const next = byId.get(prev.id);
      byId.delete(prev.id);
      if (!next) { modules.push(prev); continue; }
      if (scope === "practicals") {
        const m: ModuleItem = { ...prev };
        for (const k of practicalKeys) delete (m as Record<string, unknown>)[k];
        for (const k of practicalKeys) if (next[k] !== undefined) (m as Record<string, unknown>)[k] = next[k];
        modules.push(m);
      } else {
        const m: ModuleItem = { ...next };
        for (const k of practicalKeys) delete (m as Record<string, unknown>)[k];
        for (const k of practicalKeys) if (prev[k] !== undefined) (m as Record<string, unknown>)[k] = prev[k];
        modules.push(m);
      }
    }
    // New tabs: only a notes refresh adds new modules (without practical tasks).
    if (scope === "notes") {
      for (const m of byId.values()) {
        if (course.modules.some((x) => x.id === m.id)) continue;
        const { practicalTask: _a, practicalButtonTitle: _b, practicals: _c, ...rest } = m;
        modules.push(rest as ModuleItem);
      }
    }
    return { ...course, modules };
  }
  const base: CourseItem = course ?? {
    id: uid(),
    title: doc.title,
    subtitle: "",
    description: "",
    modules: [],
  };

  // Match existing modules by tab id first, then by title, then by presentation url.
  const pool = [...base.modules];
  const takeMatch = (m: { tabId: string; title: string; url: string }): ModuleItem | undefined => {
    const byId = pool.findIndex((x) => x.sourceTabId && x.sourceTabId === m.tabId);
    const idx =
      byId >= 0
        ? byId
        : pool.findIndex(
            (x) =>
              x.title.trim().toLowerCase() === m.title.trim().toLowerCase() ||
              (!!m.url && !!x.url && x.url === m.url),
          );
    if (idx < 0) return undefined;
    return pool.splice(idx, 1)[0];
  };

  const imported: ModuleItem[] = doc.modules.map((m) => {
    const prev = takeMatch(m);
    const extras = {
      ...(prev ? { active: prev.active } : {}),
      ...(m.summaryUrl ? { summaryUrl: m.summaryUrl } : {}),
      ...(m.selfCheckUrl ? { selfCheckUrl: m.selfCheckUrl } : {}),
      ...(m.testUrl ? { testUrl: m.testUrl } : {}),
      ...(m.practicalTask ? { practicalTask: formatPracticalTask(m.practicalTask) } : {}),
      ...(m.practicalTask ? { practicalButtonTitle: shortPracticalTopic(m.title, m.practicalTask) } : {}),
      ...(m.practicals?.length ? { practicals: m.practicals.map((p) => ({ ...p, task: formatPracticalTask(p.task), buttonTitle: shortPracticalTopic(p.title, p.task) })) } : {}),
    };
    if (!prev) {
      return {
        id: uid(),
        title: m.title,
        url: m.url,
        slides: m.slides.length,
        notesDoc: m.slides,
        sourceTabId: m.tabId,
        ...extras,
      };
    }
    const unchanged =
      prev.title === m.title &&
      prev.url === (m.url || prev.url) &&
      prev.sourceTabId === m.tabId &&
      (prev.summaryUrl ?? undefined) === m.summaryUrl &&
      (prev.selfCheckUrl ?? undefined) === m.selfCheckUrl &&
      (prev.testUrl ?? undefined) === m.testUrl &&
      (prev.practicalTask ?? undefined) === extras.practicalTask &&
      JSON.stringify(prev.practicals ?? []) === JSON.stringify(extras.practicals ?? []) &&
      sameSlides(prev.notesDoc, m.slides);
    if (unchanged) return prev;
    const { summaryUrl: _s, selfCheckUrl: _c, testUrl: _t, practicalTask: _p, practicals: _pp, ...rest } = prev;
    return {
      ...rest,
      title: m.title,
      url: m.url || prev.url || "",
      slides: m.slides.length,
      notesDoc: m.slides,
      sourceTabId: m.tabId,
      ...extras,
    };
  });

  // Anything left in the pool that came from the doc was removed from the doc → drop it.
  // Manually added modules (no sourceTabId and no doc match) are kept.
  const manual = pool.filter((m) => !m.sourceTabId);

  const nextTitle = course && course.title !== doc.title ? doc.title : base.title;

  return {
    ...base,
    title: nextTitle,
    modules: [...imported, ...manual],
    sourceDocId: doc.docId,
    sourceDocUrl: url,
  };
}


/**
 * Shared content stored in Lovable Cloud so every device sees the same courses.
 * Only a signed-in teacher (`canEdit`) writes changes back.
 */
export function useContent(canEdit = false) {
  const [courses, setCourses] = useState<CourseItem[]>(seed);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const dirty = useRef(false);
  const canEditRef = useRef(canEdit);
  canEditRef.current = canEdit;
  /** Modules confirmed in the shared row — the baseline for the overwrite guard. */
  const knownModules = useRef(0);
  /** Remote read failed: never publish local content in that state. */
  const readFailed = useRef(false);
  /** Explicit destructive actions (delete a course, reset) bypass the shrink guard. */
  const allowShrink = useRef(false);
  /**
   * True only when the content on screen was read with teacher rights. A guest or
   * student read returns course cards without modules; saving that copy would
   * erase every module, so writes stay blocked until a teacher read completes.
   */
  const editorRead = useRef(false);
  const [editorReady, setEditorReady] = useState(false);
  /** Newest read wins: a slow guest read must not replace a later teacher read. */
  const readSeq = useRef(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      const seq = ++readSeq.current;
      const asEditor = canEditRef.current;
      const remote = await fetchRemote();
      if (!active) return;
      if (seq !== readSeq.current) {
        setHydrated(true);
        return;
      }
      if (remote.status !== "error") {
        editorRead.current = asEditor;
        setEditorReady(asEditor);
      }
      if (remote.status === "ok") {
        setCourses(remote.courses);
        knownModules.current = countModules(remote.courses);
        readFailed.current = false;
      } else if (remote.status === "empty") {
        // The shared row really is empty — offer the bundled content, but do not
        // publish it until the teacher signs in (unchanged behaviour).
        setCourses(legacyLocal() ?? seed());
        knownModules.current = 0;
        readFailed.current = false;
      } else {
        // Keep what we have locally on screen, but block every write: the remote
        // content is unknown, so any save would overwrite it blindly.
        readFailed.current = true;
        setStorageError(
          "Не вдалося прочитати спільну базу. Зміни заблоковано, щоб не перезаписати матеріали — перезавантажте сторінку.",
        );
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // First teacher to sign in publishes the local content — only into a genuinely
  // empty row, never after a failed read.
  /**
   * Re-read the shared content with the current session. Access depends on who
   * is signed in, so the copy loaded as a guest is stale after sign-in.
   */
  const refreshAccess = useCallback(async () => {
    const seq = ++readSeq.current;
    const asEditor = canEditRef.current;
    const remote = await fetchRemote();
    if (seq !== readSeq.current) return;
    if (remote.status === "error") {
      readFailed.current = true;
      setStorageError(
        "Не вдалося прочитати спільну базу. Зміни заблоковано, щоб не перезаписати матеріали — перезавантажте сторінку.",
      );
      return;
    }
    readFailed.current = false;
    if (remote.status === "ok") {
      dirty.current = false;
      allowShrink.current = false;
      knownModules.current = countModules(remote.courses);
      setCourses(remote.courses);
    } else {
      knownModules.current = 0;
    }
    editorRead.current = asEditor;
    setEditorReady(asEditor);
    setStorageError(null);
  }, []);

  // A teacher who signs in on an already loaded page still holds the guest copy:
  // load the full content before anything can be saved.
  useEffect(() => {
    if (!hydrated || !canEdit || editorRead.current) return;
    void refreshAccess();
  }, [hydrated, canEdit, refreshAccess]);

  useEffect(() => {
    if (!hydrated || readFailed.current || !canEdit || !editorReady) return;
    if (knownModules.current > 0) return;
    if (countModules(courses) === 0) return;
    knownModules.current = countModules(courses);
    saveRemote(courses).catch(() =>
      setStorageError("Не вдалося зберегти зміни у спільній базі. Перевірте вхід і зв'язок."),
    );
  }, [hydrated, canEdit, editorReady, courses]);


  useEffect(() => {
    if (!hydrated || !dirty.current || !canEditRef.current) return;
    if (readFailed.current) {
      setStorageError(
        "Не вдалося прочитати спільну базу. Зміни не збережено, щоб не втратити матеріали — перезавантажте сторінку.",
      );
      return;
    }
    if (!mayWriteContent({ readFailed: readFailed.current, readAsEditor: editorRead.current })) {
      setStorageError(
        "Повний вміст курсів ще завантажується — цю зміну не збережено. Зачекайте кілька секунд і повторіть.",
      );
      return;
    }
    const nextModules = countModules(courses);
    if (!allowShrink.current && isSuspiciousShrink(knownModules.current, nextModules)) {
      setStorageError(
        `Захист від втрати даних: у спільній базі ${knownModules.current} модулів, а зберігається ${nextModules}. Зміни не записано. Перезавантажте сторінку; якщо це навмисно — видаляйте модулі по одному.`,
      );
      return;
    }
    const t = window.setTimeout(() => {
      allowShrink.current = false;
      saveRemote(courses)
        .then(() => {
          knownModules.current = nextModules;
          setStorageError(null);
        })
        .catch(() =>
          setStorageError("Не вдалося зберегти зміни у спільній базі. Перевірте вхід і зв'язок."),
        );
    }, 600);
    return () => window.clearTimeout(t);
  }, [courses, hydrated]);

  const mutate = useCallback((fn: (prev: CourseItem[]) => CourseItem[]) => {
    dirty.current = true;
    setCourses(fn);
  }, []);


  const addCourse = useCallback(
    (data: Omit<CourseItem, "id" | "modules">) => {
      mutate((prev) => [...prev, { ...data, id: uid(), modules: [] }]);
    },
    [mutate],
  );

  const updateCourse = useCallback(
    (id: string, data: Partial<CourseItem>) => {
      mutate((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
    },
    [mutate],
  );

  const removeCourse = useCallback(
    (id: string) => {
      allowShrink.current = true;
      mutate((prev) => prev.filter((c) => c.id !== id));
    },
    [mutate],
  );

  const addModule = useCallback(
    (courseId: string, data: Omit<ModuleItem, "id">) => {
      mutate((prev) =>
        prev.map((c) =>
          c.id === courseId ? { ...c, modules: [...c.modules, { ...data, id: uid() }] } : c,
        ),
      );
    },
    [mutate],
  );

  const updateModule = useCallback(
    (courseId: string, moduleId: string, data: Partial<ModuleItem>) => {
      mutate((prev) =>
        prev.map((c) =>
          c.id === courseId
            ? {
                ...c,
                modules: c.modules.map((m) => (m.id === moduleId ? { ...m, ...data } : m)),
              }
            : c,
        ),
      );
    },
    [mutate],
  );

  const removeModule = useCallback(
    (courseId: string, moduleId: string) => {
      mutate((prev) =>
        prev.map((c) =>
          c.id === courseId ? { ...c, modules: c.modules.filter((m) => m.id !== moduleId) } : c,
        ),
      );
    },
    [mutate],
  );

  /** Move a course to the position of another course (drag & drop reordering). */
  const moveCourse = useCallback(
    (fromId: string, toId: string) => {
      if (fromId === toId) return;
      mutate((prev) => {
        const from = prev.findIndex((c) => c.id === fromId);
        const to = prev.findIndex((c) => c.id === toId);
        if (from < 0 || to < 0) return prev;
        const next = [...prev];
        const moved = next.splice(from, 1)[0];
        if (!moved) return prev;
        next.splice(to, 0, moved);
        return next;
      });
    },
    [mutate],
  );

  const closeAllModules = useCallback(
    (courseId: string) => {
      mutate((prev) =>
        prev.map((c) =>
          c.id === courseId
            ? { ...c, modules: c.modules.map((m) => ({ ...m, active: false })) }
            : c,
        ),
      );
    },
    [mutate],
  );

  /** Re-open every module of a course in one step. */
  const openAllModules = useCallback(
    (courseId: string) => {
      mutate((prev) =>
        prev.map((c) =>
          c.id === courseId
            ? { ...c, modules: c.modules.map((m) => ({ ...m, active: true })) }
            : c,
        ),
      );
    },
    [mutate],
  );

  /** Create a course from a Google Doc, or refresh an existing one. */
  const applyDoc = useCallback(
    (doc: ParsedDoc, url: string, courseId?: string, scope: SyncScope = "all") => {
      let resultId = courseId ?? "";
      mutate((prev) => {
        const target =
          prev.find((c) => c.id === courseId) ??
          prev.find((c) => c.sourceDocId && c.sourceDocId === doc.docId) ??
          prev.find((c) => c.sourceDocUrl && extractDocId(c.sourceDocUrl) === doc.docId) ??
          prev.find((c) => c.sourceDocUrl && extractDocId(c.sourceDocUrl) === extractDocId(url)) ??
          null;

        if (target) {
          resultId = target.id;
          return prev.map((c) => (c.id === target.id ? mergeDoc(c, doc, url, scope) : c));
        }
        const created = mergeDoc(null, doc, url);
        resultId = created.id;
        return [...prev, created];
      });
      return resultId;
    },
    [mutate],
  );

  /**
   * Discard unsaved local edits by reloading the shared row.
   * It must never publish the bundled seed: the seed is a stale 9-module copy and
   * writing it here used to wipe the real content.
   */
  const reloadRemote = useCallback(async () => {
    const seq = ++readSeq.current;
    const asEditor = canEditRef.current;
    const remote = await fetchRemote();
    if (seq !== readSeq.current) return;
    if (remote.status !== "ok") {
      setStorageError(
        "Не вдалося прочитати спільну базу — зміни не скинуто. Перевірте зв'язок і спробуйте ще раз.",
      );
      return;
    }
    editorRead.current = asEditor;
    setEditorReady(asEditor);
    dirty.current = false;
    allowShrink.current = false;
    knownModules.current = countModules(remote.courses);
    setCourses(remote.courses);
    setStorageError(null);
  }, []);


  return {
    courses,
    hydrated,
    storageError,
    addCourse,
    updateCourse,
    removeCourse,
    moveCourse,
    addModule,
    updateModule,
    removeModule,
    closeAllModules,
    openAllModules,
    applyDoc,
    reloadRemote,
    refreshAccess,
  };
}
