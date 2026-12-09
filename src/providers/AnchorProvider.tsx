import { type PropsWithChildren, useMemo } from "react";
import { AnchorProvider as Provider } from "@coral-xyz/anchor";
import {
  type AnchorWallet,
  useAnchorWallet,
  useConnection,
} from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { COMMITMENT } from "../solana";
import { AnchorContext } from "./AnchorContext";

/**
 * Placeholder used before a wallet connects, so read-only program calls
 * (fetching accounts) work. Transactions are sent through the wallet adapter,
 * never through this provider, so signing here is a programming error.
 */
const readOnlyWallet: AnchorWallet = {
  publicKey: PublicKey.default,
  signTransaction: () => Promise.reject(new Error("Wallet not connected")),
  signAllTransactions: () => Promise.reject(new Error("Wallet not connected")),
};

export const AnchorProvider = ({ children }: PropsWithChildren) => {
  const anchorWallet = useAnchorWallet();
  const { connection } = useConnection();

  const value = useMemo(
    () => ({
      anchorProvider: new Provider(connection, anchorWallet ?? readOnlyWallet, {
        preflightCommitment: COMMITMENT,
        commitment: COMMITMENT,
      }),
    }),
    [connection, anchorWallet],
  );

  return (
    <AnchorContext.Provider value={value}>{children}</AnchorContext.Provider>
  );
};

export default AnchorProvider;
