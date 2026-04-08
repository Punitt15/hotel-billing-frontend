import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import dashboardReducer from './slices/dashboardSlice';

const persistConfig = {
  key: 'root',
  storage,
  whitelist: ['dashboard'] // only dashboard will be persisted
};

const rootReducer = combineReducers({
  dashboard: dashboardReducer,
  // Add other reducers like authReducer here in future
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore redux-persist actions
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE', 'persist/REGISTER', 'persist/PAUSE', 'persist/PURGE', 'persist/FLUSH'],
      },
    }),
});

export const persistor = persistStore(store);
