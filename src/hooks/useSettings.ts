import { useLocalStorage } from "@mantine/hooks";
import { SOL_EXPLORERS, type ExplorerKey, type RpcType } from "../constants";

const parseJson = (raw: string | undefined): unknown => {
  if (raw === undefined) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

/**
 * The stored value if it is valid, otherwise `defaultValue`: a missing,
 * corrupted or outdated value (e.g. an explorer that was removed) must not
 * break the app.
 */
export const parseStoredSetting = <T>(
  raw: string | undefined,
  defaultValue: T,
  isValid: (value: unknown) => value is T,
): T => {
  const value = parseJson(raw);
  return isValid(value) ? value : defaultValue;
};

/**
 * A localStorage-backed setting whose stored value is validated on read
 * (see parseStoredSetting).
 * Read synchronously on first render so the RPC endpoint is right immediately.
 */
const usePersistedSetting = <T>(
  key: string,
  defaultValue: T,
  isValid: (value: unknown) => value is T,
) =>
  useLocalStorage<T>({
    key,
    defaultValue,
    getInitialValueInEffect: false,
    deserialize: (raw) => parseStoredSetting(raw, defaultValue, isValid),
  });

export const DEFAULT_EXPLORER = Object.keys(SOL_EXPLORERS)[0] as ExplorerKey;

export const isExplorerKey = (value: unknown): value is ExplorerKey =>
  typeof value === "string" && Object.hasOwn(SOL_EXPLORERS, value);

const isRpcType = (value: unknown): value is RpcType =>
  value === "public" || value === "custom";

const isString = (value: unknown): value is string => typeof value === "string";

export const useExplorerSetting = () =>
  usePersistedSetting("explorer", DEFAULT_EXPLORER, isExplorerKey);

export const useRpcTypeSetting = () =>
  usePersistedSetting<RpcType>("rpcType", "public", isRpcType);

export const useCustomRpcSetting = () =>
  usePersistedSetting("customRpc", "", isString);
