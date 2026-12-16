import { useState } from "react";
import { App } from "antd";

/** Runs a change on the server, shows how it went, and tells whether it worked. */
export default function useAction() {
  const { message } = App.useApp();
  const [busy, setBusy] = useState(false);

  const run = async (task) => {
    setBusy(true);
    try {
      const answer = await task();
      message.success(answer?.message || "Saved.");
      return true;
    } catch (error) {
      message.error(error.message, 5);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { run, busy };
}
