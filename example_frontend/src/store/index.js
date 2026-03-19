import { configureStore } from '@reduxjs/toolkit'
import booksReducer, { hydrateBooks } from './booksSlice'
import settingsReducer, { hydrateSettings } from './settingsSlice'
import loggingReducer, { hydrateSessions } from './loggingSlice'
import { loggingMiddleware } from './loggingMiddleware'
import {
  loadBooksFromDB,
  loadSettingsFromDB,
  loadLoggingSessionsFromDB,
  createPersistenceSubscriber,
} from './persistence'

export const store = configureStore({
  reducer: {
    books: booksReducer,
    settings: settingsReducer,
    logging: loggingReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(loggingMiddleware),
})

store.subscribe(createPersistenceSubscriber(store))

Promise.all([
  loadBooksFromDB(),
  loadSettingsFromDB(),
  loadLoggingSessionsFromDB(),
]).then(([booksData, settingsData, sessions]) => {
  store.dispatch(hydrateBooks(booksData))
  store.dispatch(hydrateSettings(settingsData))
  store.dispatch(hydrateSessions(sessions))
})
