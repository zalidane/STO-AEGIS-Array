import { GraphQLError } from "graphql";
import type { CollectionShareRepository } from "../auth/collectionShareRepository.js";
import type { SiteCollectionRepository } from "../auth/collectionRepository.js";
import { loadSharedCollection } from "../logic/sharedCollection.js";
import {
  createShareLookupLimit,
  shareLookupClientKey,
} from "../logic/shareLookupLimit.js";

export type CollectionShareResolverDeps = {
  shares: CollectionShareRepository;
  collections: SiteCollectionRepository;
  limiter?: ReturnType<typeof createShareLookupLimit>;
};

type YogaContext = {
  request?: Request;
};

export function createCollectionShareResolver(deps: CollectionShareResolverDeps) {
  const limiter = deps.limiter ?? createShareLookupLimit();
  return {
    Query: {
      sharedCollection: async (
        _parent: unknown,
        args: { code: string },
        context: YogaContext,
      ) => {
        if (!limiter.allow(shareLookupClientKey(context.request))) {
          throw new GraphQLError("Too many share lookups. Try again in a minute.", {
            extensions: { code: "RATE_LIMITED" },
          });
        }
        return loadSharedCollection(deps.shares, deps.collections, args.code);
      },
    },
  };
}
