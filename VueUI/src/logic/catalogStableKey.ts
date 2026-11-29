/**
 * Wiki identity that survives an autoincrement rebuild.
 * Ships and starship traits use name. Personal traits add type and environment
 * (the Trait unique key). Items add type, matching BuildFill's name+type key.
 */
export type CatalogStableKey = {
  name: string;
  type?: string;
  environment?: string;
  /** Era tables had no name for this id. Do not resolve it by the stored id. */
  unmapped?: true;
};
