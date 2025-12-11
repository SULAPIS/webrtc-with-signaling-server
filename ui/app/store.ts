import type { Action, ThunkAction } from "@reduxjs/toolkit";
import { configureStore } from "@reduxjs/toolkit";
import { webDeviceReducer } from "./features/webDeviceSlice";
import { signalingReducer } from "./features/signalingSlice";

export const store = configureStore({
  reducer: {
    webDevice: webDeviceReducer,
    signaling: signalingReducer,
  },
});

export type AppStore = typeof store;
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
