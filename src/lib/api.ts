import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getActor } from "./auth";
import { audit } from "./audit";
import { ForbiddenError, type Actor } from "./scope";
import { HttpError } from "./http-error";

type Handler = (req: Request, actor: Actor, ctx: any) => Promise<Response>;

/** Wraps a route: requires login, maps errors to 401/403/400, logs denials. */
export function route(handler: Handler) {
  return async (req: Request, ctx: any) => {
    const actor = await getActor();
    if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    try {
      return await handler(req, actor, ctx);
    } catch (e) {
      if (e instanceof ForbiddenError) {
        await audit({
          organizationId: actor.organizationId,
          userId: actor.userId,
          action: "ACCESS_DENIED",
          entity: new URL(req.url).pathname,
          after: { method: req.method, reason: e.message },
          ip: req.headers.get("x-forwarded-for"),
        });
        return NextResponse.json({ error: e.message }, { status: 403 });
      }
      if (e instanceof HttpError) {
        return NextResponse.json({ error: e.message, ...(e.extra ?? {}) }, { status: e.status });
      }
      if (e instanceof ZodError) {
        return NextResponse.json({ error: "Invalid input", issues: e.issues }, { status: 400 });
      }
      console.error(e);
      return NextResponse.json(
        { error: "Server error", ...(process.env.NODE_ENV !== "production" ? { detail: (e as any)?.message } : {}) },
        { status: 500 }
      );
    }
  };
}
