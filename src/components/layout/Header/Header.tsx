import {
  Group,
  Button,
  Flex,
  useComputedColorScheme,
  Divider,
} from "@mantine/core";
import classes from "./Header.module.css";
import ProfileMenu from "./ProfileMenu/ProfileMenu";
import ConnectWalletButton from "../../ConnectWalletButton";
import { useWallet } from "@solana/wallet-adapter-react";
import RootSettings from "./RootSettings";
import Logo from "../../img/Logo";

const Header = () => {
  const computedColorScheme = useComputedColorScheme(undefined, {
    getInitialValueInEffect: false,
  });
  const { publicKey } = useWallet();

  return (
    <header className={classes.header} data-big-p>
      <Group gap={4} justify="space-between" wrap="nowrap" align="center">
        <Flex
          justify="space-between"
          wrap="nowrap"
          align="center"
          gap={{ base: "xs", lg: "xl" }}
        >
          <Group justify="space-between" wrap="nowrap" align="center" gap="xs">
            <Button
              component="a"
              href={import.meta.env.BASE_URL}
              variant="transparent"
              color={computedColorScheme === "dark" ? "white" : "dark"}
              px={0}
              style={{
                flexShrink: 0,
              }}
            >
              <Logo height={24} fill="currentColor" />
            </Button>
          </Group>
        </Flex>
        <Group gap="xs">
          <Flex align="center" gap={{ base: 1 }} wrap="nowrap">
            {publicKey ? (
              <ProfileMenu />
            ) : (
              <ConnectWalletButton
                variant="light"
                radius={12}
                color="gray"
                style={{
                  borderTopRightRadius: 0,
                  borderBottomRightRadius: 0,
                }}
                h={42}
              />
            )}
            <Divider />
            <RootSettings />
          </Flex>
        </Group>
      </Group>
    </header>
  );
};

export default Header;
