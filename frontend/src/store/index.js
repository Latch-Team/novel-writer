import { configureStore } from '@reduxjs/toolkit'
import booksReducer, { hydrateBooks } from './booksSlice'
import settingsReducer, { hydrateSettings } from './settingsSlice'
import { loadBooksFromDB, loadSettingsFromDB, createPersistenceSubscriber } from './persistence'

export const store = configureStore({
  reducer: {
    books: booksReducer,
    settings: settingsReducer,
  },
})

store.subscribe(createPersistenceSubscriber(store))

Promise.all([loadBooksFromDB(), loadSettingsFromDB()]).then(([booksData, settingsData]) => {
  store.dispatch(hydrateBooks(booksData))
  store.dispatch(hydrateSettings(settingsData))
})
