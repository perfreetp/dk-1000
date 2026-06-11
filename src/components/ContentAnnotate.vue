<script setup lang="ts">
import { ref, computed } from 'vue'
import { Highlighter, Merge, Users, Calendar, Hash, CheckCircle, Undo2, Edit3, Save } from 'lucide-vue-next'
import type { Speech, Attendee, Topic, Decision } from '@/types'

const props = defineProps<{
  speeches: Speech[]
  attendees: Attendee[]
  title: string
  date: string
  time: string
  initialTopics?: Topic[]
  initialDecisions?: Decision[]
}>()

const emit = defineEmits<{
  (e: 'next', data: {
    speeches: Speech[]
    attendees: Attendee[]
    topics: Topic[]
    decisions: Decision[]
    title: string
    date: string
    time: string
  }): void
}>()

const topics = ref<Topic[]>(props.initialTopics || [])
const decisions = ref<Decision[]>(props.initialDecisions || [])
const newTopicTitle = ref('')
const newTopicDesc = ref('')
const newDecision = ref('')
const selectedTopicId = ref('')
const mergedGroups = ref<Map<string, Speech[]>>(new Map())

const editingTopicId = ref<string | null>(null)
const editingTopicTitle = ref('')
const editingTopicDesc = ref('')
const editingDecisionId = ref<string | null>(null)
const editingDecisionContent = ref('')

const startEditTopic = (topic: Topic) => {
  editingTopicId.value = topic.id
  editingTopicTitle.value = topic.title
  editingTopicDesc.value = topic.description || ''
}

const saveTopicEdit = () => {
  const topic = topics.value.find(t => t.id === editingTopicId.value)
  if (topic) {
    topic.title = editingTopicTitle.value
    topic.description = editingTopicDesc.value
  }
  editingTopicId.value = null
}

const cancelTopicEdit = () => {
  editingTopicId.value = null
}

const startEditDecision = (decision: Decision) => {
  editingDecisionId.value = decision.id
  editingDecisionContent.value = decision.content
}

const saveDecisionEdit = () => {
  const decision = decisions.value.find(d => d.id === editingDecisionId.value)
  if (decision) {
    decision.content = editingDecisionContent.value
  }
  editingDecisionId.value = null
}

const cancelDecisionEdit = () => {
  editingDecisionId.value = null
}

const highlightedSpeeches = computed(() => props.speeches.filter(s => s.highlighted && !s.merged))

const mergedSpeeches = computed(() => {
  const result: (Speech | { id: string; speaker: string; content: string; merged: true; mergeGroup: string; highlighted: boolean })[] = []
  const processedGroups = new Set<string>()
  
  props.speeches.forEach(speech => {
    if (speech.merged && speech.mergeGroup && !processedGroups.has(speech.mergeGroup)) {
      const groupSpeeches = props.speeches.filter(s => s.mergeGroup === speech.mergeGroup)
      const mergedContent = groupSpeeches.map(s => s.content).join(' ')
      const firstSpeaker = groupSpeeches[0]?.speaker || '未知'
      const isHighlighted = groupSpeeches.some(s => s.highlighted)
      
      result.push({
        id: speech.mergeGroup,
        speaker: firstSpeaker,
        content: mergedContent,
        merged: true,
        mergeGroup: speech.mergeGroup,
        highlighted: isHighlighted
      })
      
      processedGroups.add(speech.mergeGroup)
    } else if (!speech.merged) {
      result.push(speech)
    }
  })
  
  return result
})

const handleHighlight = (speechId: string) => {
  const speech = props.speeches.find(s => s.id === speechId)
  if (speech) {
    speech.highlighted = !speech.highlighted
  }
  
  const mergedSpeech = mergedSpeeches.value.find(s => 'mergeGroup' in s && s.mergeGroup === speechId)
  if (mergedSpeech && 'mergeGroup' in mergedSpeech) {
    props.speeches
      .filter(s => s.mergeGroup === mergedSpeech.mergeGroup)
      .forEach(s => {
        s.highlighted = !s.highlighted
      })
  }
}

const mergeSpeeches = () => {
  const selected = props.speeches.filter(s => s.highlighted && !s.merged)
  if (selected.length < 2) {
    alert('请至少选择两条发言进行合并')
    return
  }
  
  const groupId = `group-${Date.now()}`
  selected.forEach(s => {
    s.merged = true
    s.mergeGroup = groupId
    s.highlighted = false
  })
  
  mergedGroups.value.set(groupId, selected)
}

const unmergeSpeeches = (mergeGroup: string) => {
  props.speeches
    .filter(s => s.mergeGroup === mergeGroup)
    .forEach(s => {
      s.merged = false
      s.mergeGroup = undefined
    })
  mergedGroups.value.delete(mergeGroup)
}

const addTopic = () => {
  if (!newTopicTitle.value.trim()) return
  topics.value.push({
    id: `t${Date.now()}`,
    title: newTopicTitle.value,
    description: newTopicDesc.value
  })
  newTopicTitle.value = ''
  newTopicDesc.value = ''
}

const addDecision = () => {
  if (!newDecision.value.trim() || !selectedTopicId.value) return
  decisions.value.push({
    id: `d${Date.now()}`,
    content: newDecision.value,
    topicId: selectedTopicId.value
  })
  newDecision.value = ''
}

const removeTopic = (topicId: string) => {
  topics.value = topics.value.filter(t => t.id !== topicId)
  decisions.value = decisions.value.filter(d => d.topicId !== topicId)
  if (selectedTopicId.value === topicId) {
    selectedTopicId.value = ''
  }
}

const removeDecision = (decisionId: string) => {
  decisions.value = decisions.value.filter(d => d.id !== decisionId)
}

const handleNext = () => {
  emit('next', {
    speeches: props.speeches,
    attendees: props.attendees,
    topics: topics.value,
    decisions: decisions.value,
    title: props.title,
    date: props.date,
    time: props.time
  })
}
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="lg:col-span-2">
      <div class="mb-6">
        <h2 class="text-xl font-bold text-gray-800 mb-2">内容标注</h2>
        <p class="text-gray-500">识别参会人、时间、议题和决定事项，手动高亮重点内容</p>
      </div>

      <div class="bg-white rounded-lg shadow-sm p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-medium text-gray-700">会议发言</h3>
          <button
            @click="mergeSpeeches"
            :disabled="highlightedSpeeches.length < 2"
            class="flex items-center gap-2 px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Merge class="w-4 h-4" />
            <span>合并选中发言</span>
          </button>
        </div>

        <div class="space-y-3 max-h-96 overflow-y-auto">
          <div
            v-for="speech in mergedSpeeches"
            :key="speech.id"
            :class="[
              'p-4 rounded-lg border-2 transition-colors cursor-pointer relative',
              speech.highlighted
                ? 'border-yellow-400 bg-yellow-50'
                : 'border-gray-100 hover:border-gray-200 bg-gray-50'
            ]"
            @click="handleHighlight(speech.id)"
          >
            <div v-if="speech.merged" class="absolute top-2 right-2 flex items-center gap-1">
              <span class="text-xs text-gray-400">已合并</span>
              <button
                @click.stop="unmergeSpeeches(speech.mergeGroup!)"
                class="p-1 text-gray-400 hover:text-blue-500 transition-colors"
                title="取消合并"
              >
                <Undo2 class="w-3 h-3" />
              </button>
            </div>
            
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-2">
                <span class="font-medium text-gray-800">{{ speech.speaker }}</span>
                <span v-if="!speech.merged && (speech as Speech).timestamp" class="text-xs text-gray-400">
                  {{ (speech as Speech).timestamp }}
                </span>
                <span v-if="speech.merged" class="text-xs text-blue-500">
                  (合并发言)
                </span>
              </div>
              <Highlighter
                :class="[
                  'w-5 h-5 transition-colors',
                  speech.highlighted ? 'text-yellow-500' : 'text-gray-300'
                ]"
              />
            </div>
            <p class="mt-2 text-gray-600">{{ speech.content }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="space-y-6">
      <div class="bg-white rounded-lg shadow-sm p-6">
        <h3 class="font-medium text-gray-700 mb-4 flex items-center gap-2">
          <Hash class="w-5 h-5 text-blue-500" />
          <span>会议议题</span>
        </h3>

        <div class="space-y-3">
          <div
            v-for="topic in topics"
            :key="topic.id"
            class="p-3 bg-gray-50 rounded-lg"
          >
            <template v-if="editingTopicId === topic.id">
              <input
                v-model="editingTopicTitle"
                type="text"
                class="w-full px-2 py-1 text-sm border border-blue-300 rounded mb-1 focus:outline-none"
              />
              <input
                v-model="editingTopicDesc"
                type="text"
                placeholder="议题描述（可选）"
                class="w-full px-2 py-1 text-sm border border-blue-300 rounded mb-2 focus:outline-none"
              />
              <div class="flex justify-end gap-2">
                <button
                  @click="saveTopicEdit"
                  class="p-1 text-green-600 hover:text-green-700"
                  title="保存"
                >
                  <Save class="w-4 h-4" />
                </button>
                <button
                  @click="cancelTopicEdit"
                  class="p-1 text-gray-500 hover:text-gray-600"
                  title="取消"
                >
                  ×
                </button>
              </div>
            </template>
            <template v-else>
              <div class="flex items-center justify-between">
                <div>
                  <p class="font-medium text-gray-800">{{ topic.title }}</p>
                  <p v-if="topic.description" class="text-sm text-gray-500">{{ topic.description }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    @click="startEditTopic(topic)"
                    class="p-1 text-blue-500 hover:text-blue-600"
                    title="编辑"
                  >
                    <Edit3 class="w-4 h-4" />
                  </button>
                  <button
                    @click="removeTopic(topic.id)"
                    class="text-red-500 hover:text-red-600"
                  >
                    ×
                  </button>
                </div>
              </div>
            </template>
          </div>

          <div v-if="topics.length === 0" class="text-center py-8 text-gray-400">
            暂无议题
          </div>
        </div>

        <div class="mt-4 space-y-2">
          <input
            v-model="newTopicTitle"
            type="text"
            placeholder="议题名称"
            class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
          <input
            v-model="newTopicDesc"
            type="text"
            placeholder="议题描述（可选）"
            class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
          <button
            @click="addTopic"
            class="w-full py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            添加议题
          </button>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-sm p-6">
        <h3 class="font-medium text-gray-700 mb-4 flex items-center gap-2">
          <CheckCircle class="w-5 h-5 text-green-500" />
          <span>决议事项</span>
        </h3>

        <div class="space-y-3">
          <div
            v-for="decision in decisions"
            :key="decision.id"
            class="p-3 bg-green-50 rounded-lg"
          >
            <template v-if="editingDecisionId === decision.id">
              <input
                v-model="editingDecisionContent"
                type="text"
                class="w-full px-2 py-1 text-sm border border-green-300 rounded mb-2 focus:outline-none"
              />
              <div class="flex justify-end gap-2">
                <button
                  @click="saveDecisionEdit"
                  class="p-1 text-green-600 hover:text-green-700"
                  title="保存"
                >
                  <Save class="w-4 h-4" />
                </button>
                <button
                  @click="cancelDecisionEdit"
                  class="p-1 text-gray-500 hover:text-gray-600"
                  title="取消"
                >
                  ×
                </button>
              </div>
            </template>
            <template v-else>
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-gray-800">{{ decision.content }}</p>
                  <p class="text-xs text-gray-500">
                    {{ topics.find(t => t.id === decision.topicId)?.title || '未分类' }}
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    @click="startEditDecision(decision)"
                    class="p-1 text-blue-500 hover:text-blue-600"
                    title="编辑"
                  >
                    <Edit3 class="w-4 h-4" />
                  </button>
                  <button
                    @click="removeDecision(decision.id)"
                    class="text-red-500 hover:text-red-600"
                  >
                    ×
                  </button>
                </div>
              </div>
            </template>
          </div>

          <div v-if="decisions.length === 0" class="text-center py-8 text-gray-400">
            暂无决议
          </div>
        </div>

        <div class="mt-4 space-y-2">
          <select
            v-model="selectedTopicId"
            class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          >
            <option value="">选择议题</option>
            <option v-for="topic in topics" :key="topic.id" :value="topic.id">
              {{ topic.title }}
            </option>
          </select>
          <input
            v-model="newDecision"
            type="text"
            placeholder="决议内容"
            class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
          <button
            @click="addDecision"
            class="w-full py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            添加决议
          </button>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-sm p-6">
        <h3 class="font-medium text-gray-700 mb-4 flex items-center gap-2">
          <Users class="w-5 h-5 text-purple-500" />
          <span>参会人员</span>
        </h3>
        <div class="space-y-2">
          <div
            v-for="attendee in attendees"
            :key="attendee.id"
            class="flex items-center justify-between p-2 bg-gray-50 rounded"
          >
            <span class="text-gray-700">{{ attendee.name }}</span>
            <span class="text-xs text-gray-500">{{ attendee.role || '参会者' }}</span>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-sm p-6">
        <h3 class="font-medium text-gray-700 mb-4 flex items-center gap-2">
          <Calendar class="w-5 h-5 text-orange-500" />
          <span>会议信息</span>
        </h3>
        <div class="space-y-2 text-sm">
          <div class="flex justify-between">
            <span class="text-gray-500">主题</span>
            <span class="text-gray-800">{{ title }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-500">日期</span>
            <span class="text-gray-800">{{ date }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-gray-500">时间</span>
            <span class="text-gray-800">{{ time }}</span>
          </div>
        </div>
      </div>

      <button
        @click="handleNext"
        class="w-full py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        生成纪要初稿
      </button>
    </div>
  </div>
</template>
