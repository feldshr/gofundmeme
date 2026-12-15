import { NETWORK, SOL_EXPLORERS, type ExplorerKey } from "../constants";

export const getExplorerLink = (explorerKey: ExplorerKey, value: string) => {
  const explorer = SOL_EXPLORERS[explorerKey];
  return `${explorer.href}tx/${value}?cluster=${NETWORK}`;
};
