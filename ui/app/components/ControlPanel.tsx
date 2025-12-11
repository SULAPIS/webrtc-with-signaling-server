import { AlertCircleIcon } from "lucide-react";
import { z } from "zod";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Alert, AlertDescription } from "./ui/alert";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useAppDispatch, useAppSelector } from "~/hooks";
import { SignalingAction } from "~/features/signalingSlice";
import { Field, FieldError, FieldGroup, FieldLabel } from "./ui/field";
import { Spinner } from "./ui/spinner";

const formSchema = z.object({
  roomId: z.string().min(1, { error: "Room ID can not be empty" }),
});

export default function ControlPanel() {
  const permissionStatus = useAppSelector(
    (state) => state.webDevice.permissionStatus
  );
  const { socketConnectStatus, roomId, roomStatus } = useAppSelector(
    (state) => state.signaling
  );
  const dispatch = useAppDispatch();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    values: {
      roomId: roomId ?? "",
    },
  });

  function onJoined(data: z.infer<typeof formSchema>) {
    dispatch(SignalingAction.joinedRoom(data.roomId));
  }

  function onLeave() {
    dispatch(SignalingAction.leavedRoom());
    console.log("Left the room");
  }

  const isJoined = roomStatus === "success";

  return (
    <div className="w-64 p-4 border-r bg-background flex flex-col gap-4">
      <Button
        disabled={
          roomStatus === "creating" ||
          roomStatus === "joining" ||
          roomStatus === "success"
        }
        onClick={() => dispatch(SignalingAction.createdRoom())}
      >
        Create Room
      </Button>
      <form
        id="form"
        onSubmit={form.handleSubmit(isJoined ? onLeave : onJoined)}
      >
        <FieldGroup>
          <Controller
            name="roomId"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="form-room-id">Room ID</FieldLabel>
                <Input
                  {...field}
                  id="form-room-id"
                  aria-invalid={fieldState.invalid}
                  disabled={
                    roomStatus === "creating" ||
                    roomStatus === "joining" ||
                    roomStatus === "success"
                  }
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        </FieldGroup>
      </form>
      <Button
        variant={roomStatus === "success" ? "destructive" : "outline"}
        type="submit"
        form="form"
        disabled={roomStatus === "creating" || roomStatus === "joining"}
      >
        {roomStatus === "success" ? "Leave Room" : "Join Room"}
      </Button>

      {permissionStatus == "denied" && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>
            <p>
              Please allow access to your camera and microphone to continue
              using this application.
            </p>
          </AlertDescription>
        </Alert>
      )}
      {socketConnectStatus === "disconnected" && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>
            <p>Check your Signaling Server</p>
          </AlertDescription>
        </Alert>
      )}
      {roomStatus === "creating" && (
        <div>
          <Spinner />
          <p>Creating room...</p>
        </div>
      )}
      {roomStatus === "joining" && (
        <div>
          <Spinner />
          <p>Joining room...</p>
        </div>
      )}
    </div>
  );
}
