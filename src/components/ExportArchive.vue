<script setup lang="ts">
import { ref, computed } from 'vue'
import { Download, Save, Search, FileText, Calendar, User } from 'lucide-vue-next'
import type { Meeting, TodoItem, Attendee, Topic, Decision } from '@/types'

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

const saveMeeting = () => {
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
  localStorage.setItem('meetings', JSON.stringify(meetings.value))
  alert('会议已保存！')
}

const loadMeetings = () => {
  const saved = localStorage.getItem('meetings')
  if (saved) {
    meetings.value = JSON.parse(saved)
  }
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
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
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
  </div>
</template>
