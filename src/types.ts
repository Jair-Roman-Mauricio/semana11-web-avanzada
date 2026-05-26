export type ProjectStatus = "Planificado" | "En progreso" | "En pausa" | "Finalizado"
export type TaskStatus = "Pendiente" | "En progreso" | "Bloqueada" | "Completada"
export type TaskPriority = "Baja" | "Media" | "Alta" | "Crítica"

export type Project = {
  id: string
  name: string
  client: string
  status: ProjectStatus
  startDate: string
  deadline: string
  budget: number
  teamMemberIds: string[]
  description: string
}

export type TeamMember = {
  userId: string
  role: string
  name: string
  email: string
  position: string
  birthdate: string
  phone: string
  projectId: string
  isActive: boolean
}

export type Task = {
  id: string
  description: string
  projectId: string
  status: TaskStatus
  priority: TaskPriority
  userId: string
  deadline: string
}

export type Settings = {
  organizationName: string
  timezone: string
  weeklyCapacity: number
  defaultPriority: TaskPriority
  emailReports: boolean
  autoArchiveProjects: boolean
}
