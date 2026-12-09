import { notifications } from "@mantine/notifications";
import { IconX } from "@tabler/icons-react";

/** True when the user dismissed the wallet prompt (not a real failure). */
export const isUserRejection = (error: unknown): boolean => {
  if (!error || typeof error !== "object") return false;
  const { code, message } = error as { code?: unknown; message?: unknown };
  // 4001 is the EIP-1193 / Wallet Standard "user rejected" code.
  if (code === 4001) return true;
  return typeof message === "string" && /reject|denied|cancel/i.test(message);
};

/**
 * Shows an error notification. A rejected wallet prompt gets a neutral
 * "cancelled" message instead of a red error with the raw wallet text.
 */
export const notifyError = (error: unknown, title = "Error") => {
  console.error(error);

  if (isUserRejection(error)) {
    notifications.show({
      color: "gray",
      withBorder: true,
      title: "Cancelled",
      message: "The request was cancelled in your wallet",
    });
    return;
  }

  notifications.show({
    color: "red",
    withBorder: true,
    title,
    message: error instanceof Error ? error.message : "Something went wrong",
    icon: <IconX />,
  });
};
