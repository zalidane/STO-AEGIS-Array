import { createServer } from "node:http";
import { createYoga, createSchema } from "graphql-yoga";
import { createPrismaClient, loadRootEnvFile } from "@sto-aegis/database";
import { loadSiteAuthConfig } from "./auth/config.js";
import { createPrismaSiteCollectionRepository } from "./auth/collectionRepository.js";
import { createPrismaCollectionShareRepository } from "./auth/collectionShareRepository.js";
import { createSiteAuthHandler } from "./auth/http.js";
import { createPrismaSiteAuthRepository } from "./auth/prismaRepository.js";
import { loadTypeDefs } from "./schema/index.js";
import { createResolvers } from "./resolvers/index.js";
import { logger } from "./logic/logger.js";
import {
  createOperationNamePlugin,
  withRequestLogging,
} from "./logic/requestLogging.js";
import { createShareCachePlugin } from "./logic/shareCacheHeaders.js";
import { createMcpHttpHandler } from "./mcp/http.js";
import { createPrismaMcpCatalog } from "./mcp/prismaCatalog.js";

const { prisma } = createPrismaClient();
loadRootEnvFile();

const collections = createPrismaSiteCollectionRepository(prisma);
const shares = createPrismaCollectionShareRepository(prisma);
const mcp = createMcpHttpHandler({
  catalog: createPrismaMcpCatalog(prisma),
  shares,
  collections,
});

const handleSiteAuth = createSiteAuthHandler({
  config: loadSiteAuthConfig(process.env),
  repository: createPrismaSiteAuthRepository(prisma),
  collections,
  shares,
});

const schema = createSchema({
  typeDefs: loadTypeDefs(),
  resolvers: createResolvers(prisma, { shares, collections }),
});

const yoga = createYoga({
  schema,
  graphqlEndpoint: "/graphql",
  plugins: [createOperationNamePlugin(), createShareCachePlugin()],
});

const server = createServer(
  withRequestLogging(async (req, res) => {
    if (await handleSiteAuth(req, res)) return;
    if (await mcp.handle(req, res)) return;
    yoga(req, res);
  }),
);
const port = Number(process.env.PORT ?? 4000);

server.listen(port, "0.0.0.0", () => {
  logger.info({
    msg: "server_listen",
    host: "0.0.0.0",
    port,
    path: "/graphql",
    mcp: "/mcp",
  });
});
