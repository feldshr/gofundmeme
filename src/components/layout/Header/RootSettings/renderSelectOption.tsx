import {
  Group,
  Image,
  Text,
  type ComboboxItem,
  type ComboboxLikeRenderOptionInput,
} from "@mantine/core";

type SelectOptionWithIcon = ComboboxItem & { icon?: string };

export const renderSelectOption = ({
  option,
}: ComboboxLikeRenderOptionInput<SelectOptionWithIcon>) => (
  <Group gap="xs" wrap="nowrap">
    {option.icon && (
      <Image src={option.icon} alt="" w={16} h={16} fit="contain" />
    )}
    <Text size="sm">{option.label}</Text>
  </Group>
);
