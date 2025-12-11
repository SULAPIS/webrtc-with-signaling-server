import type { DevicesInfo } from "~/features/webDeviceSlice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export interface DeviceSelectProps {
  onValueChange?(value: string): void;
  placeholder?: string;
  devicesInfo: DevicesInfo;
}

export default function DeviceSelect({
  onValueChange,
  placeholder,
  devicesInfo,
}: DeviceSelectProps) {
  const selectedId = devicesInfo.selectedId;

  return (
    <>
      {
        <Select
          value={devicesInfo.selectedId ?? "none"}
          onValueChange={onValueChange}
        >
          <SelectTrigger className="w-full text-[10px] h-auto text-muted-foreground border-0 justify-center shadow-none">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {devicesInfo.devices.map((device) => (
              <SelectItem key={device.deviceId} value={device.deviceId}>
                {device.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    </>
  );
}
