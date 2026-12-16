import type { ContainerType } from "@/types";

/** How each container is named to customers, matching the price list. */
export const containerLabel: Record<ContainerType, string> = {
  bottle: "Bottle",
  keg: "Keg",
  jerrycan: "With our keg",
  refill: "Your own keg",
};
