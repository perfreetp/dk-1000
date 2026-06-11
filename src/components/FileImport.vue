<script setup lang="ts">
import { ref } from 'vue'
import { Upload, FileText, Mic, File } from 'lucide-vue-next'
import type { Speech, Attendee } from '@/types'

const emit = defineEmits<{
  (e: 'import', data: { speeches: Speech[], attendees: Attendee[], title: string, date: string, time: string }): void
}>()

const importMethod = ref<'text' | 'file'>('text')
const rawText = ref('')
const title = ref('')
const date = ref(new Date().toISOString().split('T')[0])
const time = ref('10:00')
const fileName = ref('')

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    fileName.value = file.name
    const reader = new FileReader()
    reader.onload = (e) => {
      rawText.value = e.target?.result as string
    }
    reader.readAsText(file)
  }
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
    role: ''
  }))
}

const handleImport = () => {
  if (!rawText.value.trim()) {
    alert('请输入会议内容')
    return
  }
  
  const speeches = parseSpeeches(rawText.value)
  const attendees = extractAttendees(speeches)
  
  emit('import', {
    speeches,
    attendees,
    title: title.value || '未命名会议',
    date: date.value,
    time: time.value
  })
}

const loadExample = () => {
  rawText.value = `张三: 大家好，今天我们来讨论项目的进展情况。
李四: 目前前端模块已完成60%，后端API完成了80%。
李四: 下一周计划完成剩余的API开发。
王五: 用户反馈的几个重要需求已经整理完毕。
赵六: UI设计稿已经更新，调整了首页布局。
张三: 好的，现在讨论新功能的技术方案。
李四: 我们考虑了两种方案：单体架构和微服务架构。
张三: 综合考虑，我们决定采用微服务架构方案。`
  title.value = '项目周例会'
}
</script>

<template>
  <div class="max-w-3xl mx-auto">
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 mb-2">文件导入</h2>
      <p class="text-gray-500">导入录音转写文本或会议记录文件</p>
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
        </div>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">会议主题</label>
            <input
              v-model="title"
              type="text"
              placeholder="请输入会议主题"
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
              placeholder="请输入会议记录内容，格式为：发言者: 发言内容"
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
    </div>
  </div>
</template>
