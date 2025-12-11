import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { toast } from "sonner";
import { socketService, type WsMessageRecv } from "~/services/socketService";
import type { AppDispatch, RootState } from "~/store";

type SocketStatus = "disconnected" | "connecting" | "connected";
type RoomActionStatus = "idle" | "creating" | "joining" | "success" | "failed";

interface SignalingState {
  roomId?: string;
  socketConnectStatus: SocketStatus;
  roomStatus: RoomActionStatus;
}

const initialState: SignalingState = {
  socketConnectStatus: "disconnected",
  roomStatus: "idle",
};

const signalingSlice = createSlice({
  name: "signaling",
  initialState: initialState,
  reducers: {
    changeSocketStatus(state, action: PayloadAction<SocketStatus>) {
      state.socketConnectStatus = action.payload;
    },
    changeRoomStatus(
      state,
      action: PayloadAction<{ status: RoomActionStatus; roomId?: string }>
    ) {
      state.roomStatus = action.payload.status;
      if (action.payload.status == "success" && action.payload.roomId) {
        state.roomId = action.payload.roomId;
      } else {
        state.roomId = undefined;
      }
    },
    joinedRoom(state, action: PayloadAction<string>) {
      state.roomId = action.payload;
      socketService.sendJoinedRoom(action.payload);
    },
    createdRoom(state) {
      state.roomStatus = "creating";
      socketService.sendCreatedRoom();
    },
    leavedRoom(state) {
      state.roomStatus = "idle";
      socketService.sendLeavedRoom();
    },
  },
});

export const connectSignaling = () => (dispatch: AppDispatch) => {
  dispatch(SignalingAction.changeSocketStatus("connecting"));
  socketService.connect("ws://127.0.0.1:50055", dispatch);
};

export const signalingReducer = signalingSlice.reducer;
export const selectWebDevice = (state: RootState) => state.signaling;
export const SignalingAction = signalingSlice.actions;
