<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { Edit3, Eye, Sparkles } from 'lucide-vue-next'
import type { Speech, Attendee, Topic, Decision } from '@/types'

const props = defineProps<{
  speeches: Speech[]
  attendees: Attendee[]
  topics: Topic[]
  decisions: Decision[]
  title: string
  date: string
  time: string
}>()

const emit = defineEmits<{
  (e: 'next', data: {
    minutes: string
    highlightedContent: string
  }): void
}>()

const viewMode = ref<'preview' | 'edit'>('preview')
const minutes = ref('')
const hasManualEdit = ref(false)

watch(minutes, (newVal, oldVal) => {
  if (newVal !== oldVal && oldVal) {
    hasManualEdit.value = true
  }
})

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

const getMergedSpeeches = () => {
  const result: { speaker: string; content: string; highlighted: boolean }[] = []
  const processedGroups = new Set<string>()
  
  props.speeches.forEach(speech => {
    if (speech.merged && speech.mergeGroup && !processedGroups.has(speech.mergeGroup)) {
      const groupSpeeches = props.speeches.filter(s => s.mergeGroup === speech.mergeGroup)
      const mergedContent = groupSpeeches.map(s => s.content).join(' ')
      const firstSpeaker = groupSpeeches[0]?.speaker || '未知'
      const anyHighlighted = groupSpeeches.some(s => s.highlighted)
      
      result.push({
        speaker: firstSpeaker,
        content: mergedContent,
        highlighted: anyHighlighted
      })
      
      processedGroups.add(speech.mergeGroup)
    } else if (!speech.merged) {
      result.push({
        speaker: speech.speaker,
        content: speech.content,
        highlighted: speech.highlighted
      })
    }
  })
  
  return result
}

const handleRegenerate = () => {
  if (hasManualEdit.value) {
    const confirm = window.confirm('重新生成纪要将会覆盖您已编辑的内容，确定要继续吗？')
    if (!confirm) return
  }
  autoGenerateMinutes()
}

const autoGenerateMinutes = () => {
  
  const mergedSpeeches = getMergedSpeeches()
  
  let content = `# ${props.title}会议纪要

## 会议信息
- **会议主题**: ${props.title}
- **时间**: ${formatDate(props.date)} ${props.time}
- **主持人**: ${props.attendees.find(a => a.role === '主持人')?.name || props.attendees[0]?.name || '未指定'}

## 参会人员
${props.attendees.map(a => `- ${a.name} (${a.role || '参会者'})`).join('\n')}

`

  if (props.topics.length > 0) {
    content += `## 会议议程\n\n`
    props.topics.forEach((topic, index) => {
      content += `### ${index + 1}. ${topic.title}\n`
      if (topic.description) {
        content += `${topic.description}\n`
      }
      
      const topicDecisions = props.decisions.filter(d => d.topicId === topic.id)
      if (topicDecisions.length > 0) {
        content += `\n**相关决议**:\n${topicDecisions.map(d => `- ${d.content}`).join('\n')}\n`
      }
      content += '\n'
    })
  }

  if (mergedSpeeches.length > 0) {
    content += `## 会议内容\n`
    mergedSpeeches.forEach((speech, index) => {
      content += `${index + 1}. **${speech.speaker}**: ${speech.content}\n`
    })
    content += '\n'
  }

  if (props.decisions.length > 0) {
    content += `## 决议事项\n${props.decisions.map((d, i) => `${i + 1}. ${d.content}`).join('\n')}\n\n`
  }

  const highlightedSpeeches = mergedSpeeches.filter(s => s.highlighted)
  if (highlightedSpeeches.length > 0) {
    content += `## 重点内容\n${highlightedSpeeches.map(s => `- ${s.speaker}: ${s.content}`).join('\n')}\n\n`
  }

  content += `## 待办事项
| 事项 | 负责人 | 截止日期 | 优先级 |
|------|--------|----------|--------|
`

  minutes.value = content
}

const highlightedContent = computed(() => {
  const mergedSpeeches = getMergedSpeeches()
  return mergedSpeeches
    .filter(s => s.highlighted)
    .map(s => `${s.speaker}: ${s.content}`)
    .join('\n')
})

const handleNext = () => {
  emit('next', {
    minutes: minutes.value,
    highlightedContent: highlightedContent.value
  })
}

if (!minutes.value) {
  autoGenerateMinutes()
}
</script>

<template>
  <div class="max-w-4xl mx-auto">
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 mb-2">纪要编辑</h2>
      <p class="text-gray-500">编辑和完善会议纪要内容</p>
    </div>

    <div class="bg-white rounded-lg shadow-sm overflow-hidden">
      <div class="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
        <div class="flex items-center gap-2">
          <button
            @click="handleRegenerate"
            class="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <Sparkles class="w-4 h-4" />
            <span>重新生成</span>
          </button>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click="viewMode = 'edit'"
            :class="[
              'flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg transition-colors',
              viewMode === 'edit'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            ]"
          >
            <Edit3 class="w-4 h-4" />
            <span>编辑</span>
          </button>
          <button
            @click="viewMode = 'preview'"
            :class="[
              'flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg transition-colors',
              viewMode === 'preview'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            ]"
          >
            <Eye class="w-4 h-4" />
            <span>预览</span>
          </button>
        </div>
      </div>

      <div class="p-6">
        <textarea
          v-if="viewMode === 'edit'"
          v-model="minutes"
          rows="25"
          class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none font-mono text-sm"
        ></textarea>
        
        <div v-else class="prose prose-sm max-w-none">
          <div class="whitespace-pre-wrap text-gray-800 font-mono text-sm bg-gray-50 p-4 rounded-lg">
            {{ minutes }}
          </div>
        </div>
      </div>
    </div>

    <div class="mt-6 flex justify-end">
      <button
        @click="handleNext"
        class="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        提取待办事项
      </button>
    </div>
  </div>
</template>
