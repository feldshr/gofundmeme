export type RpcType = "public" | "custom";

export { PUBLIC_RPC_URL, RPC_ENDPOINT_URL } from "../solana/constants";

export const RPC_SELECT_DATA = [
  {
    value: "public",
    label: "Public (Allnodes)",
    icon: allnodesIcon,
  },
  {
    value: "custom",
    label: "Custom",
  },
] as const;

import orbIcon from "../assets/explorers/orb.svg";
import allnodesIcon from "../assets/explorers/allnodes.svg";
import solscanIcon from "../assets/explorers/solscan.svg";
import solanaExplorerIcon from "../assets/explorers/solana-explorer.svg";
import solanaFmIcon from "../assets/explorers/solana-fm.svg";

export const SOL_EXPLORERS = {
  orb: {
    label: "Orb",
    href: "https://orbmarkets.io/",
    icon: orbIcon,
  },
  solscan: {
    label: "Solscan",
    href: "https://solscan.io/",
    icon: solscanIcon,
  },
  solana_explorer: {
    label: "Solana Explorer",
    href: "https://explorer.solana.com/",
    icon: solanaExplorerIcon,
  },
  solana_fm: {
    label: "SolanaFM",
    href: "https://solana.fm/",
    icon: solanaFmIcon,
  },
} as const;

export type ExplorerKey = keyof typeof SOL_EXPLORERS;

export const EXPLORER_SELECT_DATA = (
  Object.entries(SOL_EXPLORERS) as [
    ExplorerKey,
    (typeof SOL_EXPLORERS)[ExplorerKey],
  ][]
).map(([key, item]) => ({
  value: key,
  label: item.label,
  icon: item.icon,
}));

export const DEFAULT_PRIORITY_FEE = 0.0001;
export const MIN_PRIORITY_FEE = 0.00001;
export const PRIORITY_FEE_STEP = 0.00001;
