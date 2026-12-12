import type { FastifyError, FastifyInstance } from "fastify";
import { RequestError } from "../domain/request-error.js";

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    if (error instanceof RequestError) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      return reply.code(error.statusCode).send({ error: error.message });
    }
    request.log.error({ err: error }, "Request failed");
    return reply.code(500).send({ error: "Unable to complete the request." });
  });
}
