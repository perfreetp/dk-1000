export interface Attendee {
  id: string
  name: string
  role: string
}

export interface Topic {
  id: string
  title: string
  description: string
}

export interface Decision {
  id: string
  content: string
  topicId: string
}

export interface Speech {
  id: string
  speaker: string
  content: string
  timestamp: string
  highlighted: boolean
  merged: boolean
  mergeGroup?: string
}

export interface TodoItem {
  id: string
  content: string
  assignee?: string
  deadline?: string
  priority: 'high' | 'medium' | 'low'
  completed: boolean
}

export interface Meeting {
  id: string
  title: string
  date: string
  time: string
  attendees: Attendee[]
  topics: Topic[]
  decisions: Decision[]
  speeches: Speech[]
  todos: TodoItem[]
  minutes: string
  version: number
  createdAt: string
  updatedAt: string
}

export type StepType = 'import' | 'annotate' | 'edit' | 'todo' | 'export'
