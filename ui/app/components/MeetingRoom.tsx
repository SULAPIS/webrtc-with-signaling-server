import { useAppDispatch, useAppSelector } from "~/hooks";
import { initializeDevices, selectWebDevice } from "~/features/webDeviceSlice";
import { useEffect } from "react";
import { useCameraStream } from "~/hooks/useCameraStream";
import ControlPanel from "./ControlPanel";
import LocalVideo from "./LocalVideo";
import RemoteVideo from "./RemoteVideo";
import MeetingControls from "./MeetingControls";
import { useWebRTC } from "~/hooks/useWebRTC";

export default function MeetingRoom() {
  const dispatch = useAppDispatch();
  const { permissionStatus, videoInput } = useAppSelector(selectWebDevice);

  useEffect(() => {
    if (permissionStatus === "idle") {
      dispatch(initializeDevices());
    }
  }, [dispatch, permissionStatus]);

  const { stream, error } = useCameraStream(videoInput);
  const { remoteStream } = useWebRTC(stream);

  return (
    <div className="flex-1 flex flex-col bg-slate-50">
      <div className="flex-1 flex items-center justify-center gap-4 p-4">
        <LocalVideo stream={stream} />
        <RemoteVideo stream={remoteStream} />
      </div>

      <MeetingControls />
    </div>
  );
}
