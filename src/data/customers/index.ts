import customersJson from './customers.json';
import type { CustomerTypeId } from '../../contracts/ids';
import type { CustomerTypeDef } from '../../contracts/types';

export const CUSTOMER_LIST: CustomerTypeDef[] = customersJson as CustomerTypeDef[];

export const CUSTOMERS: Record<CustomerTypeId, CustomerTypeDef> = Object.fromEntries(
  CUSTOMER_LIST.map((item) => [item.id, item]),
) as Record<CustomerTypeId, CustomerTypeDef>;

export function getCustomerDef(id: CustomerTypeId): CustomerTypeDef {
  return CUSTOMERS[id];
}

export function getEligibleCustomerDefs(reputation: number): CustomerTypeDef[] {
  const list = CUSTOMER_LIST.filter((c) => reputation >= c.minReputation);
  return list.length > 0 ? list : [CUSTOMERS.village_fairy];
}
