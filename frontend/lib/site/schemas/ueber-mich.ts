import type { PageSchema } from "./types";
import { UEBER_MICH_SCHEMA } from "../home/ueber-mich";
import { HERZENSPROJEKT_SCHEMA } from "../home/herzensprojekt";

export const UEBER_MICH_PAGE_SCHEMA: PageSchema = {
  ueberMich: { ...UEBER_MICH_SCHEMA, order: 10 },
  film: { ...HERZENSPROJEKT_SCHEMA, order: 20 },
};
