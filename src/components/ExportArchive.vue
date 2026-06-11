<script setup lang="ts">
import { ref, computed } from 'vue'
import { Download, Save, Search, FileText, Calendar, User, X, FileDown } from 'lucide-vue-next'
import type { Meeting, TodoItem, Attendee, Topic, Decision } from '@/types'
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
}>()

const searchQuery = ref('')
const meetings = ref<Meeting[]>([])
const selectedMeeting = ref<Meeting | null>(null)
const showPreviewModal = ref(false)

const filteredMeetings = computed(() => {
  if (!searchQuery.value) return meetings.value
  const query = searchQuery.value.toLowerCase()
  return meetings.value.filter(m => 
    m.title.toLowerCase().includes(query) ||
    m.minutes.toLowerCase().includes(query) ||
    m.attendees.some(a => a.name.toLowerCase().includes(query))
  )
})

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
  const existingMeeting = meetings.value.find(
    m => m.title === props.title && 
         m.date === props.date && 
         m.time === props.time
  )
  
  if (existingMeeting) {
    existingMeeting.version += 1
    existingMeeting.minutes = generateMinutesWithTodos()
    existingMeeting.todos = props.todos
    existingMeeting.updatedAt = new Date().toISOString()
    existingMeeting.topics = props.topics
    existingMeeting.decisions = props.decisions
    existingMeeting.attendees = props.attendees
  } else {
    const meeting: Meeting = {
      id: `m${Date.now()}`,
      title: props.title,
      date: props.date,
      time: props.time,
      attendees: props.attendees,
      topics: props.topics,
      decisions: props.decisions,
      speeches: [],
      todos: props.todos,
      minutes: generateMinutesWithTodos(),
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    meetings.value.unshift(meeting)
  }
  
  localStorage.setItem('meetings', JSON.stringify(meetings.value))
  alert('会议已保存！')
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

          <div class="space-y-3 max-h-96 overflow-y-auto">
            <div
              v-for="meeting in filteredMeetings"
              :key="meeting.id"
              class="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              @click="openMeetingPreview(meeting)"
            >
              <div class="flex items-center justify-between mb-2">
                <span class="font-medium text-gray-800">{{ meeting.title }}</span>
                <span class="text-xs text-gray-500">v{{ meeting.version }}</span>
              </div>
              <div class="flex items-center gap-2 text-xs text-gray-500">
                <Calendar class="w-3 h-3" />
                <span>{{ formatDate(meeting.date) }} {{ meeting.time }}</span>
              </div>
              <div class="flex items-center gap-2 text-xs text-gray-500 mt-1">
                <User class="w-3 h-3" />
                <span>{{ meeting.attendees.length }} 人参会</span>
              </div>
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
        <div class="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[80vh] overflow-hidden">
          <div class="flex items-center justify-between px-4 py-3 border-b">
            <div>
              <h3 class="font-medium text-gray-800">{{ selectedMeeting.title }}</h3>
              <p class="text-sm text-gray-500">v{{ selectedMeeting.version }} · {{ formatDate(selectedMeeting.date) }} {{ selectedMeeting.time }}</p>
            </div>
            <button
              @click="showPreviewModal = false; selectedMeeting = null"
              class="p-1 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X class="w-5 h-5" />
            </button>
          </div>
          <div class="p-6 overflow-y-auto max-h-[calc(80vh-60px)]">
            <div class="whitespace-pre-wrap text-gray-800 font-mono text-sm bg-gray-50 p-4 rounded-lg">
              {{ selectedMeeting.minutes }}
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
