import { defineLoader } from 'vitepress';
import { INVENTORY_WATCH, readInventory, type Inventory } from './read-inventory';

declare const data: Inventory;
export { data };

export default defineLoader({
  watch: INVENTORY_WATCH,
  load(): Inventory {
    return readInventory();
  },
});
