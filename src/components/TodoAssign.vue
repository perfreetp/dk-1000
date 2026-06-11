<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus, Trash2, AlertCircle, CheckCircle2, Sparkles } from 'lucide-vue-next'
import type { TodoItem, Attendee } from '@/types'

const props = defineProps<{
  attendees: Attendee[]
  minutes: string
}>()

const emit = defineEmits<{
  (e: 'next', todos: TodoItem[]): void
}>()

const todos = ref<TodoItem[]>([])

const extractTodosFromMinutes = () => {
  const extracted: TodoItem[] = []
  const lines = props.minutes.split('\n')
  
  for (const line of lines) {
    let actionMatch = line.match(/([\u4e00-\u9fa5]{2,4})\s*(负责|执行|完成|跟进|牵头|负责落实)\s*([^。，,；;]+)/)
    
    if (!actionMatch) {
      actionMatch = line.match(/(需要|要|必须|应该|计划|决定|安排)\s+(.+?)([。，,；;]|$)/)
    }
    
    if (actionMatch) {
      let assignee = ''
      let content = ''
      let deadline = ''
      let priority: 'high' | 'medium' | 'low' = 'medium'
      
      if (actionMatch[1].length <= 4 && ['负责', '执行', '完成', '跟进', '牵头', '负责落实'].includes(actionMatch[2])) {
        assignee = actionMatch[1]
        content = actionMatch[3].trim()
      } else {
        content = actionMatch[2].trim()
        
        for (const attendee of props.attendees) {
          if (line.includes(attendee.name)) {
            assignee = attendee.name
            break
          }
        }
      }
      
      if (content && content.length > 3) {
        const deadlineMatch = line.match(/(\d{4})[\uFF0D\-](\d{1,2})[\uFF0D\-](\d{1,2})/) ||
                              line.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/)
        if (deadlineMatch) {
          deadline = `${deadlineMatch[1]}-${String(deadlineMatch[2]).padStart(2, '0')}-${String(deadlineMatch[3]).padStart(2, '0')}`
        }
        
        if (line.includes('优先级高') || line.includes('紧急') || line.includes('立即') || line.includes('尽快') || line.includes('高优先')) {
          priority = 'high'
        } else if (line.includes('优先级低') || line.includes('稍后') || line.includes('后续') || line.includes('低优先')) {
          priority = 'low'
        }
        
        extracted.push({
          id: `todo${Date.now()}-${extracted.length}`,
          content,
          assignee,
          deadline,
          priority,
          completed: false
        })
      }
    }
  }
  
  return extracted.length > 0 ? extracted : []
}

const addTodo = () => {
  todos.value.push({
    id: `todo${Date.now()}`,
    content: '',
    assignee: '',
    deadline: '',
    priority: 'medium',
    completed: false
  })
}

const removeTodo = (id: string) => {
  todos.value = todos.value.filter(t => t.id !== id)
}

const updateTodo = (id: string, field: keyof TodoItem, value: string | boolean) => {
  const todo = todos.value.find(t => t.id === id)
  if (todo) {
    (todo[field] as string | boolean) = value
  }
}

const unassignedTodos = computed(() => todos.value.filter(t => !t.assignee || !t.assignee.trim()))

const priorityLabels = {
  high: '高',
  medium: '中',
  low: '低'
}

const priorityColors = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-green-100 text-green-700'
}

const handleNext = () => {
  if (unassignedTodos.value.length > 0) {
    const confirm = window.confirm(`有 ${unassignedTodos.value.length} 个待办事项未指定负责人，确定要继续吗？`)
    if (!confirm) return
  }
  emit('next', todos.value)
}

const regenerateTodos = () => {
  const extracted = extractTodosFromMinutes()
  if (extracted.length > 0) {
    todos.value = extracted
  } else {
    todos.value = [{
      id: `todo${Date.now()}`,
      content: '',
      assignee: '',
      deadline: '',
      priority: 'medium',
      completed: false
    }]
  }
}

onMounted(() => {
  const extracted = extractTodosFromMinutes()
  if (extracted.length > 0) {
    todos.value = extracted
  } else {
    todos.value = [{
      id: `todo${Date.now()}`,
      content: '',
      assignee: '',
      deadline: '',
      priority: 'medium',
      completed: false
    }]
  }
})
</script>

<template>
  <div class="max-w-4xl mx-auto">
    <div class="mb-6">
      <h2 class="text-xl font-bold text-gray-800 mb-2">待办分派</h2>
      <p class="text-gray-500">提取待办项、负责人和截止日期，标记优先级</p>
    </div>

    <div v-if="unassignedTodos.length > 0" class="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-3">
      <AlertCircle class="w-5 h-5 text-yellow-600 flex-shrink-0" />
      <div>
        <p class="font-medium text-yellow-800">存在未指定负责人的待办事项</p>
        <p class="text-sm text-yellow-600">请为以下事项分配负责人：{{ unassignedTodos.map(t => t.content || '未命名事项').join(', ') }}</p>
      </div>
    </div>

    <div class="bg-white rounded-lg shadow-sm p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-medium text-gray-700">待办事项列表</h3>
        <div class="flex items-center gap-2">
          <button
            @click="regenerateTodos"
            class="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <Sparkles class="w-4 h-4" />
            <span>重新提取</span>
          </button>
          <button
            @click="addTodo"
            class="flex items-center gap-1 px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <Plus class="w-4 h-4" />
            <span>添加事项</span>
          </button>
        </div>
      </div>

      <div class="space-y-4">
        <div
          v-for="(todo, index) in todos"
          :key="todo.id"
          class="p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
        >
          <div class="flex items-start gap-3">
            <span class="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-gray-100 rounded-full text-sm text-gray-500">
              {{ index + 1 }}
            </span>
            
            <div class="flex-1 space-y-3">
              <input
                :value="todo.content"
                @input="updateTodo(todo.id, 'content', ($event.target as HTMLInputElement).value)"
                type="text"
                placeholder="待办事项内容"
                class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />

              <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs text-gray-500 mb-1">负责人</label>
                  <select
                    :value="todo.assignee"
                    @change="updateTodo(todo.id, 'assignee', ($event.target as HTMLSelectElement).value)"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  >
                    <option value="">请选择负责人</option>
                    <option v-for="attendee in attendees" :key="attendee.id" :value="attendee.name">
                      {{ attendee.name }}
                    </option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs text-gray-500 mb-1">截止日期</label>
                  <input
                    :value="todo.deadline"
                    @input="updateTodo(todo.id, 'deadline', ($event.target as HTMLInputElement).value)"
                    type="date"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>

                <div>
                  <label class="block text-xs text-gray-500 mb-1">优先级</label>
                  <select
                    :value="todo.priority"
                    @change="updateTodo(todo.id, 'priority', ($event.target as HTMLSelectElement).value)"
                    class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  >
                    <option value="high">高</option>
                    <option value="medium">中</option>
                    <option value="low">低</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="flex flex-col items-center gap-2">
              <span :class="['px-2 py-1 text-xs rounded-full font-medium', priorityColors[todo.priority]]">
                {{ priorityLabels[todo.priority] }}
              </span>
              <button
                @click="removeTodo(todo.id)"
                class="p-1 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 class="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
          <CheckCircle2 class="w-4 h-4 text-green-500" />
          <span>待办事项统计</span>
        </h4>
        <div class="grid grid-cols-4 gap-4 text-center">
          <div>
            <p class="text-2xl font-bold text-gray-800">{{ todos.length }}</p>
            <p class="text-xs text-gray-500">总事项</p>
          </div>
          <div>
            <p class="text-2xl font-bold text-red-600">{{ todos.filter(t => t.priority === 'high').length }}</p>
            <p class="text-xs text-gray-500">高优先级</p>
          </div>
          <div>
            <p class="text-2xl font-bold text-yellow-600">{{ todos.filter(t => t.priority === 'medium').length }}</p>
            <p class="text-xs text-gray-500">中优先级</p>
          </div>
          <div>
            <p class="text-2xl font-bold text-green-600">{{ unassignedTodos.length }}</p>
            <p class="text-xs text-gray-500">未指派</p>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-6 flex justify-end">
      <button
        @click="handleNext"
        class="px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        导出归档
      </button>
    </div>
  </div>
</template>
