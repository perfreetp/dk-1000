<script setup lang="ts">
import { ref, computed } from 'vue'
import { Upload, Highlighter, FileEdit, ListTodo, Archive } from 'lucide-vue-next'
import FileImport from '@/components/FileImport.vue'
import ContentAnnotate from '@/components/ContentAnnotate.vue'
import MinutesEdit from '@/components/MinutesEdit.vue'
import TodoAssign from '@/components/TodoAssign.vue'
import ExportArchive from '@/components/ExportArchive.vue'
import type { StepType, Speech, Attendee, Topic, Decision, TodoItem } from '@/types'

const currentStep = ref<StepType>('import')
const meetingData = ref({
  title: '',
  date: '',
  time: '',
  attendees: [] as Attendee[],
  speeches: [] as Speech[],
  topics: [] as Topic[],
  decisions: [] as Decision[],
  minutes: '',
  todos: [] as TodoItem[]
})

const steps = [
  { id: 'import' as StepType, label: '文件导入', icon: Upload },
  { id: 'annotate' as StepType, label: '内容标注', icon: Highlighter },
  { id: 'edit' as StepType, label: '纪要编辑', icon: FileEdit },
  { id: 'todo' as StepType, label: '待办分派', icon: ListTodo },
  { id: 'export' as StepType, label: '导出归档', icon: Archive },
]

const currentStepIndex = computed(() => steps.findIndex(s => s.id === currentStep.value))

const handleImport = (data: { speeches: Speech[], attendees: Attendee[], title: string, date: string, time: string, topics?: string[], decisions?: string[] }) => {
  const parsedTopics: Topic[] = (data.topics || []).map((title, index) => ({
    id: `t${Date.now()}-${index}`,
    title,
    description: ''
  }))
  
  const parsedDecisions: Decision[] = (data.decisions || []).map((content, index) => ({
    id: `d${Date.now()}-${index}`,
    content,
    topicId: parsedTopics[0]?.id || ''
  }))
  
  meetingData.value = {
    ...meetingData.value,
    speeches: data.speeches,
    attendees: data.attendees,
    title: data.title,
    date: data.date,
    time: data.time,
    topics: parsedTopics,
    decisions: parsedDecisions
  }
  currentStep.value = 'annotate'
}

const handleAnnotate = (data: { speeches: Speech[], attendees: Attendee[], topics: Topic[], decisions: Decision[], title: string, date: string, time: string }) => {
  meetingData.value = {
    ...meetingData.value,
    speeches: data.speeches,
    attendees: data.attendees,
    topics: data.topics,
    decisions: data.decisions,
    title: data.title,
    date: data.date,
    time: data.time
  }
  currentStep.value = 'edit'
}

const handleEdit = (data: { minutes: string }) => {
  meetingData.value = {
    ...meetingData.value,
    minutes: data.minutes
  }
  currentStep.value = 'todo'
}

const handleTodo = (todos: TodoItem[]) => {
  meetingData.value = {
    ...meetingData.value,
    todos
  }
  currentStep.value = 'export'
}

const handleFinish = () => {
  currentStep.value = 'import'
  meetingData.value = {
    title: '',
    date: '',
    time: '',
    attendees: [],
    speeches: [],
    topics: [],
    decisions: [],
    minutes: '',
    todos: []
  }
}

const goToStep = (step: StepType) => {
  if (steps.findIndex(s => s.id === step) <= currentStepIndex.value) {
    currentStep.value = step
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-100">
    <header class="bg-white shadow-sm">
      <div class="max-w-7xl mx-auto px-4 py-4">
        <h1 class="text-xl font-bold text-gray-800">会议纪要自动化工具</h1>
      </div>
    </header>

    <nav class="bg-white border-b">
      <div class="max-w-7xl mx-auto px-4">
        <div class="flex items-center">
          <div
            v-for="(step, index) in steps"
            :key="step.id"
            class="flex items-center"
          >
            <button
              @click="goToStep(step.id)"
              :class="[
                'flex items-center gap-2 px-4 py-4 text-sm font-medium transition-colors relative',
                currentStep === step.id
                  ? 'text-blue-600'
                  : index <= currentStepIndex
                    ? 'text-gray-600 hover:text-gray-800'
                    : 'text-gray-400 cursor-not-allowed'
              ]"
            >
              <component :is="step.icon" class="w-5 h-5" />
              <span class="hidden sm:inline">{{ step.label }}</span>
              <span
                v-if="currentStep === step.id"
                class="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"
              ></span>
            </button>
            <div
              v-if="index < steps.length - 1"
              :class="[
                'w-8 h-px mx-2',
                index < currentStepIndex ? 'bg-blue-400' : 'bg-gray-200'
              ]"
            ></div>
          </div>
        </div>
      </div>
    </nav>

    <main class="max-w-7xl mx-auto px-4 py-8">
      <div :class="['transition-opacity duration-300', currentStep === 'import' ? 'opacity-100' : 'opacity-0 pointer-events-none']">
        <FileImport
          v-if="currentStep === 'import'"
          @import="handleImport"
        />
      </div>

      <ContentAnnotate
        v-if="currentStep === 'annotate'"
        :speeches="meetingData.speeches"
        :attendees="meetingData.attendees"
        :title="meetingData.title"
        :date="meetingData.date"
        :time="meetingData.time"
        :initial-topics="meetingData.topics"
        :initial-decisions="meetingData.decisions"
        @next="handleAnnotate"
      />

      <MinutesEdit
        v-if="currentStep === 'edit'"
        :speeches="meetingData.speeches"
        :attendees="meetingData.attendees"
        :topics="meetingData.topics"
        :decisions="meetingData.decisions"
        :title="meetingData.title"
        :date="meetingData.date"
        :time="meetingData.time"
        @next="handleEdit"
      />

      <TodoAssign
        v-if="currentStep === 'todo'"
        :attendees="meetingData.attendees"
        :minutes="meetingData.minutes"
        @next="handleTodo"
      />

      <ExportArchive
        v-if="currentStep === 'export'"
        :title="meetingData.title"
        :date="meetingData.date"
        :time="meetingData.time"
        :attendees="meetingData.attendees"
        :topics="meetingData.topics"
        :decisions="meetingData.decisions"
        :todos="meetingData.todos"
        :minutes="meetingData.minutes"
        @finish="handleFinish"
      />
    </main>

    <footer class="bg-white border-t mt-auto">
      <div class="max-w-7xl mx-auto px-4 py-4 text-center text-sm text-gray-500">
        会议纪要自动化工具 - 行政办公效率助手
      </div>
    </footer>
  </div>
</template>
