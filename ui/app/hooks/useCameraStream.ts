import { useEffect, useState } from "react";
import type { DevicesInfo } from "~/features/webDeviceSlice";

export const useCameraStream = ({ disabled, selectedId }: DevicesInfo) => {
  const [stream, setStream] = useState<MediaStream | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let activeStream: MediaStream | undefined;

    const startStream = async () => {
      if (disabled || !selectedId) {
        setStream(undefined);
        return;
      }

      try {
        activeStream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            deviceId: { exact: selectedId },
            width: 1280,
            height: 720,
          },
        });
        setStream(activeStream);
        setError(null);
      } catch (err) {
        console.error("Failed to get stream:", err);
        setError(err);
      }
    };

    startStream();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [disabled, selectedId]);

  return { stream, error };
};
