import { createTheme, Tooltip } from "@mantine/core";

export const theme = createTheme({
  fontFamily: "Fredoka, sans-serif",
  black: "#000",
  colors: {
    dark: [
      "#C1C2C5",
      "#A6A7AB",
      "#909296",
      "#5C5F66",
      "#373A40",
      "#2C2E33",
      "#25262B",
      "#121212",
      "#141517",
      "#101113",
    ],
  },
  components: {
    Divider: {
      styles: {
        root: {
          borderColor: "light-dark(#F4F4F6, #1C1C22)",
        },
      },
    },
    Tooltip: Tooltip.extend({
      defaultProps: {
        events: {
          hover: true,
          focus: true,
          touch: true,
        },
        withArrow: true,
        multiline: true,
      },
    }),
  },
});

