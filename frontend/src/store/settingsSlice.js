import { createSlice } from '@reduxjs/toolkit'

const settingsSlice = createSlice({
  name: 'settings',
  initialState: {
    model: 'gpt-5.2-chat-latest',
    hydrated: false,
  },
  reducers: {
    hydrateSettings(state, action) {
      if (action.payload.model) state.model = action.payload.model
      state.hydrated = true
    },
    setModel(state, action) {
      state.model = action.payload
    },
  },
})

export const { hydrateSettings, setModel } = settingsSlice.actions

export const selectModel = (state) => state.settings.model

export const MODEL_OPTIONS = [
  { value: 'gpt-5-nano', label: 'gpt-5-nano', description: 'Fastest' },
  { value: 'gpt-5-mini', label: 'gpt-5-mini', description: 'Balanced' },
  { value: 'gpt-5.2-chat-latest', label: 'gpt-5.2-chat-latest', description: 'Smartest' },
]

export default settingsSlice.reducer
