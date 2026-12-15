import { Text, type TextProps } from "@mantine/core";
import { formatCountdown } from "../../utils/format";

type Props = {
  /** Time left in milliseconds, e.g. from useCountdown. */
  ms: number;
  inline?: boolean;
};

const Timer = ({ ms, inline, ...props }: Props & TextProps) => (
  <Text
    fz="inherit"
    fw={900}
    lh={1}
    inline={inline}
    // Every digit takes the same width, so the text does not jump as it ticks.
    style={{ fontVariantNumeric: "tabular-nums" }}
    {...props}
  >
    {formatCountdown(ms)}
  </Text>
);

export default Timer;
