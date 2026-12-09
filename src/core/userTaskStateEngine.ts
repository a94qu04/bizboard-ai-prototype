import type { UserTaskState, UserTaskStateMap } from '@/types/domain'

function getUserBucket(states: UserTaskStateMap, userId: string): UserTaskState {
  return (
    states[userId] ?? {
      archivedTaskIds: [],
      deletedTaskIds: [],
    }
  )
}

/**
 * 判斷指定任務對特定使用者而言是否處於已封存狀態
 */
export function isTaskArchivedForUser(
  states: UserTaskStateMap,
  userId: string,
  taskId: string
): boolean {
  const bucket = states[userId]
  return Boolean(bucket && bucket.archivedTaskIds.includes(taskId))
}

/**
 * 判斷指定任務對特定使用者而言是否處於已刪除（回收區）狀態
 */
export function isTaskDeletedForUser(
  states: UserTaskStateMap,
  userId: string,
  taskId: string
): boolean {
  const bucket = states[userId]
  return Boolean(bucket && bucket.deletedTaskIds.includes(taskId))
}

/**
 * 切換指定使用者的任務封存狀態（不可變回傳新狀態表）
 */
export function toggleUserArchiveTask(
  states: UserTaskStateMap,
  userId: string,
  taskId: string
): { nextStates: UserTaskStateMap; archived: boolean } {
  const bucket = getUserBucket(states, userId)
  const exists = bucket.archivedTaskIds.includes(taskId)
  const archivedTaskIds = exists
    ? bucket.archivedTaskIds.filter((id) => id !== taskId)
    : [...bucket.archivedTaskIds, taskId]

  return {
    archived: !exists,
    nextStates: {
      ...states,
      [userId]: {
        archivedTaskIds,
        deletedTaskIds: [...bucket.deletedTaskIds],
      },
    },
  }
}

/**
 * 將任務移入指定使用者的個人回收區（不影響其他使用者）
 */
export function softDeleteUserTask(
  states: UserTaskStateMap,
  userId: string,
  taskId: string
): UserTaskStateMap {
  const bucket = getUserBucket(states, userId)
  const deletedTaskIds = bucket.deletedTaskIds.includes(taskId)
    ? [...bucket.deletedTaskIds]
    : [...bucket.deletedTaskIds, taskId]

  return {
    ...states,
    [userId]: {
      archivedTaskIds: [...bucket.archivedTaskIds],
      deletedTaskIds,
    },
  }
}

/**
 * 從指定使用者的回收區或封存區還原任務
 * 優先還原已刪除狀態；若未刪除則解除封存
 */
export function restoreUserTaskState(
  states: UserTaskStateMap,
  userId: string,
  taskId: string
): { nextStates: UserTaskStateMap; restoredFrom: 'deleted' | 'archived' | 'none' } {
  const bucket = getUserBucket(states, userId)

  if (bucket.deletedTaskIds.includes(taskId)) {
    return {
      restoredFrom: 'deleted',
      nextStates: {
        ...states,
        [userId]: {
          archivedTaskIds: [...bucket.archivedTaskIds],
          deletedTaskIds: bucket.deletedTaskIds.filter((id) => id !== taskId),
        },
      },
    }
  }

  if (bucket.archivedTaskIds.includes(taskId)) {
    return {
      restoredFrom: 'archived',
      nextStates: {
        ...states,
        [userId]: {
          archivedTaskIds: bucket.archivedTaskIds.filter((id) => id !== taskId),
          deletedTaskIds: [...bucket.deletedTaskIds],
        },
      },
    }
  }

  return {
    restoredFrom: 'none',
    nextStates: states,
  }
}

/**
 * 依使用者 ID 讀取個人主題偏好 Key
 */
export function getUserThemeStorageKey(userId: string): string {
  return `theme_pref_${userId}`
}
