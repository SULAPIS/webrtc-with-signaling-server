import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type { RootState } from "~/store";

interface MediaDeviceJsonInfo {
  deviceId: string;
  groupId: string;
  kind: string;
  label: string;
}

export interface DevicesInfo {
  selectedId?: string;
  disabled: boolean;
  devices: MediaDeviceJsonInfo[];
}

interface WebDeviceState {
  videoInput: DevicesInfo;
  audioInput: DevicesInfo;
  permissionStatus: "idle" | "granted" | "denied";
}

export const fetchDevices = createAsyncThunk(
  "webDevice/fetchDevices",
  async (_, { rejectWithValue }) => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();

      function toJson(device: MediaDeviceInfo) {
        return {
          deviceId: device.deviceId,
          groupId: device.groupId,
          kind: device.kind,
          label: device.label,
        };
      }

      const videoInputDevices = devices
        .filter((device) => device.kind === "videoinput")
        .map(toJson);
      const audioInputDevices = devices
        .filter((device) => device.kind === "audioinput")
        .map(toJson);
      return { videoInputDevices, audioInputDevices };
    } catch (error) {
      return rejectWithValue("Failed to fetch media devices.");
    }
  }
);

export const initializeDevices = createAsyncThunk(
  "devices/initialize",
  async (_, { dispatch, rejectWithValue }) => {
    let tempStream = null;
    try {
      tempStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      });

      await dispatch(fetchDevices()).unwrap();

      return true;
    } catch (err) {
      console.error("Failed to get permission:", err);
      return rejectWithValue("PermissionDenied");
    } finally {
      if (tempStream) {
        tempStream.getTracks().forEach((track) => track.stop());
      }
    }
  }
);

const initialState: WebDeviceState = {
  videoInput: {
    disabled: false,
    devices: [],
  },
  audioInput: {
    disabled: false,
    devices: [],
  },
  permissionStatus: "idle",
};

const webDeviceSlices = createSlice({
  name: "webDevice",
  initialState: initialState,
  reducers: {
    selectedVideoInput: (state, action: PayloadAction<string>) => {
      state.videoInput.selectedId = action.payload;
    },
    selectedAudioInput: (state, action: PayloadAction<string>) => {
      state.audioInput.selectedId = action.payload;
    },
    toggledVideo: (state) => {
      state.videoInput.disabled = !state.videoInput.disabled;
    },
    toggledAudio: (state) => {
      state.audioInput.disabled = !state.audioInput.disabled;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchDevices.fulfilled, (state, action) => {
      const { videoInputDevices, audioInputDevices } = action.payload;
      state.videoInput.devices = videoInputDevices;
      state.audioInput.devices = audioInputDevices;
      state.permissionStatus = "granted";

      const currentVideoExists = videoInputDevices.find(
        (d) => d.deviceId === state.videoInput.selectedId
      );
      if (!currentVideoExists && videoInputDevices.length > 0) {
        state.videoInput.selectedId = videoInputDevices[0].deviceId;
      }

      const currentAudioExists = audioInputDevices.find(
        (d) => d.deviceId === state.audioInput.selectedId
      );
      if (!currentAudioExists && audioInputDevices.length > 0) {
        state.audioInput.selectedId = audioInputDevices[0].deviceId;
      }
    });
    builder.addCase(initializeDevices.fulfilled, (state) => {
      state.permissionStatus = "granted";
    });
    builder.addCase(initializeDevices.rejected, (state) => {
      state.permissionStatus = "denied";
    });
  },
});

export const webDeviceReducer = webDeviceSlices.reducer;
export const selectWebDevice = (state: RootState) => state.webDevice;
export const webDeviceActions = webDeviceSlices.actions;
