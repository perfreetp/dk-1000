<script setup lang="ts">
import { ref, computed } from 'vue'
import { Download, Save, Search, FileText, Calendar, User, X, FileDown } from 'lucide-vue-next'
import type { Meeting, TodoItem, Attendee, Topic, Decision, MeetingStatus } from '@/types'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

const props = defineProps<{
  title: string
  date: string
  time: string
  attendees: Attendee[]
  topics: Topic[]
  decisions: Decision[]
  todos: TodoItem[]
  minutes: string
}>()

const emit = defineEmits<{
  (e: 'finish'): void
  (e: 'duplicate', meeting: Meeting): void
}>()

const searchQuery = ref('')
const meetings = ref<Meeting[]>([])
const selectedMeeting = ref<Meeting | null>(null)
const showPreviewModal = ref(false)
const statusFilter = ref<MeetingStatus | 'all'>('all')
const assigneeFilter = ref('')
const activeTab = ref<'minutes' | 'todos' | 'history'>('minutes')

const statusLabels: Record<MeetingStatus, string> = {
  draft: '草稿',
  pending: '待确认',
  confirmed: '已定稿',
  archived: '已归档'
}

const statusColors: Record<MeetingStatus, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  archived: 'bg-blue-100 text-blue-700'
}

const filteredMeetings = computed(() => {
  return meetings.value.filter(m => {
    const matchesSearch = !searchQuery.value || 
      m.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      m.minutes.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      m.attendees.some(a => a.name.toLowerCase().includes(searchQuery.value.toLowerCase()))
    
    const matchesStatus = statusFilter.value === 'all' || m.status === statusFilter.value
    
    const matchesAssignee = !assigneeFilter.value || 
      m.todos.some(t => t.assignee === assigneeFilter.value)
    
    return matchesSearch && matchesStatus && matchesAssignee
  })
})

const allAssignees = computed(() => {
  const assignees = new Set<string>()
  meetings.value.forEach(m => {
    m.todos.forEach(t => {
      if (t.assignee) {
        assignees.add(t.assignee)
      }
    })
  })
  return Array.from(assignees)
})

const changeStatus = (meeting: Meeting, newStatus: MeetingStatus) => {
  meeting.status = newStatus
  meeting.updatedAt = new Date().toISOString()
  meeting.versionHistory.push({
    version: meeting.version,
    changedAt: meeting.updatedAt,
    changedBy: '当前用户',
    changes: `状态变更: ${statusLabels[meeting.status]}`
  })
  localStorage.setItem('meetings', JSON.stringify(meetings.value))
}

const duplicateMeeting = (meeting: Meeting) => {
  const sameMeetings = meetings.value.filter(
    m => m.title === meeting.title && 
         m.date === meeting.date && 
         m.time === meeting.time
  )
  const newVersion = sameMeetings.length > 0 ? Math.max(...sameMeetings.map(m => m.version)) + 1 : 1
  
  const newMeeting: Meeting = {
    ...JSON.parse(JSON.stringify(meeting)),
    id: `m${Date.now()}`,
    version: newVersion,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    versionHistory: [{
      version: newVersion,
      changedAt: new Date().toISOString(),
      changedBy: '当前用户',
      changes: '复制会议创建新版本'
    }]
  }
  
  meetings.value.unshift(newMeeting)
  localStorage.setItem('meetings', JSON.stringify(meetings.value))
  alert(`已复制会议，新版本 v${newVersion}`)
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

const generateMinutesWithTodos = (): string => {
  const todoTable = props.todos
    .filter(t => t.content.trim())
    .map(t => {
      const priorityLabel = t.priority === 'high' ? '高' : t.priority === 'medium' ? '中' : '低'
      return `| ${t.content} | ${t.assignee || '-'} | ${t.deadline || '-'} | ${priorityLabel} |`
    })
    .join('\n')

  return props.minutes + '\n' + todoTable
}

const exportToText = () => {
  const content = generateMinutesWithTodos()
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${props.title}_会议纪要.txt`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const exportToMarkdown = () => {
  const content = generateMinutesWithTodos()
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${props.title}_会议纪要.md`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const exportToPdf = () => {
  const content = generateMinutesWithTodos()
  const lines = content.split('\n')
  
  const doc = new jsPDF('p', 'mm', 'a4')
  
  let y = 20
  const pageHeight = 270
  const lineHeight = 7
  
  lines.forEach(line => {
    if (y > pageHeight - 20) {
      doc.addPage()
      y = 20
    }
    
    if (line.startsWith('# ')) {
      doc.setFontSize(18)
      doc.setTextColor(0, 0, 0)
      doc.text(line.replace('# ', ''), 20, y)
      y += lineHeight * 1.5
    } else if (line.startsWith('## ')) {
      doc.setFontSize(14)
      doc.setTextColor(0, 0, 0)
      doc.text(line.replace('## ', ''), 20, y)
      y += lineHeight * 1.3
    } else if (line.startsWith('### ')) {
      doc.setFontSize(12)
      doc.setTextColor(0, 0, 0)
      doc.text(line.replace('### ', ''), 20, y)
      y += lineHeight * 1.2
    } else if (line.startsWith('|')) {
      const parts = line.split('|').map(p => p.trim()).filter(p => p)
      if (parts.length >= 4) {
        if (line.includes('------')) {
          y += lineHeight * 0.5
        } else {
          doc.setFontSize(10)
          doc.setTextColor(0, 0, 0)
          let x = 20
          parts.forEach((part, idx) => {
            doc.text(part, x, y)
            x += idx === 0 ? 80 : (idx === 1 ? 40 : (idx === 2 ? 35 : 25))
          })
          y += lineHeight
        }
      }
    } else if (line.startsWith('- ')) {
      doc.setFontSize(10)
      doc.setTextColor(0, 0, 0)
      doc.text('• ' + line.replace('- ', ''), 22, y)
      y += lineHeight
    } else if (line.match(/^\d+\./)) {
      doc.setFontSize(10)
      doc.setTextColor(0, 0, 0)
      doc.text(line, 20, y)
      y += lineHeight
    } else if (line.trim()) {
      doc.setFontSize(10)
      doc.setTextColor(0, 0, 0)
      doc.text(line, 20, y)
      y += lineHeight
    } else {
      y += lineHeight * 0.5
    }
  })
  
  doc.save(`${props.title}_会议纪要.pdf`)
}

const exportToWord = () => {
  const content = generateMinutesWithTodos()
  
  const templateContent = `
    <!DOCTYPE html>
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: SimHei, sans-serif; }
        h1 { font-size: 18pt; font-weight: bold; text-align: center; }
        h2 { font-size: 14pt; font-weight: bold; margin-top: 16pt; }
        h3 { font-size: 12pt; font-weight: bold; margin-top: 12pt; }
        p { font-size: 10pt; margin: 4pt 0; }
        ul { margin: 0; padding-left: 20pt; }
        li { font-size: 10pt; }
        table { border-collapse: collapse; width: 100%; margin-top: 8pt; }
        th, td { border: 1px solid #000; padding: 4pt; font-size: 10pt; }
        th { background: #f0f0f0; font-weight: bold; }
      </style>
    </head>
    <body>
      ${contentToHtml(content)}
    </body>
    </html>
  `.trim()

  const blob = new Blob([templateContent], { type: 'application/msword' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${props.title}_会议纪要.doc`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const contentToHtml = (content: string): string => {
  const lines = content.split('\n')
  let html = ''
  let inTable = false
  
  lines.forEach(line => {
    if (line.startsWith('# ')) {
      if (inTable) {
        html += '</table>'
        inTable = false
      }
      html += `<h1>${line.replace('# ', '')}</h1>`
    } else if (line.startsWith('## ')) {
      if (inTable) {
        html += '</table>'
        inTable = false
      }
      html += `<h2>${line.replace('## ', '')}</h2>`
    } else if (line.startsWith('### ')) {
      if (inTable) {
        html += '</table>'
        inTable = false
      }
      html += `<h3>${line.replace('### ', '')}</h3>`
    } else if (line.startsWith('|')) {
      const parts = line.split('|').map(p => p.trim()).filter(p => p)
      if (parts.length >= 4) {
        if (!inTable) {
          html += '<table><thead><tr>'
          inTable = true
        }
        if (line.includes('------')) {
          html += '</thead><tbody>'
        } else {
          html += `<tr>${parts.map(p => `<td>${p}</td>`).join('')}</tr>`
        }
      }
    } else if (line.startsWith('- ')) {
      if (inTable) {
        html += '</table>'
        inTable = false
      }
      html += `<p>• ${line.replace('- ', '')}</p>`
    } else if (line.match(/^\d+\./)) {
      if (inTable) {
        html += '</table>'
        inTable = false
      }
      html += `<p>${line}</p>`
    } else if (line.trim()) {
      if (inTable) {
        html += '</table>'
        inTable = false
      }
      html += `<p>${line}</p>`
    }
  })
  
  if (inTable) {
    html += '</table>'
  }
  
  return html
}

const saveMeeting = () => {
  const sameMeetings = meetings.value.filter(
    m => m.title === props.title && 
         m.date === props.date && 
         m.time === props.time
  )
  
  const newVersion = sameMeetings.length > 0 ? Math.max(...sameMeetings.map(m => m.version)) + 1 : 1
  
  const meeting: Meeting = {
    id: `m${Date.now()}`,
    title: props.title,
    date: props.date,
    time: props.time,
    attendees: JSON.parse(JSON.stringify(props.attendees)),
    topics: JSON.parse(JSON.stringify(props.topics)),
    decisions: JSON.parse(JSON.stringify(props.decisions)),
    speeches: [],
    todos: JSON.parse(JSON.stringify(props.todos)),
    minutes: generateMinutesWithTodos(),
    version: newVersion,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    versionHistory: [{
      version: newVersion,
      changedAt: new Date().toISOString(),
      changedBy: '当前用户',
      changes: '创建会议'
    }]
  }
  meetings.value.unshift(meeting)
  
  localStorage.setItem('meetings', JSON.stringify(meetings.value))
  alert(`会议 v${newVersion} 已保存！`)
}

const loadMeetings = () => {
  const saved = localStorage.getItem('meetings')
  if (saved) {
    meetings.value = JSON.parse(saved)
  }
}

const openMeetingPreview = (meeting: Meeting) => {
  selectedMeeting.value = meeting
  showPreviewModal.value = true
}

loadMeetings()
</script>

<template>
  <div class="max-w-6xl mx-auto">
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 mb-2">导出归档</h2>
      <p class="text-gray-500">导出会议纪要，保存会议版本，查看历史会议</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2">
        <div class="bg-white rounded-lg shadow-sm p-6">
          <h3 class="font-medium text-gray-700 mb-4">会议预览</h3>
          <div class="whitespace-pre-wrap text-gray-800 font-mono text-sm bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
            {{ generateMinutesWithTodos() }}
          </div>
        </div>

        <div class="mt-6 bg-white rounded-lg shadow-sm p-6">
          <h3 class="font-medium text-gray-700 mb-4">导出选项</h3>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              @click="exportToText"
              class="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Download class="w-8 h-8 text-blue-500 mb-2" />
              <span class="font-medium text-gray-700">导出 TXT</span>
              <span class="text-xs text-gray-500">纯文本格式</span>
            </button>
            <button
              @click="exportToMarkdown"
              class="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FileText class="w-8 h-8 text-green-500 mb-2" />
              <span class="font-medium text-gray-700">导出 Markdown</span>
              <span class="text-xs text-gray-500">.md 格式</span>
            </button>
            <button
              @click="exportToPdf"
              class="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FileDown class="w-8 h-8 text-red-500 mb-2" />
              <span class="font-medium text-gray-700">导出 PDF</span>
              <span class="text-xs text-gray-500">.pdf 格式</span>
            </button>
            <button
              @click="exportToWord"
              class="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <FileText class="w-8 h-8 text-orange-500 mb-2" />
              <span class="font-medium text-gray-700">导出 Word</span>
              <span class="text-xs text-gray-500">.doc 格式</span>
            </button>
            <button
              @click="saveMeeting"
              class="flex flex-col items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Save class="w-8 h-8 text-purple-500 mb-2" />
              <span class="font-medium text-gray-700">保存会议</span>
              <span class="text-xs text-gray-500">保存到本地</span>
            </button>
          </div>
        </div>
      </div>

      <div class="space-y-6">
        <div class="bg-white rounded-lg shadow-sm p-6">
          <h3 class="font-medium text-gray-700 mb-4 flex items-center gap-2">
            <Search class="w-5 h-5 text-gray-400" />
            <span>历史会议</span>
          </h3>
          
          <div class="mb-4">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜索会议..."
              class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm"
            />
          </div>

          <div class="space-y-2 mb-4">
            <div class="grid grid-cols-2 gap-2">
              <select
                v-model="statusFilter"
                class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <option value="all">全部状态</option>
                <option value="draft">草稿</option>
                <option value="pending">待确认</option>
                <option value="confirmed">已定稿</option>
                <option value="archived">已归档</option>
              </select>
              <select
                v-model="assigneeFilter"
                class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              >
                <option value="">全部负责人</option>
                <option v-for="assignee in allAssignees" :key="assignee" :value="assignee">
                  {{ assignee }}
                </option>
              </select>
            </div>
          </div>

          <div class="space-y-3 max-h-96 overflow-y-auto">
            <div
              v-for="meeting in filteredMeetings"
              :key="meeting.id"
              class="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div class="flex items-start justify-between mb-2">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="font-medium text-gray-800">{{ meeting.title }}</span>
                    <span class="text-xs text-gray-500">v{{ meeting.version }}</span>
                  </div>
                  <span
                    :class="[
                      'inline-block px-2 py-0.5 text-xs rounded-full mt-1',
                      statusColors[meeting.status]
                    ]"
                  >
                    {{ statusLabels[meeting.status] }}
                  </span>
                </div>
                <div class="flex items-center gap-1">
                  <button
                    @click="duplicateMeeting(meeting)"
                    class="p-1 text-gray-400 hover:text-blue-500 transition-colors"
                    title="复制"
                  >
                    <FileText class="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div class="flex items-center gap-2 text-xs text-gray-500">
                <Calendar class="w-3 h-3" />
                <span>{{ formatDate(meeting.date) }} {{ meeting.time }}</span>
              </div>
              <div class="flex items-center gap-2 text-xs text-gray-500 mt-1">
                <User class="w-3 h-3" />
                <span>{{ meeting.attendees.length }} 人参会</span>
              </div>
              <button
                @click="openMeetingPreview(meeting)"
                class="mt-2 w-full text-xs text-blue-600 hover:text-blue-700"
              >
                查看详情
              </button>
            </div>

            <div v-if="filteredMeetings.length === 0" class="text-center py-8 text-gray-400">
              <p>暂无历史会议</p>
              <p class="text-xs mt-1">保存会议后会显示在这里</p>
            </div>
          </div>
        </div>

        <button
          @click="emit('finish')"
          class="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
        >
          完成并新建会议
        </button>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showPreviewModal && selectedMeeting" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div class="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
          <div class="flex items-center justify-between px-4 py-3 border-b">
            <div>
              <div class="flex items-center gap-2">
                <h3 class="font-medium text-gray-800">{{ selectedMeeting.title }}</h3>
                <span class="text-xs text-gray-500">v{{ selectedMeeting.version }}</span>
                <span
                  :class="[
                    'inline-block px-2 py-0.5 text-xs rounded-full',
                    statusColors[selectedMeeting.status]
                  ]"
                >
                  {{ statusLabels[selectedMeeting.status] }}
                </span>
              </div>
              <p class="text-sm text-gray-500">{{ formatDate(selectedMeeting.date) }} {{ selectedMeeting.time }}</p>
            </div>
            <button
              @click="showPreviewModal = false; selectedMeeting = null"
              class="p-1 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X class="w-5 h-5" />
            </button>
          </div>
          
          <div class="flex border-b">
            <button
              @click="activeTab = 'minutes'"
              :class="[
                'px-4 py-2 text-sm font-medium transition-colors',
                activeTab === 'minutes'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              ]"
            >
              纪要内容
            </button>
            <button
              @click="activeTab = 'todos'"
              :class="[
                'px-4 py-2 text-sm font-medium transition-colors',
                activeTab === 'todos'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              ]"
            >
              待办事项
            </button>
            <button
              @click="activeTab = 'history'"
              :class="[
                'px-4 py-2 text-sm font-medium transition-colors',
                activeTab === 'history'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              ]"
            >
              版本历史
            </button>
          </div>
          
          <div class="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
            <div v-if="activeTab === 'minutes'" class="whitespace-pre-wrap text-gray-800 font-mono text-sm bg-gray-50 p-4 rounded-lg">
              {{ selectedMeeting.minutes }}
            </div>
            
            <div v-else-if="activeTab === 'todos'" class="space-y-3">
              <div
                v-for="todo in selectedMeeting.todos"
                :key="todo.id"
                class="p-3 bg-gray-50 rounded-lg"
              >
                <div class="flex items-start justify-between">
                  <div class="flex-1">
                    <p class="font-medium text-gray-800">{{ todo.content }}</p>
                    <div class="flex items-center gap-4 mt-1 text-sm text-gray-500">
                      <span>负责人: {{ todo.assignee || '-' }}</span>
                      <span>截止日期: {{ todo.deadline || '-' }}</span>
                      <span :class="[
                        'px-2 py-0.5 text-xs rounded-full',
                        todo.priority === 'high' ? 'bg-red-100 text-red-700' :
                        todo.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'
                      ]">
                        {{ todo.priority === 'high' ? '高' : todo.priority === 'medium' ? '中' : '低' }}
                      </span>
                    </div>
                  </div>
                  <span :class="[
                    'px-2 py-1 text-xs rounded-full',
                    todo.completed ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'
                  ]">
                    {{ todo.completed ? '已完成' : '待处理' }}
                  </span>
                </div>
              </div>
              <div v-if="selectedMeeting.todos.length === 0" class="text-center py-8 text-gray-400">
                暂无待办事项
              </div>
            </div>
            
            <div v-else-if="activeTab === 'history'" class="space-y-3">
              <div
                v-for="(record, index) in selectedMeeting.versionHistory"
                :key="index"
                class="p-3 bg-gray-50 rounded-lg"
              >
                <div class="flex items-center justify-between mb-1">
                  <span class="text-sm font-medium text-gray-700">v{{ record.version }}</span>
                  <span class="text-xs text-gray-500">{{ formatDate(record.changedAt) }}</span>
                </div>
                <p class="text-sm text-gray-600">{{ record.changes }}</p>
                <p class="text-xs text-gray-400 mt-1">修改人: {{ record.changedBy }}</p>
              </div>
              <div v-if="selectedMeeting.versionHistory.length === 0" class="text-center py-8 text-gray-400">
                暂无版本历史
              </div>
            </div>
          </div>
          
          <div class="px-4 py-3 border-t flex items-center justify-between">
            <div class="flex items-center gap-2">
              <select
                :value="selectedMeeting.status"
                @change="changeStatus(selectedMeeting, ($event.target as HTMLSelectElement).value as MeetingStatus)"
                class="px-3 py-1.5 text-sm border border-gray-300 rounded-lg"
              >
                <option value="draft">草稿</option>
                <option value="pending">待确认</option>
                <option value="confirmed">已定稿</option>
                <option value="archived">已归档</option>
              </select>
            </div>
            <button
              @click="duplicateMeeting(selectedMeeting)"
              class="px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              复制会议
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
