import { createSlice } from '@reduxjs/toolkit'
import { v4 as uuidv4 } from 'uuid'

const loggingSlice = createSlice({
  name: 'logging',
  initialState: {
    sessions: [],
    activeSessionId: null,
  },
  reducers: {
    hydrateSessions(state, action) {
      state.sessions = action.payload || []
    },

    startSession: {
      reducer(state, action) {
        state.sessions.push(action.payload)
        state.activeSessionId = action.payload.id
      },
      prepare() {
        return {
          payload: {
            id: uuidv4(),
            startedAt: new Date().toISOString(),
            stoppedAt: null,
            entries: [],
          },
        }
      },
    },

    stopSession(state) {
      const session = state.sessions.find((s) => s.id === state.activeSessionId)
      if (session) session.stoppedAt = new Date().toISOString()
      state.activeSessionId = null
    },

    addLogEntry(state, action) {
      const session = state.sessions.find((s) => s.id === state.activeSessionId)
      if (!session) return
      session.entries.push({
        timestamp: new Date().toISOString(),
        ...action.payload,
      })
    },

    deleteSession(state, action) {
      state.sessions = state.sessions.filter((s) => s.id !== action.payload)
      if (state.activeSessionId === action.payload) {
        state.activeSessionId = null
      }
    },
  },
})

export const {
  hydrateSessions,
  startSession,
  stopSession,
  addLogEntry,
  deleteSession,
} = loggingSlice.actions

export const selectSessions = (state) => state.logging.sessions
export const selectActiveSessionId = (state) => state.logging.activeSessionId
export const selectIsLogging = (state) => state.logging.activeSessionId !== null

export default loggingSlice.reducer
