import { queryOptions, skipToken } from "@tanstack/react-query";
import type { AnchorProvider } from "@coral-xyz/anchor";
import type { Connection, PublicKey } from "@solana/web3.js";
import { getTokenUsdRate } from "./queryFunctions";
import { chainKeys, feeKeys, priceKeys } from "./queryKeys";
import { getRecentComputeUnitPrices } from "../solana/priorityFee";
import {
  getBalance,
  getStakerStakeAccounts,
  getStaking,
  GFM_PUBLIC_KEY,
  SOL_PUBLIC_KEY,
} from "../solana";

export const getGfmUsdRateOptions = () =>
  queryOptions({
    queryKey: priceKeys.gfmUsd,
    queryFn: () => getTokenUsdRate(GFM_PUBLIC_KEY.toString()),
    refetchInterval: 5 * 60 * 1000,
  });

export const getSolUsdRateOptions = () =>
  queryOptions({
    queryKey: priceKeys.solUsd,
    queryFn: () => getTokenUsdRate(SOL_PUBLIC_KEY.toString()),
    refetchInterval: 30 * 60 * 1000,
  });

export const getStakingOptions = (provider: AnchorProvider) =>
  queryOptions({
    queryKey: chainKeys.staking(provider.connection.rpcEndpoint),
    queryFn: () => getStaking({ provider }),
    refetchInterval: 15 * 60 * 1000,
  });

export const getStakingAccountOptions = (
  provider: AnchorProvider,
  owner: PublicKey | null,
) =>
  queryOptions({
    queryKey: chainKeys.stakingAccount(
      provider.connection.rpcEndpoint,
      owner?.toBase58(),
    ),
    queryFn: owner
      ? () => getStakerStakeAccounts({ provider, staker: owner })
      : skipToken,
    staleTime: 5 * 60 * 1000,
  });

export const getTokenBalanceOptions = (
  connection: Connection,
  owner: PublicKey | null,
  mint: PublicKey,
  decimals: number,
) =>
  queryOptions({
    queryKey: chainKeys.tokenBalance(
      connection.rpcEndpoint,
      owner?.toBase58(),
      mint.toBase58(),
    ),
    queryFn: owner
      ? () =>
          getBalance({
            connection,
            walletAddress: owner,
            mintAddress: mint,
            decimals,
          })
      : skipToken,
    staleTime: 5 * 60 * 1000,
  });

export const getSolBalanceOptions = (
  connection: Connection,
  owner: PublicKey | null,
) =>
  queryOptions({
    queryKey: chainKeys.solBalance(connection.rpcEndpoint, owner?.toBase58()),
    queryFn: owner
      ? () => getBalance({ connection, walletAddress: owner })
      : skipToken,
    refetchInterval: 5 * 60 * 1000,
  });

/**
 * Recent compute unit prices for `accounts`, cached for 30 seconds: prices
 * barely move in that time, and every transaction in it reuses them instead
 * of asking the RPC again.
 */
export const getRecentComputeUnitPricesOptions = (
  connection: Pick<Connection, "rpcEndpoint" | "getRecentPrioritizationFees">,
  accounts: PublicKey[],
) =>
  queryOptions({
    queryKey: feeKeys.recentComputeUnitPrices(
      connection.rpcEndpoint,
      accounts.map((account) => account.toBase58()),
    ),
    queryFn: () => getRecentComputeUnitPrices(connection, accounts),
    staleTime: 30 * 1000,
  });
