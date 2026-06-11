<script setup lang="ts">import { ref, computed } from 'vue';
import { Highlighter, Merge, Users, Calendar, Hash, CheckCircle } from 'lucide-vue-next';
import type { Speech, Attendee, Topic, Decision } from '@/types';
const props = defineProps<{
 speeches: Speech[];
 attendees: Attendee[];
 title: string;
 date: string;
 time: string;
}>();
const emit = defineEmits<{
 (e: 'next', data: {
 speeches: Speech[];
 attendees: Attendee[];
 topics: Topic[];
 decisions: Decision[];
 title: string;
 date: string;
 time: string;
 }): void;
}>();
const topics = ref<Topic[]>([]);
const decisions = ref<Decision[]>([]);
const newTopicTitle = ref('');
const newTopicDesc = ref('');
const newDecision = ref('');
const selectedTopicId = ref('');
const mergedGroups = ref<Map<string, string[]>>(new Map());
const highlightedSpeeches = computed(() => props.speeches.filter(s => s.highlighted));
const handleHighlight = (speechId: string) => {
 const speech = props.speeches.find(s => s.id === speechId);
 if (speech) {
 speech.highlighted = !speech.highlighted;
 }
};
const mergeSpeeches = () => {
 const selected = props.speeches.filter(s => s.highlighted && !s.merged);
 if (selected.length < 2) {
 alert('请至少选择两条发言进行合并');
 return;
 }
 const groupId = `group-${Date.now()}`;
 selected.forEach(s => {
 s.merged = true;
 s.mergeGroup = groupId;
 });
 mergedGroups.value.set(groupId, selected.map(s => s.id));
};
const addTopic = () => {
 if (!newTopicTitle.value.trim())
 return;
 topics.value.push({
 id: `t${Date.now()}`,
 title: newTopicTitle.value,
 description: newTopicDesc.value
 });
 newTopicTitle.value = '';
 newTopicDesc.value = '';
};
const addDecision = () => {
 if (!newDecision.value.trim() || !selectedTopicId.value)
 return;
 decisions.value.push({
 id: `d${Date.now()}`,
 content: newDecision.value,
 topicId: selectedTopicId.value
 });
 newDecision.value = '';
};
const removeTopic = (topicId: string) => {
 topics.value = topics.value.filter(t => t.id !== topicId);
 decisions.value = decisions.value.filter(d => d.topicId !== topicId);
 if (selectedTopicId.value === topicId) {
 selectedTopicId.value = '';
 }
};
const removeDecision = (decisionId: string) => {
 decisions.value = decisions.value.filter(d => d.id !== decisionId);
};
const handleNext = () => {
 emit('next', {
 speeches: props.speeches,
 attendees: props.attendees,
 topics: topics.value,
 decisions: decisions.value,
 title: props.title,
 date: props.date,
 time: props.time
 });
};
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
            v-for="speech in speeches"
            :key="speech.id"
            :class="[
              'p-4 rounded-lg border-2 transition-colors cursor-pointer',
              speech.highlighted
                ? 'border-yellow-400 bg-yellow-50'
                : 'border-gray-100 hover:border-gray-200 bg-gray-50'
            ]"
            @click="handleHighlight(speech.id)"
          >
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-2">
                <span class="font-medium text-gray-800">{{ speech.speaker }}</span>
                <span v-if="speech.timestamp" class="text-xs text-gray-400">{{ speech.timestamp }}</span>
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
            class="p-3 bg-gray-50 rounded-lg flex items-center justify-between"
          >
            <div>
              <p class="font-medium text-gray-800">{{ topic.title }}</p>
              <p v-if="topic.description" class="text-sm text-gray-500">{{ topic.description }}</p>
            </div>
            <button
              @click="removeTopic(topic.id)"
              class="text-red-500 hover:text-red-600"
            >
              ×
            </button>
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
            class="p-3 bg-green-50 rounded-lg flex items-center justify-between"
          >
            <div>
              <p class="text-gray-800">{{ decision.content }}</p>
              <p class="text-xs text-gray-500">
                {{ topics.find(t => t.id === decision.topicId)?.title || '未分类' }}
              </p>
            </div>
            <button
              @click="removeDecision(decision.id)"
              class="text-red-500 hover:text-red-600"
            >
              ×
            </button>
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
