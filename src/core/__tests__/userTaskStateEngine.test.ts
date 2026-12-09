import { describe, expect, it } from 'vitest'
import {
  getUserThemeStorageKey,
  isTaskArchivedForUser,
  isTaskDeletedForUser,
  restoreUserTaskState,
  softDeleteUserTask,
  toggleUserArchiveTask,
} from '@/core/userTaskStateEngine'
import type { UserTaskStateMap } from '@/types/domain'

describe('userTaskStateEngine 個人化任務狀態與主題 Key 引擎', () => {
  it('A 使用者封存或刪除任務，完全不影響 B 使用者或主管的狀態', () => {
    let states: UserTaskStateMap = {}

    const archiveRes = toggleUserArchiveTask(states, 'u-sales-1', 'task-1')
    states = archiveRes.nextStates
    expect(archiveRes.archived).toBe(true)
    expect(isTaskArchivedForUser(states, 'u-sales-1', 'task-1')).toBe(true)
    expect(isTaskArchivedForUser(states, 'u-sales-2', 'task-1')).toBe(false)
    expect(isTaskArchivedForUser(states, 'u-gm', 'task-1')).toBe(false)

    states = softDeleteUserTask(states, 'u-sales-1', 'task-2')
    expect(isTaskDeletedForUser(states, 'u-sales-1', 'task-2')).toBe(true)
    expect(isTaskDeletedForUser(states, 'u-sales-2', 'task-2')).toBe(false)
    expect(isTaskDeletedForUser(states, 'u-sm', 'task-2')).toBe(false)
  })

  it('支援依個人獨立復原已刪除與已封存任務', () => {
    let states: UserTaskStateMap = {}
    states = toggleUserArchiveTask(states, 'u-sales-1', 'task-1').nextStates
    states = softDeleteUserTask(states, 'u-sales-1', 'task-1')

    // 優先從回收區還原
    const firstRestore = restoreUserTaskState(states, 'u-sales-1', 'task-1')
    expect(firstRestore.restoredFrom).toBe('deleted')
    states = firstRestore.nextStates
    expect(isTaskDeletedForUser(states, 'u-sales-1', 'task-1')).toBe(false)
    expect(isTaskArchivedForUser(states, 'u-sales-1', 'task-1')).toBe(true)

    // 再次復原解除封存
    const secondRestore = restoreUserTaskState(states, 'u-sales-1', 'task-1')
    expect(secondRestore.restoredFrom).toBe('archived')
    states = secondRestore.nextStates
    expect(isTaskArchivedForUser(states, 'u-sales-1', 'task-1')).toBe(false)
  })

  it('依 userId 產生獨立的主題記憶 Storage Key', () => {
    expect(getUserThemeStorageKey('u-gm')).toBe('theme_pref_u-gm')
    expect(getUserThemeStorageKey('u-sales-1')).toBe('theme_pref_u-sales-1')
  })
})
