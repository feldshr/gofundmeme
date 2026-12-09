import { useLocalStorage } from "@mantine/hooks";
import {
  DEFAULT_PRIORITY_FEE,
  SOL_EXPLORERS,
  type ExplorerKey,
  type RpcType,
} from "../constants";

const parseJson = (raw: string | undefined): unknown => {
  if (raw === undefined) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

/**
 * A localStorage-backed setting whose stored value is validated on read:
 * a missing, corrupted or outdated value (e.g. an explorer that was removed)
 * falls back to the default instead of breaking the app.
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
    deserialize: (raw) => {
      const value = parseJson(raw);
      return isValid(value) ? value : defaultValue;
    },
  });

const DEFAULT_EXPLORER = Object.keys(SOL_EXPLORERS)[0] as ExplorerKey;

const isExplorerKey = (value: unknown): value is ExplorerKey =>
  typeof value === "string" && Object.hasOwn(SOL_EXPLORERS, value);

const isRpcType = (value: unknown): value is RpcType =>
  value === "public" || value === "custom";

const isString = (value: unknown): value is string => typeof value === "string";

const isPriorityFee = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

export const useExplorerSetting = () =>
  usePersistedSetting("explorer", DEFAULT_EXPLORER, isExplorerKey);

export const useRpcTypeSetting = () =>
  usePersistedSetting<RpcType>("rpcType", "public", isRpcType);

export const useCustomRpcSetting = () =>
  usePersistedSetting("customRpc", "", isString);

export const usePriorityFeeSetting = () =>
  usePersistedSetting("priorityFee", DEFAULT_PRIORITY_FEE, isPriorityFee);
