import { useMemo, useState, type FormEvent, type ReactNode } from "react"
import {
  ActivityIcon,
  BriefcaseBusinessIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  CircleCheckIcon,
  ClipboardListIcon,
  EyeIcon,
  LayoutDashboardIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  SaveIcon,
  SettingsIcon,
  Trash2Icon,
  UsersIcon,
  XIcon,
} from "lucide-react"

import { DatePicker, formatDate } from "@/components/date-picker"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import {
  initialMembers,
  initialProjects,
  initialSettings,
  initialTasks,
} from "@/data/seed"
import type {
  Project,
  ProjectStatus,
  Settings,
  Task,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from "@/types"

type View = "summary" | "projects" | "team" | "tasks" | "settings"
type AlertTone = "error" | "success"

type ProjectForm = {
  name: string
  client: string
  status: ProjectStatus
  startDate: string
  deadline: string
  budget: string
  description: string
  teamMemberIds: string[]
}

type MemberForm = Omit<TeamMember, "isActive"> & {
  isActive: boolean
}

type TaskForm = Omit<Task, "id">

const projectStatuses: ProjectStatus[] = [
  "Planificado",
  "En progreso",
  "En pausa",
  "Finalizado",
]
const taskStatuses: TaskStatus[] = [
  "Pendiente",
  "En progreso",
  "Bloqueada",
  "Completada",
]
const priorities: TaskPriority[] = ["Baja", "Media", "Alta", "Crítica"]
const taskPageSize = 4

const emptyProjectForm: ProjectForm = {
  name: "",
  client: "",
  status: "Planificado",
  startDate: "2026-05-25",
  deadline: "2026-06-15",
  budget: "0",
  description: "",
  teamMemberIds: [],
}

const emptyMemberForm: MemberForm = {
  userId: "",
  role: "",
  name: "",
  email: "",
  position: "",
  birthdate: "1998-01-01",
  phone: "",
  projectId: "",
  isActive: true,
}

const emptyTaskForm: TaskForm = {
  description: "",
  projectId: "",
  status: "Pendiente",
  priority: "Media",
  userId: "",
  deadline: "2026-06-01",
}

function App() {
  const [activeView, setActiveView] = useState<View>("summary")
  const [projects, setProjects] = useState<Project[]>(initialProjects)
  const [members, setMembers] = useState<TeamMember[]>(initialMembers)
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [settings, setSettings] = useState<Settings>(initialSettings)

  const [projectForm, setProjectForm] = useState<ProjectForm>(emptyProjectForm)
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null)
  const [projectAlert, setProjectAlert] = useState<SectionAlert | null>(null)
  const [projectDetail, setProjectDetail] = useState<Project | null>(null)
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null)

  const [memberForm, setMemberForm] = useState<MemberForm>(emptyMemberForm)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null)
  const [memberAlert, setMemberAlert] = useState<SectionAlert | null>(null)
  const [memberToDelete, setMemberToDelete] = useState<TeamMember | null>(null)

  const [taskForm, setTaskForm] = useState<TaskForm>(emptyTaskForm)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [taskAlert, setTaskAlert] = useState<SectionAlert | null>(null)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [taskPage, setTaskPage] = useState(1)

  const [settingsAlert, setSettingsAlert] = useState<SectionAlert | null>(null)
  const [pendingAction, setPendingAction] = useState<string | null>(null)

  const todayValue = dateValueInTimeZone(settings.timezone)
  const metrics = useMemo(
    () => buildMetrics(projects, members, tasks, todayValue),
    [projects, members, tasks, todayValue]
  )

  const projectOptions = useMemo(
    () => projects.map((project) => ({ value: project.id, label: project.name })),
    [projects]
  )

  const activeMemberOptions = useMemo(
    () =>
      members
        .filter((member) => member.isActive || member.userId === taskForm.userId)
        .map((member) => ({ value: member.userId, label: member.name })),
    [members, taskForm.userId]
  )

  const taskPages = Math.max(1, Math.ceil(tasks.length / taskPageSize))
  const paginatedTasks = tasks.slice(
    (taskPage - 1) * taskPageSize,
    taskPage * taskPageSize
  )

  async function simulateBackend(action: string) {
    setPendingAction(action)
    await new Promise((resolve) => setTimeout(resolve, 650))
    setPendingAction(null)
  }

  async function handleProjectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const error = validateProject(projectForm, members)

    if (error) {
      setProjectAlert({ tone: "error", title: "Validación de proyecto", message: error })
      return
    }

    await simulateBackend("project")

    const payload: Project = {
      id: editingProjectId ?? getNextId("PRJ", projects.map((project) => project.id)),
      name: projectForm.name.trim(),
      client: projectForm.client.trim(),
      status: projectForm.status,
      startDate: projectForm.startDate,
      deadline: projectForm.deadline,
      budget: Number(projectForm.budget),
      description: projectForm.description.trim(),
      teamMemberIds: projectForm.teamMemberIds,
    }

    setProjects((currentProjects) =>
      editingProjectId
        ? currentProjects.map((project) =>
            project.id === editingProjectId ? payload : project
          )
        : [payload, ...currentProjects]
    )

    setMembers((currentMembers) =>
      currentMembers.map((member) => {
        if (payload.teamMemberIds.includes(member.userId)) {
          return { ...member, projectId: payload.id }
        }
        if (member.projectId === payload.id) {
          return { ...member, projectId: "" }
        }
        return member
      })
    )

    setProjectForm(emptyProjectForm)
    setEditingProjectId(null)
    setProjectAlert({
      tone: "success",
      title: editingProjectId ? "Proyecto actualizado" : "Proyecto creado",
      message: "La información quedó guardada en memoria.",
    })
  }

  function editProject(project: Project) {
    setProjectForm({
      name: project.name,
      client: project.client,
      status: project.status,
      startDate: project.startDate,
      deadline: project.deadline,
      budget: String(project.budget),
      description: project.description,
      teamMemberIds: project.teamMemberIds,
    })
    setEditingProjectId(project.id)
    setProjectAlert(null)
    setActiveView("projects")
  }

  function deleteProject(projectId: string) {
    setProjects((currentProjects) =>
      currentProjects.filter((project) => project.id !== projectId)
    )
    setTasks((currentTasks) =>
      currentTasks.filter((task) => task.projectId !== projectId)
    )
    setMembers((currentMembers) =>
      currentMembers.map((member) =>
        member.projectId === projectId ? { ...member, projectId: "" } : member
      )
    )
    setProjectToDelete(null)
    setProjectAlert({
      tone: "success",
      title: "Proyecto eliminado",
      message: "También se retiraron sus tareas asociadas para mantener datos consistentes.",
    })
  }

  async function handleMemberSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const error = validateMember(memberForm, members, editingMemberId)

    if (error) {
      setMemberAlert({ tone: "error", title: "Validación de miembro", message: error })
      return
    }

    await simulateBackend("member")

    const payload: TeamMember = {
      ...memberForm,
      userId:
        editingMemberId ??
        (memberForm.userId.trim() ||
          getNextId("USR", members.map((member) => member.userId))),
      name: memberForm.name.trim(),
      role: memberForm.role.trim(),
      email: memberForm.email.trim(),
      position: memberForm.position.trim(),
      phone: memberForm.phone.trim(),
      projectId: memberForm.projectId,
    }

    setMembers((currentMembers) =>
      editingMemberId
        ? currentMembers.map((member) =>
            member.userId === editingMemberId ? payload : member
          )
        : [payload, ...currentMembers]
    )

    setProjects((currentProjects) =>
      currentProjects.map((project) => {
        const assignedToProject = project.id === payload.projectId
        const withoutMember = project.teamMemberIds.filter(
          (userId) => userId !== payload.userId
        )
        return {
          ...project,
          teamMemberIds: assignedToProject
            ? [...withoutMember, payload.userId]
            : withoutMember,
        }
      })
    )

    setMemberForm(emptyMemberForm)
    setEditingMemberId(null)
    setMemberAlert({
      tone: "success",
      title: editingMemberId ? "Miembro actualizado" : "Miembro creado",
      message: "El equipo fue actualizado en memoria.",
    })
  }

  function editMember(member: TeamMember) {
    setMemberForm(member)
    setEditingMemberId(member.userId)
    setMemberAlert(null)
    setActiveView("team")
  }

  function deleteMember(userId: string) {
    const fallbackUserId =
      members.find((member) => member.userId !== userId && member.isActive)?.userId ?? ""

    setMembers((currentMembers) =>
      currentMembers.filter((member) => member.userId !== userId)
    )
    setProjects((currentProjects) =>
      currentProjects.map((project) => ({
        ...project,
        teamMemberIds: project.teamMemberIds.filter((memberId) => memberId !== userId),
      }))
    )
    setTasks((currentTasks) =>
      currentTasks
        .map((task) =>
          task.userId === userId ? { ...task, userId: fallbackUserId } : task
        )
        .filter((task) => task.userId)
    )
    setMemberToDelete(null)
    setMemberAlert({
      tone: "success",
      title: "Miembro eliminado",
      message: fallbackUserId
        ? "Sus tareas fueron reasignadas al siguiente miembro activo."
        : "No había miembros activos para reasignar tareas, así que se retiraron.",
    })
  }

  async function handleTaskSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const error = validateTask(taskForm)

    if (error) {
      setTaskAlert({ tone: "error", title: "Validación de tarea", message: error })
      return
    }

    await simulateBackend("task")

    const payload: Task = {
      id: editingTaskId ?? getNextId("TSK", tasks.map((task) => task.id)),
      ...taskForm,
      description: taskForm.description.trim(),
    }

    setTasks((currentTasks) =>
      editingTaskId
        ? currentTasks.map((task) => (task.id === editingTaskId ? payload : task))
        : [payload, ...currentTasks]
    )
    setTaskForm({
      ...emptyTaskForm,
      priority: settings.defaultPriority,
      projectId: projects[0]?.id ?? "",
      userId: members.find((member) => member.isActive)?.userId ?? "",
    })
    setEditingTaskId(null)
    setTaskPage(1)
    setTaskAlert({
      tone: "success",
      title: editingTaskId ? "Tarea actualizada" : "Tarea creada",
      message: "La lista de tareas y las métricas fueron recalculadas.",
    })
  }

  function editTask(task: Task) {
    setTaskForm({
      description: task.description,
      projectId: task.projectId,
      status: task.status,
      priority: task.priority,
      userId: task.userId,
      deadline: task.deadline,
    })
    setEditingTaskId(task.id)
    setTaskAlert(null)
    setActiveView("tasks")
  }

  function deleteTask(taskId: string) {
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId))
    setTaskToDelete(null)
    setTaskPage((currentPage) =>
      Math.min(currentPage, Math.max(1, Math.ceil((tasks.length - 1) / taskPageSize)))
    )
    setTaskAlert({
      tone: "success",
      title: "Tarea eliminada",
      message: "La paginación y el resumen se actualizaron.",
    })
  }

  async function handleSettingsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!settings.organizationName.trim()) {
      setSettingsAlert({
        tone: "error",
        title: "Configuración incompleta",
        message: "El nombre de la organización es obligatorio.",
      })
      return
    }

    if (settings.weeklyCapacity < 1) {
      setSettingsAlert({
        tone: "error",
        title: "Configuración incompleta",
        message: "La capacidad semanal debe ser mayor a cero.",
      })
      return
    }

    await simulateBackend("settings")
    setSettingsAlert({
      tone: "success",
      title: "Configuración guardada",
      message: "Se simuló el guardado de preferencias del dashboard.",
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col lg:flex-row">
        <aside className="border-sidebar-border bg-sidebar text-sidebar-foreground lg:min-h-screen lg:w-72 lg:border-r">
          <div className="flex items-center gap-3 px-5 py-5">
            <div className="grid size-10 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
              <ActivityIcon />
            </div>
            <div>
              <p className="text-sm text-sidebar-foreground/70">Dashboard</p>
              <h1 className="text-xl font-semibold tracking-normal">AREA</h1>
            </div>
          </div>
          <nav className="flex gap-2 overflow-x-auto px-3 pb-4 lg:flex-col lg:overflow-visible">
            <NavButton
              active={activeView === "summary"}
              icon={<LayoutDashboardIcon />}
              label="Resumen"
              onClick={() => setActiveView("summary")}
            />
            <NavButton
              active={activeView === "projects"}
              icon={<BriefcaseBusinessIcon />}
              label="Proyectos"
              onClick={() => setActiveView("projects")}
            />
            <NavButton
              active={activeView === "team"}
              icon={<UsersIcon />}
              label="Equipo"
              onClick={() => setActiveView("team")}
            />
            <NavButton
              active={activeView === "tasks"}
              icon={<ClipboardListIcon />}
              label="Tareas"
              onClick={() => setActiveView("tasks")}
            />
            <NavButton
              active={activeView === "settings"}
              icon={<SettingsIcon />}
              label="Configuración"
              onClick={() => setActiveView("settings")}
            />
          </nav>
          <div className="hidden px-5 py-5 lg:block">
            <Separator className="mb-4 bg-sidebar-border" />
            <p className="text-sm text-sidebar-foreground/70">
              {settings.organizationName} · {metrics.completionRate}% de avance general
            </p>
          </div>
        </aside>

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8">
          <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Gestión en memoria · {settings.timezone}
              </p>
              <h2 className="text-2xl font-semibold tracking-normal sm:text-3xl">
                {viewTitles[activeView]}
              </h2>
            </div>
            <Badge variant="secondary" className="h-7">
              <CalendarClockIcon data-icon="inline-start" />
              {formatDate(todayValue)}
            </Badge>
          </header>

          {activeView === "summary" && (
            <SummaryView metrics={metrics} projects={projects} members={members} tasks={tasks} />
          )}

          {activeView === "projects" && (
            <ProjectsView
              alert={projectAlert}
              editingProjectId={editingProjectId}
              form={projectForm}
              members={members}
              onCancelEdit={() => {
                setEditingProjectId(null)
                setProjectForm(emptyProjectForm)
              }}
              onDelete={setProjectToDelete}
              onEdit={editProject}
              onFormChange={setProjectForm}
              onSubmit={handleProjectSubmit}
              onView={setProjectDetail}
              pending={pendingAction === "project"}
              projects={projects}
              tasks={tasks}
            />
          )}

          {activeView === "team" && (
            <TeamView
              alert={memberAlert}
              editingMemberId={editingMemberId}
              form={memberForm}
              members={members}
              onCancelEdit={() => {
                setEditingMemberId(null)
                setMemberForm(emptyMemberForm)
              }}
              onDelete={setMemberToDelete}
              onEdit={editMember}
              onFormChange={setMemberForm}
              onSubmit={handleMemberSubmit}
              pending={pendingAction === "member"}
              projectOptions={projectOptions}
              projects={projects}
            />
          )}

          {activeView === "tasks" && (
            <TasksView
              alert={taskAlert}
              editingTaskId={editingTaskId}
              form={taskForm}
              members={members}
              onCancelEdit={() => {
                setEditingTaskId(null)
                setTaskForm(emptyTaskForm)
              }}
              onDelete={setTaskToDelete}
              onEdit={editTask}
              onFormChange={setTaskForm}
              onPageChange={setTaskPage}
              onSubmit={handleTaskSubmit}
              page={taskPage}
              pageCount={taskPages}
              paginatedTasks={paginatedTasks}
              pending={pendingAction === "task"}
              projectOptions={projectOptions}
              projects={projects}
              taskCount={tasks.length}
              userOptions={activeMemberOptions}
            />
          )}

          {activeView === "settings" && (
            <SettingsView
              alert={settingsAlert}
              onChange={setSettings}
              onSubmit={handleSettingsSubmit}
              pending={pendingAction === "settings"}
              settings={settings}
            />
          )}
        </main>
      </div>

      <ProjectDetailDialog
        members={members}
        onOpenChange={(open) => {
          if (!open) setProjectDetail(null)
        }}
        project={projectDetail}
        tasks={tasks}
      />

      <ConfirmDeleteDialog
        description={`Se eliminará "${projectToDelete?.name}" y sus tareas asociadas.`}
        onConfirm={() => {
          if (projectToDelete) deleteProject(projectToDelete.id)
        }}
        onOpenChange={(open) => {
          if (!open) setProjectToDelete(null)
        }}
        open={Boolean(projectToDelete)}
        title="Eliminar proyecto"
      />

      <ConfirmDeleteDialog
        description={`Se eliminará "${memberToDelete?.name}" del equipo.`}
        onConfirm={() => {
          if (memberToDelete) deleteMember(memberToDelete.userId)
        }}
        onOpenChange={(open) => {
          if (!open) setMemberToDelete(null)
        }}
        open={Boolean(memberToDelete)}
        title="Eliminar miembro"
      />

      <ConfirmDeleteDialog
        description={`Se eliminará la tarea "${taskToDelete?.description}".`}
        onConfirm={() => {
          if (taskToDelete) deleteTask(taskToDelete.id)
        }}
        onOpenChange={(open) => {
          if (!open) setTaskToDelete(null)
        }}
        open={Boolean(taskToDelete)}
        title="Eliminar tarea"
      />
    </div>
  )
}

const viewTitles: Record<View, string> = {
  summary: "Resumen operativo",
  projects: "Proyectos",
  team: "Equipo",
  tasks: "Tareas",
  settings: "Configuración",
}

type SectionAlert = {
  tone: AlertTone
  title: string
  message: string
}

function NavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <Button
      className="justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
      data-active={active}
      onClick={onClick}
      type="button"
      variant="ghost"
    >
      <span data-icon="inline-start">{icon}</span>
      {label}
    </Button>
  )
}

function SummaryView({
  metrics,
  projects,
  members,
  tasks,
}: {
  metrics: ReturnType<typeof buildMetrics>
  projects: Project[]
  members: TeamMember[]
  tasks: Task[]
}) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          description="Proyectos activos o planificados"
          icon={<BriefcaseBusinessIcon />}
          label="Proyectos"
          value={String(metrics.activeProjects)}
        />
        <MetricCard
          description={`${metrics.activeMembers} activos de ${members.length}`}
          icon={<UsersIcon />}
          label="Miembros"
          value={String(members.length)}
        />
        <MetricCard
          description={`${metrics.completedTasks} completadas de ${tasks.length}`}
          icon={<CheckCircle2Icon />}
          label="Avance"
          value={`${metrics.completionRate}%`}
        />
        <MetricCard
          description="Tareas vencidas sin completar"
          icon={<CircleAlertIcon />}
          label="Riesgos"
          value={String(metrics.overdueTasks)}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Estado por proyecto</CardTitle>
            <CardDescription>
              Métricas recalculadas directamente desde los datos en memoria.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {projects.map((project) => {
              const projectTasks = tasks.filter((task) => task.projectId === project.id)
              const done = projectTasks.filter(
                (task) => task.status === "Completada"
              ).length
              const percent = projectTasks.length
                ? Math.round((done / projectTasks.length) * 100)
                : 0
              return (
                <div className="flex flex-col gap-2" key={project.id}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{project.name}</p>
                      <p className="text-sm text-muted-foreground">{project.client}</p>
                    </div>
                    <Badge variant={statusVariant(project.status)}>
                      {project.status}
                    </Badge>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {done}/{projectTasks.length} tareas completadas · {percent}%
                  </p>
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Señales rápidas</CardTitle>
            <CardDescription>Prioridades, carga y salud del equipo.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <SignalRow label="Alta o crítica" value={`${metrics.highPriorityTasks} tareas`} />
            <SignalRow label="Bloqueadas" value={`${metrics.blockedTasks} tareas`} />
            <SignalRow label="Presupuesto total" value={formatMoney(metrics.totalBudget)} />
            <SignalRow label="Equipo inactivo" value={`${metrics.inactiveMembers} miembros`} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ProjectsView({
  alert,
  editingProjectId,
  form,
  members,
  onCancelEdit,
  onDelete,
  onEdit,
  onFormChange,
  onSubmit,
  onView,
  pending,
  projects,
  tasks,
}: {
  alert: SectionAlert | null
  editingProjectId: string | null
  form: ProjectForm
  members: TeamMember[]
  onCancelEdit: () => void
  onDelete: (project: Project) => void
  onEdit: (project: Project) => void
  onFormChange: (form: ProjectForm) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onView: (project: Project) => void
  pending: boolean
  projects: Project[]
  tasks: Task[]
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
      <Card>
        <CardHeader>
          <CardTitle>{editingProjectId ? "Editar proyecto" : "Nuevo proyecto"}</CardTitle>
          <CardDescription>
            Incluye miembros del equipo, fechas con Calendar y validación con Alert.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-5" onSubmit={onSubmit}>
            <FormAlert alert={alert} />
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="project-name">Nombre</FieldLabel>
                  <Input
                    id="project-name"
                    onChange={(event) =>
                      onFormChange({ ...form, name: event.target.value })
                    }
                    placeholder="App de clientes"
                    value={form.name}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="project-client">Cliente</FieldLabel>
                  <Input
                    id="project-client"
                    onChange={(event) =>
                      onFormChange({ ...form, client: event.target.value })
                    }
                    placeholder="Nombre del cliente"
                    value={form.client}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Estado</FieldLabel>
                  <SelectField
                    onChange={(value) =>
                      onFormChange({ ...form, status: value as ProjectStatus })
                    }
                    options={projectStatuses.map((status) => ({
                      value: status,
                      label: status,
                    }))}
                    placeholder="Estado"
                    value={form.status}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="project-budget">Presupuesto</FieldLabel>
                  <Input
                    id="project-budget"
                    min="0"
                    onChange={(event) =>
                      onFormChange({ ...form, budget: event.target.value })
                    }
                    type="number"
                    value={form.budget}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Inicio</FieldLabel>
                  <DatePicker
                    onChange={(startDate) => onFormChange({ ...form, startDate })}
                    value={form.startDate}
                  />
                </Field>
                <Field>
                  <FieldLabel>Fecha límite</FieldLabel>
                  <DatePicker
                    onChange={(deadline) => onFormChange({ ...form, deadline })}
                    value={form.deadline}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="project-description">Descripción</FieldLabel>
                <Textarea
                  id="project-description"
                  onChange={(event) =>
                    onFormChange({ ...form, description: event.target.value })
                  }
                  placeholder="Alcance breve del proyecto"
                  value={form.description}
                />
              </Field>

              <FieldSet>
                <FieldLegend>Miembros del equipo</FieldLegend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {members.map((member) => (
                    <Field key={member.userId} orientation="horizontal">
                      <Checkbox
                        checked={form.teamMemberIds.includes(member.userId)}
                        id={`project-member-${member.userId}`}
                        onCheckedChange={(checked) => {
                          const nextIds = checked
                            ? [...form.teamMemberIds, member.userId]
                            : form.teamMemberIds.filter((id) => id !== member.userId)
                          onFormChange({ ...form, teamMemberIds: nextIds })
                        }}
                      />
                      <FieldContent>
                        <FieldLabel htmlFor={`project-member-${member.userId}`}>
                          {member.name}
                        </FieldLabel>
                        <FieldDescription>{member.position}</FieldDescription>
                      </FieldContent>
                    </Field>
                  ))}
                </div>
              </FieldSet>
            </FieldGroup>

            <div className="flex flex-wrap gap-2">
              <Button disabled={pending} type="submit">
                {pending ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
                {editingProjectId ? "Guardar cambios" : "Crear proyecto"}
              </Button>
              {editingProjectId && (
                <Button onClick={onCancelEdit} type="button" variant="outline">
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Listado de proyectos</CardTitle>
          <CardDescription>{projects.length} proyectos registrados.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Proyecto</TableHead>
                <TableHead>Equipo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Tareas</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell>
                    <div className="font-medium">{project.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {project.client} · {formatDate(project.deadline)}
                    </div>
                  </TableCell>
                  <TableCell>{project.teamMemberIds.length}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(project.status)}>{project.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {tasks.filter((task) => task.projectId === project.id).length}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        onClick={() => onView(project)}
                        size="icon-sm"
                        type="button"
                        variant="ghost"
                      >
                        <EyeIcon />
                        <span className="sr-only">Ver detalles</span>
                      </Button>
                      <Button
                        onClick={() => onEdit(project)}
                        size="icon-sm"
                        type="button"
                        variant="ghost"
                      >
                        <PencilIcon />
                        <span className="sr-only">Editar</span>
                      </Button>
                      <Button
                        onClick={() => onDelete(project)}
                        size="icon-sm"
                        type="button"
                        variant="destructive"
                      >
                        <Trash2Icon />
                        <span className="sr-only">Eliminar</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function TeamView({
  alert,
  editingMemberId,
  form,
  members,
  onCancelEdit,
  onDelete,
  onEdit,
  onFormChange,
  onSubmit,
  pending,
  projectOptions,
  projects,
}: {
  alert: SectionAlert | null
  editingMemberId: string | null
  form: MemberForm
  members: TeamMember[]
  onCancelEdit: () => void
  onDelete: (member: TeamMember) => void
  onEdit: (member: TeamMember) => void
  onFormChange: (form: MemberForm) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  pending: boolean
  projectOptions: Array<{ value: string; label: string }>
  projects: Project[]
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <Card>
        <CardHeader>
          <CardTitle>{editingMemberId ? "Editar miembro" : "Nuevo miembro"}</CardTitle>
          <CardDescription>CRUD completo de integrantes del equipo.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-5" onSubmit={onSubmit}>
            <FormAlert alert={alert} />
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="member-id">User ID</FieldLabel>
                  <Input
                    disabled={Boolean(editingMemberId)}
                    id="member-id"
                    onChange={(event) =>
                      onFormChange({ ...form, userId: event.target.value })
                    }
                    placeholder="Auto si se deja vacío"
                    value={form.userId}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="member-role">Role</FieldLabel>
                  <Input
                    id="member-role"
                    onChange={(event) =>
                      onFormChange({ ...form, role: event.target.value })
                    }
                    placeholder="Líder, QA, Desarrollo"
                    value={form.role}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="member-name">Name</FieldLabel>
                <Input
                  id="member-name"
                  onChange={(event) =>
                    onFormChange({ ...form, name: event.target.value })
                  }
                  placeholder="Nombre completo"
                  value={form.name}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="member-email">Email</FieldLabel>
                  <Input
                    id="member-email"
                    onChange={(event) =>
                      onFormChange({ ...form, email: event.target.value })
                    }
                    type="email"
                    value={form.email}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="member-phone">Phone</FieldLabel>
                  <Input
                    id="member-phone"
                    onChange={(event) =>
                      onFormChange({ ...form, phone: event.target.value })
                    }
                    value={form.phone}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="member-position">Position</FieldLabel>
                  <Input
                    id="member-position"
                    onChange={(event) =>
                      onFormChange({ ...form, position: event.target.value })
                    }
                    value={form.position}
                  />
                </Field>
                <Field>
                  <FieldLabel>Birthdate</FieldLabel>
                  <DatePicker
                    onChange={(birthdate) => onFormChange({ ...form, birthdate })}
                    value={form.birthdate}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Project ID</FieldLabel>
                  <SelectField
                    onChange={(projectId) =>
                      onFormChange({
                        ...form,
                        projectId: projectId === "unassigned" ? "" : projectId,
                      })
                    }
                    options={[
                      { value: "unassigned", label: "Sin proyecto" },
                      ...projectOptions,
                    ]}
                    placeholder="Proyecto"
                    value={form.projectId || "unassigned"}
                  />
                </Field>
                <Field orientation="horizontal" className="rounded-lg border p-3">
                  <Switch
                    checked={form.isActive}
                    onCheckedChange={(isActive) => onFormChange({ ...form, isActive })}
                  />
                  <FieldContent>
                    <FieldTitle>Is active</FieldTitle>
                    <FieldDescription>Controla si puede recibir tareas.</FieldDescription>
                  </FieldContent>
                </Field>
              </div>
            </FieldGroup>

            <div className="flex flex-wrap gap-2">
              <Button disabled={pending} type="submit">
                {pending ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
                {editingMemberId ? "Guardar cambios" : "Crear miembro"}
              </Button>
              {editingMemberId && (
                <Button onClick={onCancelEdit} type="button" variant="outline">
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Miembros del equipo</CardTitle>
          <CardDescription>{members.length} registros en memoria.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Miembro</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Proyecto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.userId}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{initials(member.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{member.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {member.userId} · {member.position}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 text-sm">
                      <span className="inline-flex items-center gap-1">
                        <MailIcon /> {member.email}
                      </span>
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <PhoneIcon /> {member.phone}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{projectName(projects, member.projectId)}</TableCell>
                  <TableCell>
                    <Badge variant={member.isActive ? "default" : "secondary"}>
                      {member.isActive ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        onClick={() => onEdit(member)}
                        size="icon-sm"
                        type="button"
                        variant="ghost"
                      >
                        <PencilIcon />
                        <span className="sr-only">Editar</span>
                      </Button>
                      <Button
                        onClick={() => onDelete(member)}
                        size="icon-sm"
                        type="button"
                        variant="destructive"
                      >
                        <Trash2Icon />
                        <span className="sr-only">Eliminar</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function TasksView({
  alert,
  editingTaskId,
  form,
  members,
  onCancelEdit,
  onDelete,
  onEdit,
  onFormChange,
  onPageChange,
  onSubmit,
  page,
  pageCount,
  paginatedTasks,
  pending,
  projectOptions,
  projects,
  taskCount,
  userOptions,
}: {
  alert: SectionAlert | null
  editingTaskId: string | null
  form: TaskForm
  members: TeamMember[]
  onCancelEdit: () => void
  onDelete: (task: Task) => void
  onEdit: (task: Task) => void
  onFormChange: (form: TaskForm) => void
  onPageChange: (page: number) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  page: number
  pageCount: number
  paginatedTasks: Task[]
  pending: boolean
  projectOptions: Array<{ value: string; label: string }>
  projects: Project[]
  taskCount: number
  userOptions: Array<{ value: string; label: string }>
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <Card>
        <CardHeader>
          <CardTitle>{editingTaskId ? "Editar tarea" : "Nueva tarea"}</CardTitle>
          <CardDescription>CRUD de tareas con paginación en el listado.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-5" onSubmit={onSubmit}>
            <FormAlert alert={alert} />
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="task-description">Description</FieldLabel>
                <Textarea
                  id="task-description"
                  onChange={(event) =>
                    onFormChange({ ...form, description: event.target.value })
                  }
                  placeholder="Describe la tarea"
                  value={form.description}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel>Project ID</FieldLabel>
                  <SelectField
                    onChange={(projectId) => onFormChange({ ...form, projectId })}
                    options={projectOptions}
                    placeholder="Proyecto"
                    value={form.projectId}
                  />
                </Field>
                <Field>
                  <FieldLabel>User ID</FieldLabel>
                  <SelectField
                    onChange={(userId) => onFormChange({ ...form, userId })}
                    options={userOptions}
                    placeholder="Responsable"
                    value={form.userId}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field>
                  <FieldLabel>Status</FieldLabel>
                  <SelectField
                    onChange={(status) =>
                      onFormChange({ ...form, status: status as TaskStatus })
                    }
                    options={taskStatuses.map((status) => ({
                      value: status,
                      label: status,
                    }))}
                    placeholder="Estado"
                    value={form.status}
                  />
                </Field>
                <Field>
                  <FieldLabel>Priority</FieldLabel>
                  <SelectField
                    onChange={(priority) =>
                      onFormChange({ ...form, priority: priority as TaskPriority })
                    }
                    options={priorities.map((priority) => ({
                      value: priority,
                      label: priority,
                    }))}
                    placeholder="Prioridad"
                    value={form.priority}
                  />
                </Field>
                <Field>
                  <FieldLabel>Dateline</FieldLabel>
                  <DatePicker
                    onChange={(deadline) => onFormChange({ ...form, deadline })}
                    value={form.deadline}
                  />
                </Field>
              </div>
            </FieldGroup>

            <div className="flex flex-wrap gap-2">
              <Button disabled={pending} type="submit">
                {pending ? <Spinner data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
                {editingTaskId ? "Guardar cambios" : "Crear tarea"}
              </Button>
              {editingTaskId && (
                <Button onClick={onCancelEdit} type="button" variant="outline">
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tareas</CardTitle>
          <CardDescription>
            {taskCount} tareas · página {page} de {pageCount}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tarea</TableHead>
                <TableHead>Proyecto</TableHead>
                <TableHead>Responsable</TableHead>
                <TableHead>Prioridad</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedTasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell>
                    <div className="font-medium">{task.description}</div>
                    <div className="text-sm text-muted-foreground">
                      {task.id} · {task.status} · {formatDate(task.deadline)}
                    </div>
                  </TableCell>
                  <TableCell>{projectName(projects, task.projectId)}</TableCell>
                  <TableCell>{memberName(members, task.userId)}</TableCell>
                  <TableCell>
                    <Badge variant={priorityVariant(task.priority)}>{task.priority}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        onClick={() => onEdit(task)}
                        size="icon-sm"
                        type="button"
                        variant="ghost"
                      >
                        <PencilIcon />
                        <span className="sr-only">Editar</span>
                      </Button>
                      <Button
                        onClick={() => onDelete(task)}
                        size="icon-sm"
                        type="button"
                        variant="destructive"
                      >
                        <Trash2Icon />
                        <span className="sr-only">Eliminar</span>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(event) => {
                    event.preventDefault()
                    onPageChange(Math.max(1, page - 1))
                  }}
                  text="Anterior"
                />
              </PaginationItem>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <PaginationItem key={pageNumber}>
                    <PaginationLink
                      href="#"
                      isActive={pageNumber === page}
                      onClick={(event) => {
                        event.preventDefault()
                        onPageChange(pageNumber)
                      }}
                    >
                      {pageNumber}
                    </PaginationLink>
                  </PaginationItem>
                )
              )}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(event) => {
                    event.preventDefault()
                    onPageChange(Math.min(pageCount, page + 1))
                  }}
                  text="Siguiente"
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </CardContent>
      </Card>
    </div>
  )
}

function SettingsView({
  alert,
  onChange,
  onSubmit,
  pending,
  settings,
}: {
  alert: SectionAlert | null
  onChange: (settings: Settings) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  pending: boolean
  settings: Settings
}) {
  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Preferencias simuladas</CardTitle>
        <CardDescription>
          Este formulario simula configuraciones generales del dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-5" onSubmit={onSubmit}>
          <FormAlert alert={alert} />
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="org-name">Organización</FieldLabel>
                <Input
                  id="org-name"
                  onChange={(event) =>
                    onChange({ ...settings, organizationName: event.target.value })
                  }
                  value={settings.organizationName}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="timezone">Zona horaria</FieldLabel>
                <Input
                  id="timezone"
                  onChange={(event) =>
                    onChange({ ...settings, timezone: event.target.value })
                  }
                  value={settings.timezone}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="capacity">Capacidad semanal</FieldLabel>
                <Input
                  id="capacity"
                  min="1"
                  onChange={(event) =>
                    onChange({
                      ...settings,
                      weeklyCapacity: Number(event.target.value),
                    })
                  }
                  type="number"
                  value={settings.weeklyCapacity}
                />
              </Field>
              <Field>
                <FieldLabel>Prioridad por defecto</FieldLabel>
                <SelectField
                  onChange={(defaultPriority) =>
                    onChange({
                      ...settings,
                      defaultPriority: defaultPriority as TaskPriority,
                    })
                  }
                  options={priorities.map((priority) => ({
                    value: priority,
                    label: priority,
                  }))}
                  placeholder="Prioridad"
                  value={settings.defaultPriority}
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field orientation="horizontal" className="rounded-lg border p-3">
                <Switch
                  checked={settings.emailReports}
                  onCheckedChange={(emailReports) =>
                    onChange({ ...settings, emailReports })
                  }
                />
                <FieldContent>
                  <FieldTitle>Reportes por email</FieldTitle>
                  <FieldDescription>Simula envío semanal de métricas.</FieldDescription>
                </FieldContent>
              </Field>
              <Field orientation="horizontal" className="rounded-lg border p-3">
                <Switch
                  checked={settings.autoArchiveProjects}
                  onCheckedChange={(autoArchiveProjects) =>
                    onChange({ ...settings, autoArchiveProjects })
                  }
                />
                <FieldContent>
                  <FieldTitle>Autoarchivar finalizados</FieldTitle>
                  <FieldDescription>Marca proyectos cerrados como históricos.</FieldDescription>
                </FieldContent>
              </Field>
            </div>
          </FieldGroup>

          <Button disabled={pending} type="submit">
            {pending ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
            Guardar configuración
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function ProjectDetailDialog({
  members,
  onOpenChange,
  project,
  tasks,
}: {
  members: TeamMember[]
  onOpenChange: (open: boolean) => void
  project: Project | null
  tasks: Task[]
}) {
  if (!project) return null

  const projectMembers = members.filter((member) =>
    project.teamMemberIds.includes(member.userId)
  )
  const projectTasks = tasks.filter((task) => task.projectId === project.id)

  return (
    <Dialog open={Boolean(project)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project.name}</DialogTitle>
          <DialogDescription>
            {project.client} · {project.id} · {formatMoney(project.budget)}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <InfoBlock label="Estado" value={project.status} />
          <InfoBlock label="Fecha límite" value={formatDate(project.deadline)} />
          <InfoBlock label="Miembros" value={String(projectMembers.length)} />
          <InfoBlock label="Tareas" value={String(projectTasks.length)} />
        </div>
        <div className="rounded-lg border p-3">
          <p className="mb-2 font-medium">Descripción</p>
          <p className="text-sm text-muted-foreground">{project.description}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {projectMembers.map((member) => (
            <div className="rounded-lg border p-3" key={member.userId}>
              <p className="font-medium">{member.name}</p>
              <p className="text-sm text-muted-foreground">{member.position}</p>
            </div>
          ))}
        </div>
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}

function ConfirmDeleteDialog({
  description,
  onConfirm,
  onOpenChange,
  open,
  title,
}: {
  description: string
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
  open: boolean
  title: string
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Trash2Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} variant="destructive">
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function FormAlert({ alert }: { alert: SectionAlert | null }) {
  if (!alert) return null

  return (
    <Alert
      className={alert.tone === "success" ? "border-primary/30 bg-accent/70" : ""}
      variant={alert.tone === "error" ? "destructive" : "default"}
    >
      {alert.tone === "error" ? <CircleAlertIcon /> : <CircleCheckIcon />}
      <AlertTitle>{alert.title}</AlertTitle>
      <AlertDescription>{alert.message}</AlertDescription>
    </Alert>
  )
}

function SelectField({
  onChange,
  options,
  placeholder,
  value,
}: {
  onChange: (value: string) => void
  options: Array<{ value: string; label: string }>
  placeholder: string
  value: string
}) {
  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function MetricCard({
  description,
  icon,
  label,
  value,
}: {
  description: string
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-3">
          <CardDescription>{label}</CardDescription>
          <div className="text-primary">{icon}</div>
        </div>
        <CardTitle className="text-3xl">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  )
}

function SignalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  )
}

function buildMetrics(
  projects: Project[],
  members: TeamMember[],
  tasks: Task[],
  todayValue: string
) {
  const today = new Date(`${todayValue}T00:00:00`)
  const completedTasks = tasks.filter((task) => task.status === "Completada").length
  const overdueTasks = tasks.filter((task) => {
    const deadline = new Date(`${task.deadline}T00:00:00`)
    return task.status !== "Completada" && deadline < today
  }).length
  const highPriorityTasks = tasks.filter(
    (task) => task.priority === "Alta" || task.priority === "Crítica"
  ).length

  return {
    activeProjects: projects.filter((project) => project.status !== "Finalizado").length,
    activeMembers: members.filter((member) => member.isActive).length,
    blockedTasks: tasks.filter((task) => task.status === "Bloqueada").length,
    completedTasks,
    completionRate: tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0,
    highPriorityTasks,
    inactiveMembers: members.filter((member) => !member.isActive).length,
    overdueTasks,
    totalBudget: projects.reduce((total, project) => total + project.budget, 0),
  }
}

function validateProject(form: ProjectForm, members: TeamMember[]) {
  if (!form.name.trim()) return "El nombre del proyecto es obligatorio."
  if (!form.client.trim()) return "El cliente es obligatorio."
  if (!form.description.trim()) return "Agrega una descripción breve."
  if (Number(form.budget) <= 0) return "El presupuesto debe ser mayor a cero."
  if (!form.startDate || !form.deadline) return "Selecciona fecha de inicio y límite."
  if (form.deadline < form.startDate) return "La fecha límite no puede ser anterior al inicio."
  if (members.length && form.teamMemberIds.length === 0) {
    return "Selecciona por lo menos un miembro del equipo."
  }
  return ""
}

function validateMember(
  form: MemberForm,
  members: TeamMember[],
  editingMemberId: string | null
) {
  const requestedUserId = form.userId.trim()
  if (!form.name.trim()) return "El nombre del miembro es obligatorio."
  if (!form.role.trim()) return "El role es obligatorio."
  if (!form.position.trim()) return "El position es obligatorio."
  if (!/^\S+@\S+\.\S+$/.test(form.email)) return "Ingresa un email válido."
  if (!form.phone.trim()) return "El phone es obligatorio."
  if (!form.birthdate) return "Selecciona birthdate."
  if (
    requestedUserId &&
    requestedUserId !== editingMemberId &&
    members.some((member) => member.userId === requestedUserId)
  ) {
    return "Ese userId ya existe."
  }
  return ""
}

function validateTask(form: TaskForm) {
  if (!form.description.trim()) return "La description es obligatoria."
  if (!form.projectId) return "Selecciona projectId."
  if (!form.userId) return "Selecciona userId."
  if (!form.deadline) return "Selecciona dateline."
  return ""
}

function getNextId(prefix: string, ids: string[]) {
  const max = ids.reduce((highest, id) => {
    const numeric = Number(id.replace(`${prefix}-`, ""))
    return Number.isFinite(numeric) ? Math.max(highest, numeric) : highest
  }, 0)
  return `${prefix}-${max + 1}`
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-PE", {
    currency: "PEN",
    style: "currency",
  }).format(value)
}

function dateValueInTimeZone(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

function projectName(projects: Project[], projectId: string) {
  return projects.find((project) => project.id === projectId)?.name ?? "Sin proyecto"
}

function memberName(members: TeamMember[], userId: string) {
  return members.find((member) => member.userId === userId)?.name ?? "Sin responsable"
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function statusVariant(status: ProjectStatus) {
  if (status === "Finalizado") return "default"
  if (status === "En pausa") return "secondary"
  if (status === "En progreso") return "outline"
  return "ghost"
}

function priorityVariant(priority: TaskPriority) {
  if (priority === "Crítica") return "destructive"
  if (priority === "Alta") return "default"
  if (priority === "Media") return "secondary"
  return "outline"
}

export default App
