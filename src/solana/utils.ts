import {
  type Commitment,
  ComputeBudgetProgram,
  type Connection,
  type PublicKey,
  type SendOptions,
  type TransactionSignature,
  Transaction,
  type TransactionInstruction,
} from "@solana/web3.js";
import {
  getAccount,
  getAssociatedTokenAddressSync,
  getMint,
  TokenAccountNotFoundError,
} from "@solana/spl-token";
import BN from "bn.js";
import Decimal from "decimal.js";
import { COMMITMENT, SOL_PUBLIC_KEY } from "./constants";
export interface BalanceParams {
  connection: Connection;
  walletAddress: PublicKey | null;
  /** Omit for the native SOL balance. */
  mintAddress?: PublicKey;
  /** Pass to skip the `getMint` request. */
  decimals?: number;
}

/**
 * SOL balance (no `mintAddress`) or SPL token balance of a wallet.
 * Returns 0 when there is no wallet or the token account does not exist.
 */
export async function getBalance({
  connection: conn,
  walletAddress,
  mintAddress,
  decimals,
}: BalanceParams): Promise<number> {
  if (!walletAddress) return 0;

  // Native SOL balance
  if (!mintAddress) {
    const lamports = await conn.getBalance(walletAddress, COMMITMENT);
    return adjustDecimals(new BN(lamports.toString()), 9);
  }

  // SPL Token / Wrapped SOL balance
  try {
    const ata = getAssociatedTokenAddressSync(mintAddress, walletAddress, true);
    const isWsol = mintAddress.equals(SOL_PUBLIC_KEY);

    const [resolvedDecimals, account] = await Promise.all([
      decimals ??
        (isWsol ? 9 : (await getMint(conn, mintAddress, COMMITMENT)).decimals),
      getAccount(conn, ata, COMMITMENT),
    ]);

    return adjustDecimals(new BN(account.amount.toString()), resolvedDecimals);
  } catch (error: unknown) {
    if (
      error instanceof TokenAccountNotFoundError ||
      (error as Error)?.name === "TokenAccountNotFoundError" ||
      (error as Error)?.message?.includes("could not find account")
    ) {
      return 0;
    }
    console.error("Failed to fetch token balance:", error);
    throw error;
  }
}
const CONFIRMATION_LEVELS: Record<string, number> = {
  processed: 1,
  confirmed: 2,
  finalized: 3,
};

export const waitForTransaction = (
  signature: string,
  connection: Connection,
  confirmationStatus: "processed" | "confirmed" | "finalized" = "confirmed",
  timeout = 120_000,
  signal?: AbortSignal,
): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      return reject(new Error("Transaction confirmation aborted"));
    }

    const conn = connection;
    const startTime = Date.now();
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const onAbort = () => {
      if (timeoutId) clearTimeout(timeoutId);
      reject(new Error("Transaction confirmation aborted"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });

    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onAbort);
    };

    const checkTransactionStatus = async () => {
      if (signal?.aborted) {
        cleanup();
        return;
      }

      try {
        const statuses = await conn.getSignatureStatuses([signature], {
          searchTransactionHistory: true,
        });
        const status = statuses?.value[0];

        if (status) {
          if (status.err) {
            cleanup();
            return reject(
              new Error(`Transaction failed: ${JSON.stringify(status.err)}`),
            );
          }

          const currentLevel = status.confirmationStatus
            ? CONFIRMATION_LEVELS[status.confirmationStatus] ?? 0
            : 0;
          const targetLevel = CONFIRMATION_LEVELS[confirmationStatus] ?? 2;

          if (currentLevel >= targetLevel) {
            cleanup();
            return resolve(true);
          }
        }

        if (Date.now() - startTime > timeout) {
          cleanup();
          return reject(new Error("Transaction confirmation timed out"));
        }

        timeoutId = setTimeout(checkTransactionStatus, 3_000);
      } catch (error) {
        cleanup();
        reject(error);
      }
    };

    checkTransactionStatus();
  });
};

export const createPriorityFeeInstruction = (
  priorityFee: number = 0,
  computeUnits: number = 300_000,
): TransactionInstruction[] => {
  const instructions: TransactionInstruction[] = [
    ComputeBudgetProgram.setComputeUnitLimit({ units: computeUnits }),
  ];

  if (priorityFee > 0) {
    // Use Decimal to prevent floating point inaccuracies
    const priorityFeeInLamports = new Decimal(priorityFee)
      .mul(1_000_000_000)
      .toNumber();

    const microLamports = Math.floor(
      (priorityFeeInLamports * 1_000_000) / computeUnits,
    );

    instructions.unshift(
      ComputeBudgetProgram.setComputeUnitPrice({ microLamports }),
    );
  }

  return instructions;
};

export const adjustDecimals = (
  amount: number | BN | Decimal | bigint,
  decimals: number = 9,
): number => {
  return new Decimal(amount.toString())
    .div(new Decimal(10).pow(decimals))
    .toNumber();
};

/** The wallet adapter's `sendTransaction` (signs and sends in one step). */
export type WalletSendTransaction = (
  transaction: Transaction,
  connection: Connection,
  options?: SendOptions,
) => Promise<TransactionSignature>;

export interface SendTransactionOptions {
  connection: Connection;
  payer: PublicKey;
  instructions: TransactionInstruction | TransactionInstruction[];
  walletSendTransaction: WalletSendTransaction;
  priorityFee?: number;
  computeUnits?: number;
  commitment?: Commitment;
}

/**
 * Builds a transaction with priority fee instructions and hands it to the
 * wallet to sign and send. Wallet Standard wallets use signAndSendTransaction,
 * which wallets prefer over sign-then-send (fewer warnings, better delivery).
 */
export async function sendTransaction({
  connection,
  payer,
  instructions,
  walletSendTransaction,
  priorityFee = 0,
  computeUnits = 300_000,
  commitment = COMMITMENT,
}: SendTransactionOptions): Promise<string> {
  const priorityInstructions = createPriorityFeeInstruction(
    priorityFee,
    computeUnits,
  );
  const txInstructions = Array.isArray(instructions)
    ? instructions
    : [instructions];

  const transaction = new Transaction()
    .add(...priorityInstructions)
    .add(...txInstructions);

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash(commitment);
  transaction.feePayer = payer;
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;

  return walletSendTransaction(transaction, connection, {
    preflightCommitment: commitment,
  });
}
