import type { Route } from "./+types/home";
import { useEffect, useRef } from "react";
import { initializeDevices, selectWebDevice } from "~/features/webDeviceSlice";
import { useAppDispatch, useAppSelector } from "~/hooks";
import { useCameraStream } from "~/hooks/useCameraStream";
import ControlPanel from "~/components/ControlPanel";
import MeetingRoom from "~/components/MeetingRoom";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "New React Router App" },
    { name: "description", content: "Welcome to React Router!" },
  ];
}

export default function Home() {
  const dispatch = useAppDispatch();
  const { permissionStatus, videoInput } = useAppSelector(selectWebDevice);

  useEffect(() => {
    if (permissionStatus === "idle") {
      dispatch(initializeDevices());
    }
  }, [dispatch, permissionStatus]);

  const { stream, error } = useCameraStream(videoInput);

  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream || null;
    }
  }, [stream]);

  return (
    <div className="h-screen flex flex-col">
      <header className="h-16 bg-foreground text-background flex items-center pl-4 shadow-md">
        <p className="text-2xl font-bold">WebRTC Demo</p>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <ControlPanel />
        <MeetingRoom />
      </div>
    </div>
  );
}
