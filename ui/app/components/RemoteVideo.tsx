import { AspectRatio } from "./ui/aspect-ratio";
import VideoPlayer from "./VideoPlayer";

interface RemoteVideoProps {
  stream?: MediaStream;
}

export default function RemoteVideo({ stream }: RemoteVideoProps) {
  return (
    <div className="flex-1 max-w-[50%] relative group">
      <div className="absolute top-2 left-2 z-10 bg-black/50 text-white text-xs px-2 py-1 rounded pointer-events-none">
        Remote
      </div>

      <AspectRatio
        ratio={16 / 9}
        className="bg-foreground rounded-lg overflow-hidden border shadow-sm"
      >
        <VideoPlayer stream={stream} muted={false} />
      </AspectRatio>
    </div>
  );
}
