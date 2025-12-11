import { useEffect } from "react";
import { fetchDevices } from "~/features/webDeviceSlice";
import { useAppDispatch } from "~/hooks";

export const useDeviceWatcher = () => {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const handleDeviceChange = () => {
      dispatch(fetchDevices());
    };

    navigator.mediaDevices.addEventListener("devicechange", handleDeviceChange);

    return () => {
      navigator.mediaDevices.removeEventListener(
        "devicechange",
        handleDeviceChange
      );
    };
  }, [dispatch]);
};
