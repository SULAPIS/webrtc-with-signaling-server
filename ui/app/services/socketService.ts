import { toast } from "sonner";
import { v4 } from "uuid";
import { SignalingAction } from "~/features/signalingSlice";
import type { AppDispatch } from "~/store";

export interface WsMessageBase<T> {
  id: string;
  event: T;
}

export interface CreatedRoom extends WsMessageBase<"created-room"> {}
export interface LeavedRoom extends WsMessageBase<"leaved-room"> {}
export interface PeerJoined extends WsMessageBase<"peer-joined"> {}
export interface JoinedRoom extends WsMessageBase<"joined-room"> {
  data: {
    roomId: string;
  };
}
export interface WsFailed<T = any> extends WsMessageBase<"failed"> {
  code: string;
  data: T;
}
export interface WsSucceed<T = any> extends WsMessageBase<"succeed"> {
  data: T;
}

export interface SignalOffer extends WsMessageBase<"offer"> {
  data: {
    sdp: RTCSessionDescriptionInit;
  };
}
export interface SignalAnswer extends WsMessageBase<"answer"> {
  data: {
    sdp: RTCSessionDescriptionInit;
  };
}
export interface SignalIce extends WsMessageBase<"ice-candidate"> {
  data: { candidate: RTCIceCandidateInit };
}

export type WsMessageRecv = PeerJoined | LeavedRoom;
export type WsMessageSend =
  | CreatedRoom
  | JoinedRoom
  | LeavedRoom
  | SignalOffer
  | SignalAnswer
  | SignalIce;
type SignalingHandler = (data: any) => void;

class SocketService {
  private socket?: WebSocket;
  private eventListeners: Map<string, SignalingHandler[]> = new Map();
  private responseHandler: Map<
    string,
    {
      onSucceed?: (msg: WsSucceed, dispatch: AppDispatch) => void;
      onFailed?: (error: WsFailed, dispatch: AppDispatch) => void;
    }
  > = new Map();

  on(event: string, callback: SignalingHandler) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)?.push(callback);
  }

  off(event: string, callback: SignalingHandler) {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      this.eventListeners.set(
        event,
        listeners.filter((cb) => cb !== callback)
      );
    }
  }

  connect(url: string, dispatch: AppDispatch) {
    const onMessage = (msg: WsMessageRecv) => {
      switch (msg.event) {
        case "peer-joined":
          toast.info("Peer joined the room.");
          break;
        case "leaved-room":
          toast.warning("Peer left the room.");
          break;
        default:
          break;
      }
    };

    if (this.socket) {
      this.socket.close();
    }
    const socket = new WebSocket(url);
    socket.onopen = () => {
      this.socket = socket;
      toast.success("Succeed to connect signaling server");
      dispatch(SignalingAction.changeSocketStatus("connected"));
    };

    socket.onerror = () => {
      toast.error("Failed to connect signaling server");
      dispatch(SignalingAction.changeSocketStatus("disconnected"));
    };
    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as
          | WsMessageRecv
          | WsSucceed
          | WsFailed;

        if (data.event == "failed" || data.event == "succeed") {
          const handler = this.responseHandler.get(data.id);
          if (data.event == "failed" && handler?.onFailed) {
            handler.onFailed(data, dispatch);
          }
          if (data.event == "succeed" && handler?.onSucceed) {
            handler.onSucceed(data, dispatch);
          }
          this.responseHandler.delete(data.id);
          return;
        }
        const listeners = this.eventListeners.get(data.event);

        if (listeners && listeners.length > 0) {
          listeners.forEach((callback) => callback(data));
        }

        onMessage(data);
      } catch (e) {
        console.error("Failed to prase message", e);
      }
    };

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = undefined;
    }
  }

  send(
    data: WsMessageSend,
    onSucceed?: (msg: WsSucceed, dispatch: AppDispatch) => void,
    onFailed?: (error: WsFailed, dispatch: AppDispatch) => void
  ) {
    if (!this.socket) {
      console.error("socket is not connected");
      return;
    }
    if (onSucceed || onFailed) {
      this.responseHandler.set(data.id, {
        onFailed,
        onSucceed,
      });
    }

    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    }
  }

  sendJoinedRoom(roomId: string) {
    const msg: JoinedRoom = {
      id: v4(),
      event: "joined-room",
      data: {
        roomId,
      },
    };
    this.send(
      msg,
      (_, dispatch) => {
        console.log("succeed joined room");
        dispatch(
          SignalingAction.changeRoomStatus({
            status: "success",
            roomId,
          })
        );
      },
      (error, dispatch) => {
        console.log("failed joined room", error);
        dispatch(
          SignalingAction.changeRoomStatus({
            status: "failed",
          })
        );
      }
    );
  }
  sendCreatedRoom() {
    const msg: CreatedRoom = {
      id: v4(),
      event: "created-room",
    };
    this.send(
      msg,
      (msg: WsSucceed<string>, dispatch) => {
        toast.success("Created room!");
        console.log(msg.data);

        dispatch(
          SignalingAction.changeRoomStatus({
            status: "success",
            roomId: msg.data,
          })
        );
      },
      (error, dispatch) => {
        toast.error("Failed to create room!");
        dispatch(
          SignalingAction.changeRoomStatus({
            status: "failed",
          })
        );
      }
    );
  }
  sendLeavedRoom() {
    const msg: LeavedRoom = {
      id: v4(),
      event: "leaved-room",
    };
    this.send(msg);
  }
  sendOffer(sdp: RTCSessionDescriptionInit) {
    const msg: SignalOffer = {
      id: v4(),
      event: "offer",
      data: {
        sdp,
      },
    };
    this.send(msg);
  }
  sendAnswer(sdp: RTCSessionDescriptionInit) {
    const msg: SignalAnswer = {
      id: v4(),
      event: "answer",
      data: {
        sdp,
      },
    };
    this.send(msg);
  }
  sendIce(candidate: RTCIceCandidateInit) {
    const msg: SignalIce = {
      id: v4(),
      event: "ice-candidate",
      data: {
        candidate,
      },
    };
    this.send(msg);
  }
}

export const socketService = new SocketService();
