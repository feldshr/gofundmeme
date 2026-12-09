import { useMemo, type PropsWithChildren } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAnchorProvider } from "../../../providers/hooks";
import { getStakingOptions } from "../../../query/queryOptions";
import { StakingContext, type StakingContextType } from "./StakingContext";

/** Shares the staking pool state with all staking components. */
export const StakingProvider = ({ children }: PropsWithChildren) => {
  const { anchorProvider } = useAnchorProvider();
  const { isLoading: stakingInfoLoading, data: stakingInfo } = useQuery(
    getStakingOptions(anchorProvider),
  );

  const value = useMemo<StakingContextType>(
    () => ({ stakingInfoLoading, stakingInfo }),
    [stakingInfoLoading, stakingInfo],
  );

  return (
    <StakingContext.Provider value={value}>{children}</StakingContext.Provider>
  );
};

export default StakingProvider;
