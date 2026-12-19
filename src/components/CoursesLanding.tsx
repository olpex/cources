import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Bold,
  ChevronDown,
  ClipboardCheck,
  ListChecks,
  ExternalLink,
  FileText,
  FileUp,
  Link2,
  Loader2,
  Lock,
  LockOpen,
  LogIn,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Plus,
  Presentation,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  GripVertical,
  Users,
  Globe,
  MessagesSquare,
  Rss,
} from "lucide-react";
import { importGoogleDoc } from "@/lib/gdocs.functions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotesSheet } from "@/components/NotesSheet";
import { CourseDialog } from "@/components/CourseDialog";
import { DocViewer, toFormFillUrl, toReadOnlyDocUrl } from "@/components/DocViewer";
import { PresentationViewer } from "@/components/PresentationViewer";
import { SelfCheckDialog } from "@/components/SelfCheckDialog";
import { hasSelfCheck, type SelfCheckQuestion } from "@/lib/self-check";
import { RegistrationGate } from "@/components/RegistrationGate";
import { CourseStudents } from "@/components/CourseStudents";

import { ViberIcon } from "@/components/ViberIcon";
import { TelegramIcon } from "@/components/TelegramIcon";
import { GmailIcon } from "@/components/GmailIcon";
import { YoutubeIcon } from "@/components/YoutubeIcon";
import { ModuleDialog } from "@/components/ModuleDialog";
import { CourseVideos } from "@/components/CourseVideos";
import { ExternalCourses } from "@/components/ExternalCourses";
import { CourseAssistant } from "@/components/CourseAssistant";
import { allowedAssistantKeys, assistantCourseKey } from "@/lib/course-assistant";
import { CourseResults } from "@/components/CourseResults";
import { PracticalButton, PracticalResults } from "@/components/PracticalWork";
import { ModuleMaterials } from "@/components/ModuleMaterials";
import { ImportDocDialog } from "@/components/ImportDocDialog";
import { useContent, type CourseItem, type ModuleItem } from "@/data/store";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { formatPracticalTask } from "@/lib/practical-format";
import { shortPracticalTopic } from "@/lib/practical-label";
import { toast } from "sonner";

type Confirm = { title: string; description: string; action: () => void } | null;

export function CoursesLanding() {
  const { user, isTeacher, loading: authLoading } = useAuth();
  
  const {
    courses,
    hydrated,
    storageError,
    addCourse,
    updateCourse,
    removeCourse,
    addModule,
    updateModule,
    removeModule,
    closeAllModules,
    openAllModules,
    applyDoc,
    reloadRemote,
    refreshAccess,
    moveCourse,
  } = useContent(isTeacher);
  const allowedKeys = useMemo(() => allowedAssistantKeys(courses), [courses]);

  const [editMode, setEditMode] = useState(false);
  const edit = editMode && isTeacher;

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const admin = mounted && isTeacher;

  /** Course the signed-in student is enrolled in — the other courses stay visible but locked. */
  const [studentCourseId, setStudentCourseId] = useState<string | null>(null);

  const [notesFor, setNotesFor] = useState<{ course: CourseItem; module: ModuleItem } | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);

  const [courseDialog, setCourseDialog] = useState<{ course: CourseItem | null } | null>(null);
  const [importDialog, setImportDialog] = useState<{ course: CourseItem | null } | null>(null);
  const [moduleDialog, setModuleDialog] = useState<{
    courseId: string;
    module: ModuleItem | null;
  } | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [viewer, setViewer] = useState<{ title: string; url: string } | null>(null);
  const [docView, setDocView] = useState<{ title: string; url: string } | null>(null);
  const [selfCheckView, setSelfCheckView] = useState<{
    title: string;
    questions: SelfCheckQuestion[];
  } | null>(null);


  const runImport = useServerFn(importGoogleDoc);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<{ id: string; message: string } | null>(null);

  const syncCourse = async (course: CourseItem, scope: "all" | "notes" | "practicals" = "all") => {
    if (!course.sourceDocUrl) return;
    setSyncingId(course.id);
    setSyncError(null);
    try {
      const doc = await runImport({ data: { url: course.sourceDocUrl } });
      applyDoc(doc, course.sourceDocUrl, course.id, scope);
      toast.success(
        scope === "notes"
          ? "Нотатки до слайдів оновлено, практичні роботи не змінено"
          : scope === "practicals"
            ? "Практичні роботи оновлено, нотатки не змінено"
            : "Оновлено все з Google Документа: нотатки та практичні роботи",
      );
    } catch (e) {
      setSyncError({
        id: course.id,
        message: e instanceof Error ? e.message : "Не вдалося оновити курс",
      });
    } finally {
      setSyncingId(null);
    }
  };

  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);





  return (
    <main className="min-h-screen">
      {mounted && !authLoading && !isTeacher && (
        <RegistrationGate
          courses={courses.map((c) => ({ id: c.id, title: c.title, active: c.active }))}
          loading={!hydrated}
          onReady={(courseId) => {
            setStudentCourseId(courseId);
            setMounted(true);
            // The page was loaded before sign-in, so the student's course has no
            // modules yet — read it again with the new session.
            if (courseId && !courses.find((c) => c.id === courseId)?.modules.length) {
              void refreshAccess();
            }
          }}
        />
      )}
      <header className="surface-grid border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pt-20 pb-8 sm:pt-28 sm:pb-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-outline-variant bg-background px-3 py-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap">
                  Зв'язок із викладачем:
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    aria-label="Email: olppara@gmail.com"
                    title="Email: olppara@gmail.com"
                    className="hover:bg-accent"
                  >
                    <a href="mailto:olppara@gmail.com">
                      <GmailIcon className="size-4" />
                    </a>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    aria-label="Viber: +38 097 553 34 45"
                    title="Viber: +38 097 553 34 45"
                    className="hover:bg-accent"
                  >
                    <a href="viber://chat?number=%2B380975533445">
                      <ViberIcon />
                    </a>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    aria-label="Telegram: @User132309"
                    title="Telegram: @User132309"
                    className="hover:bg-accent"
                  >
                    <a href="https://t.me/User132309" target="_blank" rel="noopener noreferrer">
                      <TelegramIcon className="size-4" />
                    </a>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    aria-label="YouTube-канал: @youritperson"
                    title="YouTube-канал: @youritperson"
                    className="hover:bg-accent"
                  >
                    <a href="https://www.youtube.com/@youritperson" target="_blank" rel="noopener noreferrer">
                      <YoutubeIcon className="size-4" />
                    </a>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    aria-label="Персональний сайт викладача: oparashchuk.com"
                    title="Персональний сайт викладача: oparashchuk.com"
                    className="hover:bg-accent"
                  >
                    <a href="https://oparashchuk.com/" target="_blank" rel="noopener noreferrer">
                      <Globe className="size-4" />
                    </a>
                  </Button>
                </div>
              </div>
              {isTeacher && (
                <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-2">
                  <Switch id="edit-mode" checked={editMode} onCheckedChange={setEditMode} />
                  <Label htmlFor="edit-mode" className="cursor-pointer text-sm">
                    Режим редагування
                  </Label>
                </div>
              )}
              {user ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await supabase.auth.signOut();
                    setEditMode(false);
                  }}
                >
                  <LogOut className="size-4" />
                  Вийти
                </Button>
              ) : (
                <Button asChild variant="outline" size="sm">
                  <Link to="/auth">
                    <LogIn className="size-4" />
                    Вхід для викладача
                  </Link>
                </Button>
              )}
            </div>

          </div>
          <h1 className="mt-4 text-4xl font-medium leading-[1.1] sm:text-6xl">
            Навчальна платформа викладача
            <br />
            <span className="text-2xl font-normal leading-tight text-muted-foreground sm:text-4xl">
              з інформаційних технологій Паращука О. Л.
            </span>
          </h1>
          <div className="mt-6 space-y-3 text-base leading-tight text-muted-foreground">
            <p>
              Перехід до курсу — кнопки у «шапці». Кожен курс має{" "}
              <span className="font-medium text-destructive">Viber-спільноту</span><sup className="font-bold text-destructive">*</sup>{" "}
              для запитань, спільноту <span className="font-medium text-destructive">«База знань»</span> із
              додатковими матеріалами та <span className="font-medium text-destructive">форум</span> для
              запитань, обговорень і повідомлень викладача.
            </p>
            <p>
              Угорі сторінки курсу — <span className="font-medium text-destructive">записи занять на YouTube</span>,{" "}
              <span className="font-medium text-destructive">результати тестів</span> (оновлюються одразу після
              проходження) і секція <span className="font-medium text-destructive">«Курси українською»</span> з
              посиланнями й описами інших україномовних курсів на цю тематику.
            </p>
            <p>
              На сторінці курсу є <span className="font-medium text-destructive">асистент</span> — він відповідає на
              запитання лише за матеріалами модулів цього курсу.
            </p>
            <p>
              Кожне заняття — картка з{" "}
              <span className="font-medium text-destructive">презентацією, конспектом, додатковими матеріалами, тестом для самоперевірки</span>{" "}
              та <span className="font-medium text-destructive">тестом для оцінювання</span><sup className="font-bold text-destructive">**</sup>.
            </p>
            <p>
              <span className="font-medium text-destructive">Практичні роботи</span> — кнопки з назвою роботи:
              відповідь текстом, файлом або посиланням на чат із нейромережею; бал і пояснення надходять на
              пошту та в «Результати практичних робіт».
            </p>
            <p>
              Наприкінці курсу можна <span className="font-medium text-destructive">залишити відгук</span> —
              кнопка у «шапці» проєкту.
            </p>
            <div className="space-y-0.5 pt-1 text-sm font-bold italic leading-snug text-muted-foreground">
              <p>
                <sup className="font-bold text-destructive">*</sup> вкрай важливо приєднатися до цієї
                Viber-спільноти, щоб підтримувати зв'язок із викладачем курсу
              </p>
              <p>
                <sup className="font-bold text-destructive">**</sup> даний тест є обов'язковим для
                виконання.
              </p>
            </div>
          </div>
          <div className="mt-8 rounded-2xl border border-transparent bg-highlight p-4 text-highlight-foreground">
            <p className="leading-relaxed">
              Прошу вас поділитися враженнями від навчання. Ваші відгуки допомагають мені
              вдосконалювати якість викладання. Дякую!
            </p>
            <Button asChild className="mt-3">
              <a
                href="https://forms.gle/JrYekGmQTViVPdWV6"
                target="_blank"
                rel="noopener noreferrer"
              >
                Залиште свій відгук щодо навчання
              </a>
            </Button>

          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            {courses.map((c, i) => {
              const chip =
                !admin && c.active === false ? (
                  <Button
                    variant="outline"
                    disabled
                    className="opacity-50"
                    title="Курс поки недоступний"
                  >
                    {c.title}
                  </Button>
                ) : (
                  <Button asChild variant={i === 0 ? "default" : "outline"}>
                    <a href={`#c-${c.id}`}>{c.title}</a>
                  </Button>
                );
              if (!edit) return <div key={c.id}>{chip}</div>;
              return (
                <div
                  key={c.id}
                  draggable
                  onDragStart={() => setDragId(c.id)}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverId(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragId && dragId !== c.id) setOverId(c.id);
                  }}
                  onDragLeave={() => setOverId((p) => (p === c.id ? null : p))}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragId && dragId !== c.id) moveCourse(dragId, c.id);
                    setDragId(null);
                    setOverId(null);
                  }}
                  title="Перетягніть, щоб змінити порядок курсів"
                  className={`flex cursor-grab items-center gap-1 rounded-md transition ${
                    overId === c.id ? "ring-2 ring-primary ring-offset-2" : ""
                  } ${dragId === c.id ? "opacity-50" : ""}`}
                >
                  <GripVertical className="size-4 text-muted-foreground" />
                  {chip}
                </div>
              );
            })}
            {edit && (
              <>
                <Button variant="secondary" onClick={() => setCourseDialog({ course: null })}>
                  <Plus className="size-4" />
                  Додати курс
                </Button>
                <Button variant="secondary" onClick={() => setImportDialog({ course: null })}>
                  <FileUp className="size-4" />
                  Імпорт із Google Документа
                </Button>
              </>
            )}
          </div>
          {storageError && <p className="mt-4 text-sm text-destructive">{storageError}</p>}

        </div>
      </header>

      <div className="mx-auto max-w-6xl divide-y divide-border px-6">
        {courses.map((course, index) => {
        const courseOff = course.active === false;
        const otherCourse = !!studentCourseId && course.id !== studentCourseId;
        const courseLocked = (courseOff || otherCourse) && !admin;
        const assistantKey = assistantCourseKey(course.id, course.title);
        const allModulesClosed = course.modules.every((m) => m.active === false);
        const practicalNumbers = new Map<string, number>();
        for (const module of course.modules) {
          if (module.practicals?.length) {
            for (const practical of module.practicals) {
              practicalNumbers.set(`${module.id}:${practical.id}`, practicalNumbers.size + 1);
            }
          } else if (module.practicalTask) {
            practicalNumbers.set(module.id, practicalNumbers.size + 1);
          }
        }
        return (
          <section
            key={course.id}
            id={`c-${course.id}`}
            className={`scroll-mt-24 ${courseLocked ? "py-8 opacity-45" : "py-14"}`}
          >
            <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <Badge variant="secondary" className="mb-3 font-medium">
                  Курс {index + 1}
                </Badge>
                <h2 className="text-3xl font-semibold sm:text-4xl">
                  {course.title}
                  {course.expectationsUrl && (course.expectationsVisible || edit) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className={`ml-3 align-middle border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive ${!course.expectationsVisible ? "opacity-50" : ""}`}
                      title={course.expectationsVisible ? undefined : "Приховано від студентів"}
                      onClick={() =>
                        setDocView({
                          title: `Синхронізація очікувань — ${course.title}`,
                          url: toReadOnlyDocUrl(course.expectationsUrl!),
                        })
                      }
                    >
                      Синхронізація очікувань
                    </Button>
                  )}
                </h2>
                {course.subtitle && (
                  <p className="mt-2 text-lg text-primary/80">{course.subtitle}</p>
                )}
                {!courseLocked && assistantKey && (
                  <div className="mt-3">
                    <CourseAssistant courseKey={assistantKey} courseTitle={course.title} allowedKeys={allowedKeys} />
                  </div>
                )}
              </div>
              {edit && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5">
                    <Switch
                      id={`active-${course.id}`}
                      checked={!courseOff}
                      onCheckedChange={(v) => updateCourse(course.id, { active: v })}
                    />
                    <Label htmlFor={`active-${course.id}`} className="cursor-pointer text-sm">
                      {courseOff ? "Неактивний" : "Активний"}
                    </Label>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      allModulesClosed
                        ? openAllModules(course.id)
                        : closeAllModules(course.id)
                    }
                    title={
                      allModulesClosed
                        ? "Відкрити всі модулі цього курсу"
                        : "Закрити всі модулі цього курсу"
                    }
                  >
                    {allModulesClosed ? (
                      <LockOpen className="size-4" />
                    ) : (
                      <Lock className="size-4" />
                    )}
                    {allModulesClosed ? "Відкрити модулі" : "Закрити модулі"}
                  </Button>
                  <div role="group" className="flex items-stretch">
                    <Button
                      size="sm"
                      className="rounded-r-none"
                      onClick={() =>
                        course.sourceDocUrl
                          ? void syncCourse(course)
                          : setImportDialog({ course })
                      }
                      disabled={syncingId === course.id}
                      title={
                        course.sourceDocUrl
                          ? "Оновити з Google Документа все: нотатки до слайдів і тексти практичних робіт"
                          : "Спочатку прив’яжіть Google Документ"
                      }
                    >
                      {syncingId === course.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <RefreshCw className="size-4" />
                      )}
                      {course.sourceDocUrl ? "Оновити все" : "Оновити"}
                    </Button>
                    {course.sourceDocUrl && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="sm"
                            aria-label="Вибрати, що саме оновити"
                            title="Вибрати, що саме оновити: лише нотатки чи лише практичні роботи"
                            disabled={syncingId === course.id}
                            className="rounded-l-none border-l border-l-primary-foreground/30 px-2"
                          >
                            <ChevronDown className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                          <DropdownMenuItem
                            disabled={syncingId === course.id}
                            onClick={() => void syncCourse(course, "notes")}
                            title="Оновити лише нотатки до слайдів; тексти практичних робіт залишаться без змін"
                          >
                            <RefreshCw className="size-4" />
                            Лише нотатки
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={syncingId === course.id}
                            onClick={() => void syncCourse(course, "practicals")}
                            title="Оновити лише тексти практичних робіт; нотатки до слайдів залишаться без змін"
                          >
                            <RefreshCw className="size-4" />
                            Лише практичні
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  <Button size="sm" variant="outline" onClick={() => setImportDialog({ course })}>
                    <Link2 className="size-4" />
                    Прив’язати документ
                  </Button>
                  <Button

                    size="sm"
                    variant="outline"
                    onClick={() => setCourseDialog({ course })}
                    aria-label="Редагувати курс"
                  >
                    <Pencil className="size-4" />
                    Курс
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Видалити курс"
                    onClick={() =>
                      setConfirm({
                        title: "Видалити курс?",
                        description: `Курс «${course.title}» і всі його модулі буде видалено.`,
                        action: () => removeCourse(course.id),
                      })
                    }
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              )}
            </div>
            {course.description && (
              <p className="-mt-4 mb-8 leading-relaxed text-muted-foreground">
                {course.description}
              </p>
            )}
            {edit && syncError?.id === course.id && (
              <p className="-mt-4 mb-6 text-sm text-destructive">{syncError.message}</p>
            )}

            {edit && <CourseStudents courseId={course.id} />}

            {admin && (
              <div className="mb-4">
                <Button size="sm" variant="outline" onClick={() => {
                  updateCourse(course.id, {
                    modules: course.modules.map((m) => ({
                      ...m,
                      ...(m.practicalTask ? { practicalTask: formatPracticalTask(m.practicalTask), practicalButtonTitle: shortPracticalTopic(m.title, m.practicalTask) } : {}),
                      ...(m.practicals ? { practicals: m.practicals.map((p) => ({ ...p, task: formatPracticalTask(p.task), buttonTitle: shortPracticalTopic(p.title, p.task) })) } : {}),
                    })),
                  });
                  toast.success("Структуру акцентовано, назви кнопок скорочено й пронумеровано");
                }}>
                  <Bold className="size-4" />
                  Акцентувати структуру
                </Button>
              </div>
            )}

            {!courseLocked && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 shadow-soft">
                <div className="flex min-w-0 flex-1 basis-80 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forum/10">
                    <MessagesSquare className="size-5 text-forum" />
                  </span>
                  <div>
                    <p className="font-semibold">Форум курсу — запитання й оголошення</p>
                    <p className="text-sm text-muted-foreground">
                      Запитання за темами курсу, обговорення зі студентами та організаційні
                      повідомлення викладача.
                      <br />
                      Для отримання організаційних повідомлень викладача виберіть підписку навпроти
                      відповідного курсу, пересунувши повзунок у праве положення.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button asChild variant="forum" size="sm">
                    <Link to="/forum">
                      <MessagesSquare />
                      Перейти до форуму
                    </Link>
                  </Button>
                  <Button asChild variant="forum" size="sm">
                    <Link to="/news">
                      <Rss />
                      Оголошення
                    </Link>
                  </Button>
                </div>
              </div>
            )}

            {(course.viberUrl || course.knowledgeBaseUrl || edit) && !courseLocked && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 shadow-soft">
                <div className="flex min-w-0 flex-1 basis-80 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <Users className="size-5 text-primary" />
                  </span>
                  <div>
                    <p className="font-semibold">Viber-спільнота курсу та база знань курсу</p>
                    <p className="text-sm text-muted-foreground">
                      Приєднуйся до спільноти «{course.title}» та бази знань, у якій викладаються окремі матеріали до курсу
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {[
                    { label: "Спільнота курсу", url: course.viberUrl },
                    { label: "База знань", url: course.knowledgeBaseUrl },
                  ].map(({ label, url }) => url ? (
                    <Button key={label} asChild variant="viber" size="sm">
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        <ViberIcon color="currentColor" />
                        {label}
                        <ExternalLink className="hidden opacity-70 sm:block" />
                      </a>
                    </Button>
                  ) : (
                    <span key={label} title="Посилання ще не додано">
                      <Button variant="viber" size="sm" disabled>
                        <ViberIcon color="currentColor" />
                        {label}
                      </Button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!courseLocked && (
              <CourseVideos
                videos={course.videos ?? []}
                edit={edit}
                onChange={(videos) => updateCourse(course.id, { videos })}
              />
            )}

            {!courseLocked && (
              <ExternalCourses
                courses={course.externalCourses ?? []}
                edit={edit}
                onChange={(externalCourses) => updateCourse(course.id, { externalCourses })}
              />
            )}

            {!courseLocked && course.modules.length > 0 && (
              <CourseResults
                courseId={course.id}
                modules={course.modules.map((m) => m.title)}
                edit={edit}
                hidden={course.hiddenResults ?? []}
                onHide={(keys) =>
                  updateCourse(course.id, {
                    hiddenResults: [...new Set([...(course.hiddenResults ?? []), ...keys])],
                  })
                }
              />
            )}

            {!courseLocked && course.modules.length > 0 && (
              <PracticalResults courseId={course.id} edit={admin} modules={course.modules.map((m) => m.title)} />
            )}

            {course.modules.length === 0 && !edit ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center">
                <Sparkles className="mx-auto mb-3 size-6 text-highlight" />
                <p className="font-medium">Матеріали готуються</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                  Увімкніть режим редагування, щоб додати презентації та нотатки.
                </p>
              </div>
            ) : (
              <ol className="grid gap-4 md:grid-cols-2">
                {course.modules.map((m, i) => {
                  const modOff = m.active === false;
                  if (!admin && (courseLocked || modOff))
                    return (
                      <li
                        key={m.id}
                        className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 opacity-60"
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-semibold text-secondary-foreground">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold leading-snug text-primary">
                            {m.title}
                          </h3>
                          {m.slides ? (
                            <p className="text-xs text-muted-foreground">{m.slides} слайдів</p>
                          ) : null}
                        </div>
                      </li>
                    );
                  return (
                  <li
                    key={m.id}
                    className={`group flex flex-col rounded-2xl border border-border bg-card p-6 shadow-soft transition-shadow hover:shadow-lift ${
                      modOff || courseLocked ? "opacity-60" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-sm font-semibold text-secondary-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3 className="text-base font-semibold leading-snug">{m.title}</h3>
                        {m.slides ? (
                          <p className="mt-1 text-sm text-muted-foreground">{m.slides} слайдів</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {m.url && (
                        <Button
                          size="sm"
                          onClick={() =>
                            isTeacher
                              ? window.open(m.url, "_blank", "noopener,noreferrer")
                              : setViewer({ title: m.title, url: m.url })
                          }
                        >
                          <Presentation className="size-4" />
                          Показати презентацію
                          {mounted && isTeacher && (
                            <ExternalLink className="size-3.5 opacity-70" />
                          )}
                        </Button>
                      )}

                      {mounted && isTeacher && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setNotesFor({ course, module: m });
                            setNotesOpen(true);
                          }}
                        >
                          <FileText className="size-4" />
                          Нотатки
                        </Button>
                      )}

                      {m.summaryUrl && (
                        <Button
                          size="sm"
                          onClick={() =>
                            isTeacher
                              ? window.open(m.summaryUrl, "_blank", "noopener,noreferrer")
                              : setDocView({
                                  title: `Конспект — ${m.title}`,
                                  url: toReadOnlyDocUrl(m.summaryUrl!),
                                })
                          }
                        >
                          <BookOpen className="size-4" />
                          Конспект
                        </Button>
                      )}

                      {hasSelfCheck(m.selfCheck) ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            setSelfCheckView({
                              title: m.title,
                              questions: (m.selfCheck?.questions ?? []).filter(
                                (q) => typeof q?.q === "string" && Array.isArray(q.options),
                              ),
                            })
                          }
                        >
                          <ListChecks className="size-4" />
                          Самоперевірка
                        </Button>
                      ) : (
                        m.selfCheckUrl && (
                          <Button
                            size="sm"
                            onClick={() =>
                              window.open(m.selfCheckUrl, "_blank", "noopener,noreferrer")
                            }
                          >
                            <ListChecks className="size-4" />
                            Самоперевірка
                          </Button>
                        )
                      )}

                      <ModuleMaterials
                        materials={m.materials ?? []}
                        edit={edit}
                        onChange={(next) => updateModule(course.id, m.id, { materials: next })}
                      />

                      {(m.practicals ?? []).map((p) => (
                        <PracticalButton
                          key={p.id}
                          courseId={course.id}
                          moduleId={m.id}
                          practicalId={p.id}
                          title={p.title}
                          task={p.task}
                          buttonLabel={`${practicalNumbers.get(`${m.id}:${p.id}`)}. ${shortPracticalTopic(p.buttonTitle || p.title, p.task)}`}
                        />
                      ))}

                      {!m.practicals?.length && m.practicalTask && (
                        <PracticalButton
                          courseId={course.id}
                          moduleId={m.id}
                          title={m.title}
                          task={m.practicalTask}
                          buttonLabel={`${practicalNumbers.get(m.id)}. ${shortPracticalTopic(m.practicalButtonTitle || m.title, m.practicalTask)}`}
                        />
                      )}

                      {m.testUrl && (
                        <Button
                          size="sm"
                          variant="task"
                          onClick={() =>
                            isTeacher
                              ? window.open(m.testUrl, "_blank", "noopener,noreferrer")
                              : setDocView({
                                  title: `Тест — ${m.title}`,
                                  url: toFormFillUrl(m.testUrl!),
                                })
                          }
                        >
                          <ClipboardCheck className="size-4" />
                          Тест
                        </Button>
                      )}




                      {edit && (
                        <>
                          <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-1">
                            <Switch
                              id={`m-active-${m.id}`}
                              checked={!modOff}
                              onCheckedChange={(v) =>
                                updateModule(course.id, m.id, { active: v })
                              }
                            />
                            <Label htmlFor={`m-active-${m.id}`} className="cursor-pointer text-xs">
                              {modOff ? "Закритий" : "Відкритий"}
                            </Label>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label="Редагувати модуль"
                            onClick={() => setModuleDialog({ courseId: course.id, module: m })}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label="Видалити модуль"
                            onClick={() =>
                              setConfirm({
                                title: "Видалити модуль?",
                                description: `Модуль «${m.title}» буде видалено з курсу.`,
                                action: () => removeModule(course.id, m.id),
                              })
                            }
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                  );
                })}

                {edit && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setModuleDialog({ courseId: course.id, module: null })}
                      className="flex h-full min-h-32 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/40 p-6 text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <Plus className="size-5" />
                      <span className="text-sm font-medium">Додати модуль</span>
                    </button>
                  </li>
                )}
              </ol>
            )}
          </section>
        );
        })}
      </div>

      <footer className="border-t border-transparent bg-muted py-10">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-primary/70">
              Контакти
            </h2>
            <div className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
              <a
                href="mailto:olppara@gmail.com"
                className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-primary"
              >
                <Mail className="size-4 text-muted-foreground" />
                olppara@gmail.com
              </a>
              <a
                href="viber://chat?number=%2B380975533445"
                className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-primary"
              >
                <Phone className="size-4 text-muted-foreground" />
                Viber: +38 097 553 34 45
              </a>
              <a
                href="https://t.me/User132309"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-primary"
              >
                <Send className="size-4 text-muted-foreground" />
                Telegram: @User132309
              </a>
              <a
                href="https://oparashchuk.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-primary"
              >
                <Globe className="size-4 text-muted-foreground" />
                Персональний сайт: oparashchuk.com
              </a>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
            <p className="text-sm text-muted-foreground">
              Матеріали зберігаються у спільній базі — однакові на всіх комп'ютерах.
            </p>
            {edit && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setConfirm({
                    title: "Скасувати незбережені зміни?",
                    description: "Буде завантажено поточний вміст зі спільної бази.",
                    action: reloadRemote,
                  })
                }
              >
                <RotateCcw className="size-4" />
                Скасувати зміни
              </Button>
            )}
          </div>
        </div>
      </footer>

      <PresentationViewer
        title={viewer?.title ?? ""}
        url={viewer?.url ?? null}
        open={viewer !== null}
        onOpenChange={(o) => !o && setViewer(null)}
      />

      <SelfCheckDialog
        title={selfCheckView?.title ?? ""}
        questions={selfCheckView?.questions ?? []}
        open={selfCheckView !== null}
        onOpenChange={(o) => !o && setSelfCheckView(null)}
      />

      <DocViewer
        title={docView?.title ?? ""}
        url={docView?.url ?? null}
        open={docView !== null}
        onOpenChange={(o) => !o && setDocView(null)}
      />

      <NotesSheet
        module={notesFor?.module ?? null}
        open={notesOpen}
        onOpenChange={setNotesOpen}
        isTeacher={isTeacher}
        onEdit={
          isTeacher && notesFor
            ? () => {
                setModuleDialog({ courseId: notesFor.course.id, module: notesFor.module });
                setNotesOpen(false);
              }
            : undefined
        }
      />

      <CourseDialog
        open={courseDialog !== null}
        onOpenChange={(o) => !o && setCourseDialog(null)}
        course={courseDialog?.course ?? null}
        onSave={(data) => {
          if (courseDialog?.course) updateCourse(courseDialog.course.id, data);
          else addCourse(data);
        }}
      />

      <ImportDocDialog
        open={importDialog !== null}
        onOpenChange={(o) => !o && setImportDialog(null)}
        courseId={importDialog?.course?.id}
        defaultUrl={importDialog?.course?.sourceDocUrl}
        onImported={(doc, url, courseId) => applyDoc(doc, url, courseId)}
      />



      <ModuleDialog
        open={moduleDialog !== null}
        onOpenChange={(o) => !o && setModuleDialog(null)}
        module={moduleDialog?.module ?? null}
        onSave={(data) => {
          if (!moduleDialog) return;
          if (moduleDialog.module) {
            updateModule(moduleDialog.courseId, moduleDialog.module.id, data);
            setNotesFor((prev) =>
              prev && prev.module.id === moduleDialog.module?.id
                ? { ...prev, module: { ...prev.module, ...data } }
                : prev,
            );
          } else {
            addModule(moduleDialog.courseId, data);
          }
        }}
      />

      <AlertDialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Скасувати</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirm?.action();
                setConfirm(null);
              }}
            >
              Підтвердити
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
