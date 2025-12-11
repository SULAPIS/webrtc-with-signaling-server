import { Mic, MicOff, Video, VideoOff, type LucideIcon } from "lucide-react";
import { Button } from "./ui/button";
import DeviceSelect, { type DeviceSelectProps } from "./DeviceSelect";
import { useAppDispatch, useAppSelector } from "~/hooks";
import { selectWebDevice, webDeviceActions } from "~/features/webDeviceSlice";

interface MediaDeviceControlProps {
  mediaKind: "audioinput" | "videoinput";
}

export default function MediaDeviceControl({
  mediaKind,
}: MediaDeviceControlProps) {
  const dispatch = useAppDispatch();
  const { videoInput, audioInput } = useAppSelector(selectWebDevice);

  const currentConfig = {
    videoinput: {
      devicesInfo: videoInput,
      InactiveIcon: VideoOff,
      ActiveIcon: Video,
      onClick: () => dispatch(webDeviceActions.toggledVideo()),
      onValueChange: (value: string) => {
        dispatch(webDeviceActions.selectedVideoInput(value));
      },
    },
    audioinput: {
      devicesInfo: audioInput,
      InactiveIcon: MicOff,
      ActiveIcon: Mic,
      onClick: () => dispatch(webDeviceActions.toggledAudio()),
      onValueChange: (value: string) => {
        dispatch(webDeviceActions.selectedAudioInput(value));
      },
    },
  }[mediaKind];
  const { devicesInfo, InactiveIcon, ActiveIcon, onClick, onValueChange } =
    currentConfig;

  const IconComponent: LucideIcon = devicesInfo?.disabled
    ? InactiveIcon
    : ActiveIcon;

  return (
    <div className="flex flex-col items-center gap-1 w-32">
      <Button
        variant={devicesInfo?.disabled ? "destructive" : "secondary"}
        size="icon"
        className="h-12 w-12 rounded-full transition-all duration-300 shadow-sm"
        onClick={onClick}
      >
        <IconComponent className="h-5 w-5" />
      </Button>

      <DeviceSelect onValueChange={onValueChange} devicesInfo={devicesInfo} />
    </div>
  );
}
