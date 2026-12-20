'use client';

import { Badge, Box, Flex, Text } from '@chakra-ui/react';
import { type Prefecture, prefectureUnitLabel, REGIONS } from '@/lib/types';
import JapanMap, { MAP_FOUND_COLOR } from './JapanMap';
import MapLegend from './MapLegend';
import SectionCard from './SectionCard';

interface Props {
  prefectures: Prefecture[];
}

export default function PrefectureList({ prefectures }: Props) {
  return (
    <SectionCard
      title={`国内分布 (${prefectures.length}${prefectureUnitLabel(prefectures)})`}
    >
      <Box px={1} pt={3} pb={1}>
        <JapanMap highlightedPrefectures={prefectures} />
        <MapLegend
          items={[{ label: '生息確認', color: MAP_FOUND_COLOR }]}
          emptyLabel="記録なし"
          gap={4}
          px={2}
          py={2}
        />
      </Box>

      {prefectures.length > 0 ? (
        <Box
          px={5}
          py={3}
          borderTopWidth="1px"
          borderColor="gray.200"
          display="flex"
          flexDirection="column"
          gap={3}
        >
          {REGIONS.map((region) => {
            const matched = region.prefectures.filter((p) =>
              prefectures.includes(p),
            );
            if (matched.length === 0) return null;
            return (
              <Flex key={region.name} align="baseline" gap={3} wrap="wrap">
                <Text
                  fontSize="xs"
                  fontWeight="bold"
                  color="gray.600"
                  w={16}
                  flexShrink={0}
                >
                  {region.name}
                </Text>
                <Flex wrap="wrap" gap={2}>
                  {matched.map((p) => (
                    <Badge
                      key={p}
                      colorPalette="green"
                      variant="subtle"
                      size="lg"
                      px={3}
                      py={1.5}
                      rounded="full"
                      fontSize="sm"
                      fontWeight="medium"
                    >
                      {p}
                    </Badge>
                  ))}
                </Flex>
              </Flex>
            );
          })}
        </Box>
      ) : (
        <Text px={5} py={4} fontSize="sm" color="gray.600">
          分布データなし
        </Text>
      )}
    </SectionCard>
  );
}
