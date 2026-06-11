import type { Meeting, Speech, Attendee, Topic, Decision, TodoItem } from '@/types'

export const mockAttendees: Attendee[] = [
  { id: '1', name: '张三', role: '主持人' },
  { id: '2', name: '李四', role: '技术负责人' },
  { id: '3', name: '王五', role: '产品经理' },
  { id: '4', name: '赵六', role: '设计师' },
  { id: '5', name: '钱七', role: '测试工程师' },
]

export const mockTopics: Topic[] = [
  { id: 't1', title: '项目进度汇报', description: '各模块开发进度说明' },
  { id: 't2', title: '技术方案讨论', description: '新功能技术实现方案' },
  { id: 't3', title: '问题与风险', description: '当前项目存在的问题和风险' },
]

export const mockDecisions: Decision[] = [
  { id: 'd1', content: '确定采用微服务架构方案', topicId: 't2' },
  { id: 'd2', content: '下周完成API接口开发', topicId: 't1' },
  { id: 'd3', content: '增加测试用例覆盖率至80%', topicId: 't3' },
]

export const mockSpeeches: Speech[] = [
  { id: 's1', speaker: '张三', content: '大家好，今天我们来讨论项目的进展情况。首先请李四汇报技术开发进度。', timestamp: '00:01:23', highlighted: false, merged: false },
  { id: 's2', speaker: '李四', content: '目前前端模块已完成60%，后端API完成了80%。数据库设计已经定稿。', timestamp: '00:03:45', highlighted: true, merged: false },
  { id: 's3', speaker: '李四', content: '下一周计划完成剩余的API开发，并开始联调测试。', timestamp: '00:05:12', highlighted: false, merged: false },
  { id: 's4', speaker: '王五', content: '产品方面，用户反馈的几个重要需求已经整理完毕，需要技术团队评估实现难度。', timestamp: '00:07:34', highlighted: true, merged: false },
  { id: 's5', speaker: '赵六', content: 'UI设计稿已经更新，主要调整了首页布局和交互细节。', timestamp: '00:09:56', highlighted: false, merged: false },
  { id: 's6', speaker: '钱七', content: '测试用例已经编写了一部分，但是覆盖率还不够，需要继续补充。', timestamp: '00:12:18', highlighted: false, merged: false },
  { id: 's7', speaker: '张三', content: '好的，大家汇报得很清楚。现在我们讨论一下新功能的技术方案。', timestamp: '00:14:30', highlighted: false, merged: false },
  { id: 's8', speaker: '李四', content: '关于新功能，我们考虑了两种方案：单体架构和微服务架构。', timestamp: '00:16:42', highlighted: false, merged: false },
  { id: 's9', speaker: '李四', content: '微服务架构更适合未来扩展，但初期开发成本较高。单体架构开发速度快，但后期维护难度大。', timestamp: '00:18:54', highlighted: true, merged: false },
  { id: 's10', speaker: '王五', content: '从产品角度考虑，我们希望能够快速上线，同时也要考虑未来的扩展性。', timestamp: '00:21:16', highlighted: false, merged: false },
  { id: 's11', speaker: '张三', content: '综合考虑，我们决定采用微服务架构方案，虽然初期投入大一些，但对长期发展更有利。', timestamp: '00:23:38', highlighted: true, merged: false },
  { id: 's12', speaker: '张三', content: '接下来讨论一下当前项目存在的问题和风险。', timestamp: '00:25:50', highlighted: false, merged: false },
  { id: 's13', speaker: '钱七', content: '目前测试用例覆盖率只有50%，需要增加到80%以上才能保证质量。', timestamp: '00:28:12', highlighted: true, merged: false },
  { id: 's14', speaker: '李四', content: '技术方面，第三方API的稳定性还需要进一步验证。', timestamp: '00:30:34', highlighted: false, merged: false },
  { id: 's15', speaker: '张三', content: '好的，今天的会议就到这里。下周继续推进各项工作。', timestamp: '00:32:56', highlighted: false, merged: false },
]

export const mockTodos: TodoItem[] = [
  { id: 'todo1', content: '完成剩余API接口开发', assignee: '李四', deadline: '2024-01-20', priority: 'high', completed: false },
  { id: 'todo2', content: '评估用户需求实现难度', assignee: '李四', deadline: '2024-01-18', priority: 'medium', completed: false },
  { id: 'todo3', content: '更新UI设计稿', assignee: '赵六', deadline: '2024-01-19', priority: 'medium', completed: false },
  { id: 'todo4', content: '补充测试用例', assignee: '钱七', deadline: '2024-01-22', priority: 'high', completed: false },
  { id: 'todo5', content: '验证第三方API稳定性', assignee: '', deadline: '', priority: 'high', completed: false },
]

export const mockMeetings: Meeting[] = [
  {
    id: 'm1',
    title: '项目周例会',
    date: '2024-01-15',
    time: '10:00',
    attendees: mockAttendees,
    topics: mockTopics,
    decisions: mockDecisions,
    speeches: mockSpeeches,
    todos: mockTodos,
    minutes: `# 会议纪要

## 会议信息
- **会议主题**: 项目周例会
- **时间**: 2024年1月15日 10:00
- **主持人**: 张三

## 参会人员
- 张三 (主持人)
- 李四 (技术负责人)
- 王五 (产品经理)
- 赵六 (设计师)
- 钱七 (测试工程师)

## 会议议程

### 1. 项目进度汇报
- 前端模块已完成60%
- 后端API完成了80%
- 数据库设计已经定稿

### 2. 技术方案讨论
经过讨论，确定采用微服务架构方案。

### 3. 问题与风险
- 测试用例覆盖率需要提升至80%
- 需要验证第三方API稳定性

## 决议事项
1. 确定采用微服务架构方案
2. 下周完成API接口开发
3. 增加测试用例覆盖率至80%

## 待办事项
| 事项 | 负责人 | 截止日期 | 优先级 |
|------|--------|----------|--------|
| 完成剩余API接口开发 | 李四 | 2024-01-20 | 高 |
| 评估用户需求实现难度 | 李四 | 2024-01-18 | 中 |
| 更新UI设计稿 | 赵六 | 2024-01-19 | 中 |
| 补充测试用例 | 钱七 | 2024-01-22 | 高 |
`,
    version: 1,
    status: 'confirmed',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:32:56Z',
    versionHistory: [{
      version: 1,
      changedAt: '2024-01-15T10:32:56Z',
      changedBy: '张三',
      changes: '创建会议并定稿'
    }],
  },
  {
    id: 'm2',
    title: '需求评审会议',
    date: '2024-01-10',
    time: '14:00',
    attendees: [
      { id: '1', name: '张三', role: '主持人' },
      { id: '3', name: '王五', role: '产品经理' },
      { id: '2', name: '李四', role: '技术负责人' },
    ],
    topics: [{ id: 't1', title: '新功能需求', description: '讨论Q1新功能需求' }],
    decisions: [{ id: 'd1', content: '确认Q1新增3个核心功能', topicId: 't1' }],
    speeches: [],
    todos: [],
    minutes: `# 需求评审会议纪要

## 会议信息
- **会议主题**: 需求评审会议
- **时间**: 2024年1月10日 14:00
- **主持人**: 张三

## 参会人员
- 张三 (主持人)
- 王五 (产品经理)
- 李四 (技术负责人)

## 会议内容
经过评审，确认Q1新增3个核心功能。

## 决议事项
确认Q1新增3个核心功能

## 待办事项
| 事项 | 负责人 | 截止日期 | 优先级 |
|------|--------|----------|--------|
`,
    version: 1,
    status: 'archived',
    createdAt: '2024-01-10T14:00:00Z',
    updatedAt: '2024-01-10T15:00:00Z',
    versionHistory: [{
      version: 1,
      changedAt: '2024-01-10T15:00:00Z',
      changedBy: '张三',
      changes: '创建会议'
    }],
  },
  {
    id: 'm3',
    title: '技术方案评审会',
    date: '2024-01-08',
    time: '09:30',
    attendees: [
      { id: '2', name: '李四', role: '技术负责人' },
      { id: '4', name: '赵六', role: '设计师' },
    ],
    topics: [{ id: 't1', title: '架构设计', description: '系统架构方案评审' }],
    decisions: [{ id: 'd1', content: '采用前后端分离架构', topicId: 't1' }],
    speeches: [],
    todos: [],
    minutes: `# 技术方案评审会议纪要

## 会议信息
- **会议主题**: 技术方案评审会
- **时间**: 2024年1月8日 09:30
- **主持人**: 李四

## 参会人员
- 李四 (技术负责人)
- 赵六 (设计师)

## 会议内容
经过评审，确定采用前后端分离架构。

## 决议事项
采用前后端分离架构

## 待办事项
| 事项 | 负责人 | 截止日期 | 优先级 |
|------|--------|----------|--------|
`,
    version: 1,
    status: 'draft',
    createdAt: '2024-01-08T09:30:00Z',
    updatedAt: '2024-01-08T11:00:00Z',
    versionHistory: [{
      version: 1,
      changedAt: '2024-01-08T11:00:00Z',
      changedBy: '李四',
      changes: '创建会议草稿'
    }],
  },
]
