<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { Upload, FileText, Mic, File, Calendar, Clock, Users, Hash, CheckCircle, Trash2, Edit3, FolderOpen, ChevronRight, Check } from 'lucide-vue-next'
import type { Speech, Attendee } from '@/types'

interface ParsedMeeting {
  title: string
  date: string
  time: string
  topics: string[]
  decisions: string[]
  attendees: Attendee[]
  speeches: Speech[]
  rawText: string
  confirmed: boolean
}

const emit = defineEmits<{
  (e: 'import', data: { speeches: Speech[], attendees: Attendee[], title: string, date: string, time: string, topics: string[], decisions: string[] }): void
  (e: 'batch-import', meetings: ParsedMeeting[]): void
}>()

const importMethod = ref<'text' | 'file' | 'batch'>('text')
const rawText = ref('')
const title = ref('')
const date = ref(new Date().toISOString().split('T')[0])
const time = ref('10:00')
const fileName = ref('')
const topics = ref<string[]>([])
const decisions = ref<string[]>([])
const attendees = ref<Attendee[]>([])
const batchMeetings = ref<ParsedMeeting[]>([])
const showBatchPreview = ref(false)

const hasRecognition = computed(() => {
  return title.value || topics.value.length > 0 || decisions.value.length > 0 || attendees.value.length > 0
})

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    fileName.value = file.name
    const reader = new FileReader()
    reader.onload = (e) => {
      rawText.value = e.target?.result as string
      recognizeAllInfo(rawText.value)
    }
    reader.readAsText(file)
  }
}

const handleBatchFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = target.files
  if (!files || files.length === 0) return
  
  batchMeetings.value = []
  let processedCount = 0
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      const parsed = parseSingleMeeting(text, file.name)
      batchMeetings.value.push(parsed)
      processedCount++
      
      if (processedCount === files.length) {
        showBatchPreview.value = true
      }
    }
    reader.readAsText(file)
  }
}

const parseSingleMeeting = (text: string, fileName: string): ParsedMeeting => {
  const info = extractMeetingInfoReturn(text)
  const topics = extractTopics(text)
  const decisions = extractDecisions(text)
  const speeches = parseSpeeches(text)
  const attendees = extractAttendees(speeches)
  
  return {
    title: info.title || fileName.replace(/\.[^/.]+$/, '') || '未命名会议',
    date: info.date,
    time: info.time,
    topics,
    decisions,
    attendees,
    speeches,
    rawText: text,
    confirmed: false
  }
}

const extractMeetingInfoReturn = (text: string) => {
  const dateMatch = text.match(/(\d{4})[\uFF0D\-](\d{1,2})[\uFF0D\-](\d{1,2})/) || 
                    text.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/)
  const date = dateMatch 
    ? `${dateMatch[1]}-${String(dateMatch[2]).padStart(2, '0')}-${String(dateMatch[3]).padStart(2, '0')}`
    : new Date().toISOString().split('T')[0]
  
  const timeMatch = text.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/)
  const time = timeMatch 
    ? `${String(timeMatch[1]).padStart(2, '0')}:${timeMatch[2]}`
    : '10:00'
  
  const titleMatch = text.match(/(会议主题|会议名称|主题)[\uff1a:]?\s*([^\n]+)/)
  let title = ''
  if (titleMatch) {
    title = titleMatch[2].trim()
  } else {
    const meetingMatch = text.match(/(.+会议)/)
    if (meetingMatch) {
      title = meetingMatch[1].trim()
    }
  }
  
  return { date, time, title }
}

const toggleBatchConfirm = (index: number) => {
  batchMeetings.value[index].confirmed = !batchMeetings.value[index].confirmed
}

const confirmAllBatch = () => {
  batchMeetings.value.forEach(m => m.confirmed = true)
}

const processBatchMeeting = (meeting: ParsedMeeting) => {
  emit('import', {
    speeches: meeting.speeches,
    attendees: meeting.attendees,
    title: meeting.title,
    date: meeting.date,
    time: meeting.time,
    topics: meeting.topics,
    decisions: meeting.decisions
  })
  showBatchPreview.value = false
}

watch(rawText, (newText) => {
  if (newText.trim()) {
    recognizeAllInfo(newText)
  }
})

const recognizeAllInfo = (text: string) => {
  extractMeetingInfo(text)
  topics.value = extractTopics(text)
  decisions.value = extractDecisions(text)
  const speeches = parseSpeeches(text)
  attendees.value = extractAttendees(speeches)
}

const parseSpeeches = (text: string): Speech[] => {
  const lines = text.split('\n').filter(line => line.trim())
  const speeches: Speech[] = []
  let id = 1
  
  for (const line of lines) {
    const match = line.match(/^([^\s]+)\s*[:：]\s*(.+)$/)
    if (match) {
      speeches.push({
        id: `s${id++}`,
        speaker: match[1],
        content: match[2],
        timestamp: '',
        highlighted: false,
        merged: false
      })
    } else if (line.trim()) {
      speeches.push({
        id: `s${id++}`,
        speaker: '未知',
        content: line.trim(),
        timestamp: '',
        highlighted: false,
        merged: false
      })
    }
  }
  return speeches
}

const extractAttendees = (speeches: Speech[]): Attendee[] => {
  const speakerSet = new Set(speeches.map(s => s.speaker))
  return Array.from(speakerSet).map((name, index) => ({
    id: `${index + 1}`,
    name,
    role: name.includes('主持') ? '主持人' : ''
  }))
}

const extractMeetingInfo = (text: string) => {
  const dateMatch = text.match(/(\d{4})[\uFF0D\-](\d{1,2})[\uFF0D\-](\d{1,2})/) || 
                    text.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/)
  if (dateMatch) {
    date.value = `${dateMatch[1]}-${String(dateMatch[2]).padStart(2, '0')}-${String(dateMatch[3]).padStart(2, '0')}`
  }
  
  const timeMatch = text.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/)
  if (timeMatch) {
    time.value = `${String(timeMatch[1]).padStart(2, '0')}:${timeMatch[2]}`
  }
  
  const titleMatch = text.match(/(会议主题|会议名称|主题)[\uff1a:]?\s*([^\n]+)/)
  if (titleMatch) {
    title.value = titleMatch[2].trim()
  } else {
    const meetingMatch = text.match(/(.+会议)/)
    if (meetingMatch) {
      title.value = meetingMatch[1].trim()
    }
  }
}

const extractTopics = (text: string): string[] => {
  const topics: string[] = []
  
  const topicPatterns = [
    /讨论议题[\uff1a:]?\s*([^\n]+)/,
    /会议议程[\uff1a:]?\s*([^\n]+)/,
    /议题[\uff1a:]?\s*([^\n]+)/,
    /议程[\uff1a:]?\s*([^\n]+)/
  ]
  
  for (const pattern of topicPatterns) {
    const match = text.match(pattern)
    if (match) {
      const topicStr = match[1].trim()
      const items = topicStr.split(/[、,，；;]/).map(t => t.trim()).filter(t => t)
      topics.push(...items)
    }
  }
  
  return [...new Set(topics)]
}

const extractDecisions = (text: string): string[] => {
  const decisions: string[] = []
  
  const decisionPatterns = [
    /决定[\uff1a:]?\s*([^\n]+)/,
    /决议[\uff1a:]?\s*([^\n]+)/,
    /达成一致[\uff1a:]?\s*([^\n]+)/,
    /同意[\uff1a:]?\s*([^\n]+)/,
    /采用[\uff1a:]?\s*([^\n]+)/
  ]
  
  for (const pattern of decisionPatterns) {
    const match = text.match(pattern)
    if (match) {
      const decisionStr = match[1].trim()
      const items = decisionStr.split(/[。，,；;]/).map(d => d.trim()).filter(d => d && d.length > 3)
      decisions.push(...items)
    }
  }
  
  return [...new Set(decisions)]
}

const handleImport = () => {
  if (!rawText.value.trim()) {
    alert('请输入会议内容')
    return
  }
  
  const speeches = parseSpeeches(rawText.value)
  const attendees = extractAttendees(speeches)
  const topics = extractTopics(rawText.value)
  const decisions = extractDecisions(rawText.value)
  
  emit('import', {
    speeches,
    attendees,
    title: title.value || '未命名会议',
    date: date.value,
    time: time.value,
    topics,
    decisions
  })
}

const removeTopic = (index: number) => {
  topics.value.splice(index, 1)
}

const removeDecision = (index: number) => {
  decisions.value.splice(index, 1)
}

const updateTopic = (index: number, value: string) => {
  topics.value[index] = value
}

const updateDecision = (index: number, value: string) => {
  decisions.value[index] = value
}

const loadExample = () => {
  rawText.value = `会议主题: 项目周例会
会议时间: 2024年1月15日 10:00
讨论议题: 项目进度汇报、技术方案讨论、问题与风险

张三: 大家好，今天我们来讨论项目的进展情况。首先请李四汇报技术开发进度。
李四: 目前前端模块已完成60%，后端API完成了80%。数据库设计已经定稿。
李四: 下一周计划完成剩余的API开发，并开始联调测试。
王五: 用户反馈的几个重要需求已经整理完毕，需要技术团队评估实现难度。
赵六: UI设计稿已经更新，主要调整了首页布局和交互细节。
张三: 好的，大家汇报得很清楚。现在我们讨论一下新功能的技术方案。
李四: 关于新功能，我们考虑了两种方案：单体架构和微服务架构。
李四: 微服务架构更适合未来扩展，但初期开发成本较高。单体架构开发速度快，但后期维护难度大。
王五: 从产品角度考虑，我们希望能够快速上线，同时也要考虑未来的扩展性。
张三: 综合考虑，我们决定采用微服务架构方案，虽然初期投入大一些，但对长期发展更有利。
张三: 接下来讨论一下当前项目存在的问题和风险。
钱七: 目前测试用例覆盖率只有50%，需要增加到80%以上才能保证质量。
李四: 技术方面，第三方API的稳定性还需要进一步验证。
张三: 好的，今天的会议就到这里。下周继续推进各项工作。`
  recognizeAllInfo(rawText.value)
}
</script>

<template>
  <div class="max-w-3xl mx-auto">
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 mb-2">文件导入</h2>
      <p class="text-gray-500">导入录音转写文本或会议记录文件，系统会自动识别会议信息</p>
    </div>

    <div class="grid gap-6">
      <div class="bg-white rounded-lg shadow-sm p-6">
        <div class="flex gap-4 mb-6">
          <button
            @click="importMethod = 'text'"
            :class="[
              'flex-1 py-3 px-4 rounded-lg border-2 font-medium transition-colors',
              importMethod === 'text'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300 text-gray-600'
            ]"
          >
            <div class="flex items-center justify-center gap-2">
              <FileText class="w-5 h-5" />
              <span>直接输入文本</span>
            </div>
          </button>
          <button
            @click="importMethod = 'file'"
            :class="[
              'flex-1 py-3 px-4 rounded-lg border-2 font-medium transition-colors',
              importMethod === 'file'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300 text-gray-600'
            ]"
          >
            <div class="flex items-center justify-center gap-2">
              <File class="w-5 h-5" />
              <span>上传文件</span>
            </div>
          </button>
          <button
            @click="importMethod = 'batch'"
            :class="[
              'flex-1 py-3 px-4 rounded-lg border-2 font-medium transition-colors',
              importMethod === 'batch'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300 text-gray-600'
            ]"
          >
            <div class="flex items-center justify-center gap-2">
              <FolderOpen class="w-5 h-5" />
              <span>批量导入</span>
            </div>
          </button>
        </div>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">会议主题</label>
            <input
              v-model="title"
              type="text"
              placeholder="请输入会议主题（系统会自动识别）"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">会议日期</label>
              <input
                v-model="date"
                type="date"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">会议时间</label>
              <input
                v-model="time"
                type="time"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">会议内容</label>
            <div v-if="importMethod === 'file'" class="relative">
              <input
                type="file"
                accept=".txt,.md"
                @change="handleFileUpload"
                class="hidden"
                id="file-upload"
              />
              <label
                for="file-upload"
                class="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 hover:border-blue-500 transition-colors"
              >
                <Mic class="w-10 h-10 text-gray-400 mb-2" />
                <span class="text-sm text-gray-600">点击或拖拽上传文件</span>
                <span class="text-xs text-gray-400">支持 .txt, .md 格式</span>
              </label>
              <p v-if="fileName" class="mt-2 text-sm text-gray-500">{{ fileName }}</p>
            </div>
            <textarea
              v-else
              v-model="rawText"
              rows="10"
              placeholder="请输入会议记录内容，格式为：发言者: 发言内容

系统会自动识别：
- 会议主题（会议主题/会议名称/主题）
- 会议时间（YYYY-MM-DD HH:MM 或 YYYY年MM月DD日 HH:MM）
- 讨论议题（讨论议题/会议议程/议题）
- 决议事项（决定/决议/同意/采用）"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
            ></textarea>
          </div>

          <div class="flex gap-3">
            <button
              @click="loadExample"
              class="px-4 py-2 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              加载示例数据
            </button>
            <button
              @click="handleImport"
              class="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Upload class="w-5 h-5" />
              <span>开始处理</span>
            </button>
          </div>
        </div>
      </div>

      <div v-if="hasRecognition" class="bg-white rounded-lg shadow-sm p-6">
        <h3 class="font-medium text-gray-700 mb-4 flex items-center gap-2">
          <Edit3 class="w-5 h-5 text-blue-500" />
          <span>识别结果预览（可编辑）</span>
        </h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <FileText class="w-4 h-4" />
              <span>会议主题</span>
            </div>
            <p class="font-medium text-gray-800">{{ title || '未识别' }}</p>
          </div>

          <div class="p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <Calendar class="w-4 h-4" />
              <span>会议日期</span>
            </div>
            <p class="font-medium text-gray-800">{{ date }}</p>
          </div>

          <div class="p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <Clock class="w-4 h-4" />
              <span>会议时间</span>
            </div>
            <p class="font-medium text-gray-800">{{ time }}</p>
          </div>

          <div class="p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <Users class="w-4 h-4" />
              <span>参会人员</span>
            </div>
            <div class="flex flex-wrap gap-1">
              <span
                v-for="attendee in attendees"
                :key="attendee.id"
                class="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded"
              >
                {{ attendee.name }}
                <span v-if="attendee.role" class="text-blue-500">({{ attendee.role }})</span>
              </span>
              <span v-if="attendees.length === 0" class="text-gray-400 text-sm">未识别</span>
            </div>
          </div>
        </div>

        <div v-if="topics.length > 0" class="mt-4">
          <div class="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <Hash class="w-4 h-4" />
            <span>讨论议题</span>
          </div>
          <div class="space-y-2">
            <div
              v-for="(topic, index) in topics"
              :key="index"
              class="flex items-center gap-2 p-2 bg-blue-50 rounded-lg"
            >
              <input
                :value="topic"
                @input="updateTopic(index, ($event.target as HTMLInputElement).value)"
                type="text"
                class="flex-1 px-2 py-1 text-sm border border-transparent bg-transparent focus:border-blue-300 focus:bg-white rounded outline-none"
              />
              <button
                @click="removeTopic(index)"
                class="p-1 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 class="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        <div v-if="decisions.length > 0" class="mt-4">
          <div class="flex items-center gap-2 text-sm text-gray-500 mb-2">
            <CheckCircle class="w-4 h-4" />
            <span>决议事项</span>
          </div>
          <div class="space-y-2">
            <div
              v-for="(decision, index) in decisions"
              :key="index"
              class="flex items-center gap-2 p-2 bg-green-50 rounded-lg"
            >
              <input
                :value="decision"
                @input="updateDecision(index, ($event.target as HTMLInputElement).value)"
                type="text"
                class="flex-1 px-2 py-1 text-sm border border-transparent bg-transparent focus:border-green-300 focus:bg-white rounded outline-none"
              />
              <button
                @click="removeDecision(index)"
                class="p-1 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 class="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="importMethod === 'batch'" class="bg-white rounded-lg shadow-sm p-6">
        <h3 class="font-medium text-gray-700 mb-4">批量导入会议记录</h3>
        <input
          type="file"
          accept=".txt,.md"
          multiple
          @change="handleBatchFileUpload"
          class="hidden"
          id="batch-file-upload"
        />
        <label
          for="batch-file-upload"
          class="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 hover:border-blue-500 transition-colors"
        >
          <FolderOpen class="w-10 h-10 text-gray-400 mb-2" />
          <span class="text-sm text-gray-600">点击或拖拽上传多个会议记录文件</span>
          <span class="text-xs text-gray-400">支持 .txt, .md 格式，可多选</span>
        </label>
      </div>
    </div>

    <div v-if="showBatchPreview" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[80vh] overflow-hidden">
        <div class="flex items-center justify-between px-6 py-4 border-b">
          <h3 class="text-lg font-medium text-gray-800">批量导入预览</h3>
          <button
            @click="showBatchPreview = false"
            class="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X class="w-5 h-5 text-gray-500" />
          </button>
        </div>
        
        <div class="px-6 py-4 border-b flex items-center justify-between bg-gray-50">
          <span class="text-sm text-gray-600">共 {{ batchMeetings.length }} 个会议记录</span>
          <button
            @click="confirmAllBatch"
            class="px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            全选确认
          </button>
        </div>
        
        <div class="overflow-y-auto max-h-[50vh] p-4">
          <div class="space-y-3">
            <div
              v-for="(meeting, index) in batchMeetings"
              :key="index"
              :class="[
                'p-4 border-2 rounded-lg transition-colors',
                meeting.confirmed
                  ? 'border-green-400 bg-green-50'
                  : 'border-gray-200 hover:border-gray-300'
              ]"
            >
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <div class="flex items-center gap-2 mb-2">
                    <span
                      @click="toggleBatchConfirm(index)"
                      :class="[
                        'w-5 h-5 rounded-full border-2 flex items-center justify-center cursor-pointer transition-colors',
                        meeting.confirmed
                          ? 'bg-green-500 border-green-500'
                          : 'border-gray-300'
                      ]"
                    >
                      <Check v-if="meeting.confirmed" class="w-3 h-3 text-white" />
                    </span>
                    <h4 class="font-medium text-gray-800">{{ meeting.title }}</h4>
                  </div>
                  <div class="grid grid-cols-2 gap-2 text-sm text-gray-600">
                    <div class="flex items-center gap-1">
                      <Calendar class="w-4 h-4" />
                      <span>{{ meeting.date }}</span>
                    </div>
                    <div class="flex items-center gap-1">
                      <Clock class="w-4 h-4" />
                      <span>{{ meeting.time }}</span>
                    </div>
                  </div>
                  <div v-if="meeting.topics.length > 0" class="mt-2">
                    <div class="text-xs text-gray-500 mb-1">议题</div>
                    <div class="flex flex-wrap gap-1">
                      <span
                        v-for="(topic, ti) in meeting.topics.slice(0, 3)"
                        :key="ti"
                        class="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded"
                      >
                        {{ topic }}
                      </span>
                      <span v-if="meeting.topics.length > 3" class="text-xs text-gray-500">
                        +{{ meeting.topics.length - 3 }}
                      </span>
                    </div>
                  </div>
                  <div v-if="meeting.decisions.length > 0" class="mt-2">
                    <div class="text-xs text-gray-500 mb-1">决议</div>
                    <div class="flex flex-wrap gap-1">
                      <span
                        v-for="(decision, di) in meeting.decisions.slice(0, 3)"
                        :key="di"
                        class="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded"
                      >
                        {{ decision }}
                      </span>
                      <span v-if="meeting.decisions.length > 3" class="text-xs text-gray-500">
                        +{{ meeting.decisions.length - 3 }}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  @click="processBatchMeeting(meeting)"
                  :disabled="!meeting.confirmed"
                  :class="[
                    'flex items-center gap-1 px-3 py-2 rounded-lg font-medium transition-colors flex-shrink-0',
                    meeting.confirmed
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                  ]"
                >
                  <ChevronRight class="w-4 h-4" />
                  <span>处理</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
