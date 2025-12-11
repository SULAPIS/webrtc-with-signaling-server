import { useEffect, useRef } from "react";
import { useAppSelector } from "~/hooks";
import { cn } from "~/lib/utils";

interface VideoPlayerProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  stream?: MediaStream;
}

export default function VideoPlayer({
  stream,
  className,
  ...props
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const disabled = useAppSelector(
    (state) => state.webDevice.videoInput.disabled
  );

  useEffect(() => {
    const videoEl = videoRef.current;
    // if (!disabled && videoEl && stream) {
    if (videoEl && stream) {
      videoEl.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      className={cn("w-full h-full object-cover bg-foreground", className)}
      {...props}
    />
  );
}
