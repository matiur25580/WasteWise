import {describe,it,expect} from "vitest";
import request from "supertest";
import {app} from "./app.js";
describe("WasteWise API foundation",()=>{it("exposes liveness",async()=>{const r=await request(app).get("/health/live");expect(r.status).toBe(200);expect(r.body).toEqual({status:"ok"});});it("describes only implemented capabilities",async()=>{const r=await request(app).get("/api/v1/platform");expect(r.body.integrations).toEqual([]);});it("returns a stable not-found response",async()=>{const r=await request(app).get("/missing");expect(r.status).toBe(404);expect(r.body.error.code).toBe("NOT_FOUND");});});

describe("WasteWise operations authorization",()=>{it("rejects unauthenticated material access",async()=>{const r=await request(app).get("/api/v1/materials");expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});it("rejects unauthenticated collection creation",async()=>{const r=await request(app).post("/api/v1/collections").send({});expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});it("rejects unauthenticated transfer listing",async()=>{const r=await request(app).get("/api/v1/transfers");expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});});

describe("WasteWise analytics authorization",()=>{it("rejects unauthenticated material flow analytics",async()=>{const r=await request(app).get("/api/v1/analytics/overview");expect(r.status).toBe(401);expect(r.body.error.code).toBe("UNAUTHENTICATED");});});
