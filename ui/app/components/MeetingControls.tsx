import { PhoneOff } from "lucide-react";
import MediaDeviceControl from "./MediaDeviceControl";
import { Button } from "./ui/button";

export default function MeetingControls() {
  return (
    <div className="bg-background border-t p-4 flex items-center justify-center relative z-20">
      <MediaDeviceControl mediaKind={"audioinput"} />

      <div className="flex flex-col items-center justify-center mx-6">
        <Button
          variant="destructive"
          size="icon"
          className="h-16 w-16 rounded-full shadow-lg hover:scale-110 hover:shadow-xl transition-all duration-300"
        >
          <PhoneOff className="h-7 w-7" />
        </Button>
      </div>

      <MediaDeviceControl mediaKind={"videoinput"} />
    </div>
  );
}
