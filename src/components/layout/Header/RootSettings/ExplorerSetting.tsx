import { Group, Image, Select, Text } from "@mantine/core";
import { useRoot } from "../../../../providers/hooks";
import { EXPLORER_SELECT_DATA, type ExplorerKey } from "../../../../constants";

const renderOption = ({
  option,
}: {
  option: { value: string; label: string; icon?: string };
}) => (
  <Group gap="xs" wrap="nowrap">
    {option.icon && (
      <Image src={option.icon} w={16} h={16} fit="contain" />
    )}
    <Text size="sm">{option.label}</Text>
  </Group>
);

export const ExplorerSetting = () => {
  const { explorer, setExplorer } = useRoot();

  const selected = EXPLORER_SELECT_DATA.find((d) => d.value === explorer);

  return (
    <Group wrap="nowrap" align="center" justify="space-between">
      <Text lh="inherit" fz="inherit" fw="inherit">
        Explorer
      </Text>
      <Select
        w={172}
        value={explorer}
        allowDeselect={false}
        onChange={(value) => {
          if (!value) return;
          setExplorer(value as ExplorerKey);
        }}
        data={EXPLORER_SELECT_DATA}
        renderOption={renderOption}
        leftSection={
          selected?.icon && (
            <Image src={selected.icon} w={16} h={16} fit="contain" />
          )
        }
        comboboxProps={{ withinPortal: false }}
      />
    </Group>
  );
};
