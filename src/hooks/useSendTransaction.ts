import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import type { AnchorProvider } from "@coral-xyz/anchor";
import type { PublicKey, TransactionInstruction } from "@solana/web3.js";
import { useAnchorProvider, useRoot } from "../providers/hooks";
import { sendTransaction } from "../solana";
import { chainKeys } from "../query/queryKeys";
import { getRecentComputeUnitPricesOptions } from "../query/queryOptions";
import { notifyError } from "../utils/notifyError";
import { showTransactionState } from "../utils/transactionNotifications";

export type BuildInstructions = (context: {
  provider: AnchorProvider;
  /** The connected wallet: signs and pays for the transaction. */
  owner: PublicKey;
}) => Promise<TransactionInstruction | TransactionInstruction[]>;

/**
 * Sends one transaction end to end: builds the instructions, sends them
 * through the wallet with a priority fee picked from recent network prices,
 * shows the confirmation status, refreshes on-chain data and reports errors.
 *
 * Each call site gets its own mutation, so `isPending` is per button/record.
 * Use `mutate(build, { onSuccess })`: errors are already reported here.
 */
export function useSendTransaction(errorTitle?: string) {
  const queryClient = useQueryClient();
  const { connection } = useConnection();
  const { publicKey, sendTransaction: walletSendTransaction } = useWallet();
  const { anchorProvider } = useAnchorProvider();
  const { explorer } = useRoot();

  return useMutation({
    mutationFn: async (build: BuildInstructions) => {
      if (!publicKey) throw new Error("Wallet not connected");

      const instructions = await build({
        provider: anchorProvider,
        owner: publicKey,
      });
      const signature = await sendTransaction({
        connection,
        payer: publicKey,
        instructions,
        walletSendTransaction,
        // Through the query cache: transactions within 30 seconds reuse the
        // same prices instead of asking the RPC again.
        getRecentPrices: (accounts) =>
          queryClient.query(
            getRecentComputeUnitPricesOptions(connection, accounts),
          ),
      });
      await showTransactionState(signature, explorer, connection);
      return signature;
    },
    onError: (error) => notifyError(error, errorTitle),
    onSettled: () => queryClient.invalidateQueries({ queryKey: chainKeys.all }),
  });
}
