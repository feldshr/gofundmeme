import { useQuery } from "@tanstack/react-query";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { getSolBalanceOptions } from "../../query/queryOptions";

export default function useSolanaWalletBalance() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const { data: solBalance } = useQuery(
    getSolBalanceOptions(connection, publicKey),
  );
  return { solBalance };
}
