import { WalletAdapterNetwork } from "@solana/wallet-adapter-base";
import { PublicKey } from "@solana/web3.js";

export const NETWORK = WalletAdapterNetwork.Mainnet;
export const COMMITMENT = "confirmed";
export const PUBLIC_RPC_URL = "https://solana.publicnode.com";

export const GFM_DECIMALS = 6;
export const SOL_DECIMALS = 9;

export const GFM_Program = new PublicKey(
  "GFMioXjhuDWMEBtuaoaDPJFPEnL2yDHCWKoVPhj1MeA7",
);

export const GFM_Treasury = new PublicKey(
  "CNJRjP4dwLwAGUgZ9CoGUDiA82jU1rWK9zGvse2T2saL",
);

export const GFM_PUBLIC_KEY = new PublicKey(
  "E1jCTXdkMRoawoWoqfbhiNkkLbxcSHPssMo36U84pump",
);

export const sGFM_PUBLIC_KEY = new PublicKey(
  "Dt32DgsaEubUixqSZCHCPY7Mp2XwAys9vcEDRkFmXXJz",
);

export const SOL_PUBLIC_KEY = new PublicKey(
  "So11111111111111111111111111111111111111112",
);
